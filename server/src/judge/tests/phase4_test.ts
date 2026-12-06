import express from "express"
import http from "http"
import { getDatabase } from "../db/database"
import { createSubmissionRouter } from "../api/submissionRoutes"
import { SubmissionWorker } from "../queue/submissionWorker"
import { invalidateBundle } from "../bundleCache"

const GENERATOR_SOURCE = `import sys, random
seed, tier = int(sys.argv[1]), sys.argv[2]
rng = random.Random(seed)
a = rng.randint(1, 100)
b = rng.randint(1, 100)
print(f"{a} {b}")
`

const REFERENCE_SOURCE = `import sys
parts = sys.stdin.read().split()
if parts:
    print(int(parts[0]) + int(parts[1]))
`

async function runPhase4Tests() {
	console.log("=== PHASE 4 ACCEPTANCE TESTS ===")
	const db = getDatabase()
	await db.init()

	// 1. Setup a test problem
	const problem = await db.createProblem(
		{
			slug: "sum-two-numbers",
			title: "Sum Two Numbers",
			difficulty: "easy",
			statement_md: "Calculate sum of two numbers a and b.",
			version: 1,
			status: "published",
			time_limit_ms: 2000,
			memory_limit_mb: 256,
		},
		[
			{ kind: "generator", language: "python3", source: GENERATOR_SOURCE },
			{ kind: "reference", language: "python3", source: REFERENCE_SOURCE },
		],
		{
			seeds: [1, 2, 3],
			tiers: { "1": "tiny", "2": "small", "3": "medium" },
			comparison: "exact",
			float_eps: 1e-6,
		},
		[{ input: "3 4\n", output: "7\n", explanation: "3 + 4 = 7" }]
	)

	// Pre-generate bundle so judge execution is swift
	await invalidateBundle(problem.id, 1)

	// 2. Setup Express server
	const app = express()
	app.use(express.json())
	app.use("/api/submissions", createSubmissionRouter())

	const server = http.createServer(app)
	await new Promise<void>((resolve) => server.listen(3999, resolve))
	const baseUrl = "http://localhost:3999/api/submissions"
	console.log("Test submission server listening at", baseUrl)

	// 3. Start worker
	const worker = new SubmissionWorker({ pollIntervalMs: 100, concurrency: 5 })
	worker.start()
	console.log("Submission worker started with concurrency=5")

	// 4. Prepare 20 submissions
	// 8 AC submissions, 4 WA, 4 CE, 4 AC
	const submissionSpecs = []
	for (let i = 1; i <= 20; i++) {
		let code = ""
		let expectedVerdict = ""

		if (i % 4 === 1) {
			// AC
			code = "import sys\np = sys.stdin.read().split()\nif p: print(int(p[0]) + int(p[1]))"
			expectedVerdict = "AC"
		} else if (i % 4 === 2) {
			// WA
			code = "import sys\np = sys.stdin.read().split()\nif p: print(int(p[0]) + int(p[1]) + 42)"
			expectedVerdict = "WA"
		} else if (i % 4 === 3) {
			// CE
			code = "def invalid_syntax(: pass"
			expectedVerdict = "CE"
		} else {
			// AC
			code = "import sys\np = sys.stdin.read().split()\nif p: print(int(p[0]) + int(p[1]))"
			expectedVerdict = "AC"
		}

		submissionSpecs.push({
			userId: 1000 + i, // Distinct users to comply with 1 sub / 5s / user
			problemId: problem.id,
			language: "python3",
			source: code,
			expectedVerdict,
		})
	}

	// 5. Dispatch all 20 concurrent POST /api/submissions
	console.log("\n[Test 1] Dispatching 20 concurrent submissions...")
	const startTime = Date.now()
	const postResponses = await Promise.all(
		submissionSpecs.map(async (spec) => {
			const res = await fetch(baseUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					userId: spec.userId,
					problemId: spec.problemId,
					language: spec.language,
					source: spec.source,
				}),
			})
			const data = await res.json()
			return {
				httpStatus: res.status,
				id: data.id,
				expectedVerdict: spec.expectedVerdict,
			}
		})
	)

	const postDuration = Date.now() - startTime
	console.log(`All 20 POST requests returned in ${postDuration} ms.`)

	const all202 = postResponses.every((r) => r.httpStatus === 202 && r.id > 0)
	if (all202 && postDuration < 2000) {
		console.log("--> PASS: All 20 submissions returned 202 Accepted and API stayed fully responsive!")
	} else {
		console.error("--> FAIL: Not all requests returned 202 or API was unresponsive:", postResponses)
		worker.stop()
		server.close()
		process.exit(1)
	}

	// 6. Poll status until all 20 submissions resolve
	console.log("\n[Test 2] Polling status for all 20 submissions...")
	const completedVerdicts: Record<number, any> = {}
	const pollStart = Date.now()
	const timeoutMs = 60000

	while (Object.keys(completedVerdicts).length < 20 && Date.now() - pollStart < timeoutMs) {
		for (const item of postResponses) {
			if (completedVerdicts[item.id]) continue

			const res = await fetch(`${baseUrl}/${item.id}`)
			if (res.ok) {
				const statusData = await res.json()
				if (statusData.status === "completed" && statusData.verdict) {
					completedVerdicts[item.id] = {
						verdict: statusData.verdict,
						expected: item.expectedVerdict,
					}
					process.stdout.write(
						`  Submission ${item.id} completed: ${statusData.verdict} (expected: ${item.expectedVerdict})\n`
					)
				}
			}
		}
		if (Object.keys(completedVerdicts).length < 20) {
			await new Promise((r) => setTimeout(r, 500))
		}
	}

	worker.stop()
	server.close()

	if (Object.keys(completedVerdicts).length < 20) {
		console.error("--> FAIL: Timed out waiting for all submissions to complete.")
		process.exit(1)
	}

	let allMatched = true
	for (const idStr of Object.keys(completedVerdicts)) {
		const item = completedVerdicts[Number(idStr)]
		if (item.verdict !== item.expected) {
			console.error(`--> Discrepancy for submission ${idStr}: got ${item.verdict}, expected ${item.expected}`)
			allMatched = false
		}
	}

	if (allMatched) {
		console.log("--> PASS: All 20 concurrent submissions resolved correctly to their expected verdicts!")
	} else {
		console.error("--> FAIL: Some verdicts did not match expectations.")
		process.exit(1)
	}

	console.log("\n==================================")
	console.log("ALL PHASE 4 ACCEPTANCE CRITERIA PASSED!")
	process.exit(0)
}

runPhase4Tests().catch((err) => {
	console.error("Fatal error in Phase 4 tests:", err)
	process.exit(1)
})
