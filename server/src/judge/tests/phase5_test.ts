import { getDatabase } from "../../judge/db/database"
import { authorProblem, runStressValidation } from "../../admin/authoring/geminiAuthoring"
import dotenv from "dotenv"
import path from "path"

dotenv.config({ path: path.resolve(__dirname, "../../../.env") })

const TWO_SUM_STATEMENT = `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.
Assume each input has exactly one solution, and you cannot use the same element twice.
Input format:
Line 1: two integers n and target (1 <= n <= 1000)
Line 2: n space-separated integers nums[i]
Output format:
Two space-separated 0-based indices i and j (where i < j)
`

async function runPhase5Tests() {
	console.log("=== PHASE 5 ACCEPTANCE TESTS ===")
	const db = getDatabase()
	await db.init()

	// Test 1: Author "Two Sum" end-to-end with Gemini
	console.log("\n[Test 1] Authoring 'Two Sum' end-to-end via Gemini pipeline...")
	const t0 = Date.now()
	const { problem, validation } = await authorProblem(
		TWO_SUM_STATEMENT,
		"two-sum",
		"Two Sum",
		"easy",
		{ numStressSeeds: 5 }
	)
	console.log(`Authoring completed in ${Date.now() - t0} ms.`)
	console.log("Created Problem:", {
		id: problem.id,
		slug: problem.slug,
		title: problem.title,
		status: problem.status,
	})
	console.log("Stress Validation Result:", validation)

	const assets = await db.getProblemAssets(problem.id)
	console.log(`Stored ${assets.length} problem assets:`, assets.map((a) => a.kind).join(", "))

	if (assets.length >= 3 && problem.status === "published" && validation.passed) {
		console.log("--> PASS: 'Two Sum' authored end-to-end with all assets and published via stress validation!")
	} else {
		console.error("--> FAIL: Problem was not published or assets missing:", { problem, validation })
		process.exit(1)
	}

	// Test 2: Deliberately corrupt reference solution and verify quarantine
	console.log("\n[Test 2] Testing quarantine mechanism with a corrupted reference solution...")
	const generatorAsset = assets.find((a) => a.kind === "generator")!
	const altReferenceAsset = assets.find((a) => a.kind === "alt_reference")!

	// Corrupted reference solution: always returns incorrect indices 0 0
	const corruptedReferenceSource = `import sys
print("0 0")
`

	const corruptValidation = await runStressValidation({
		generatorSource: generatorAsset.source,
		referenceSource: corruptedReferenceSource,
		altReferenceSource: altReferenceAsset.source,
		comparison: "exact",
		numSeeds: 10,
	})

	console.log("Corrupted Validation Result:", corruptValidation)

	if (!corruptValidation.passed && corruptValidation.status === "quarantined" && corruptValidation.disagreementSeed) {
		console.log("--> PASS: Stress validator successfully detected bug and marked problem 'quarantined'!")
		console.log("    Disagreement caught at seed:", corruptValidation.disagreementSeed)
		console.log("    Reason:", corruptValidation.reason)
	} else {
		console.error("--> FAIL: Corrupted solution was not caught or not quarantined:", corruptValidation)
		process.exit(1)
	}

	console.log("\n==================================")
	console.log("ALL PHASE 5 ACCEPTANCE CRITERIA PASSED!")
	process.exit(0)
}

runPhase5Tests().catch((err) => {
	console.error("Fatal error in Phase 5 tests:", err)
	process.exit(1)
})
