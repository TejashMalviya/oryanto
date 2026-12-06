import { Router, Request, Response } from "express"
import { getDatabase } from "../db/database"
import { checkStaticRejection } from "../executor/staticChecker"
import { getDefaultExecutor, Executor } from "../executor"
import { compareOutput } from "../comparators"

export function createSubmissionRouter(customExecutor?: Executor): Router {
	const router = Router()
	const executor = customExecutor || getDefaultExecutor()

	// In-memory rate limiting map: userId -> last submission timestamp ms
	const userLastSubmission = new Map<number, number>()
	const RATE_LIMIT_MS = 5000 // max 1 submission / 5s / user

	// POST /api/submissions -> 202 Accepted
	router.post("/", async (req: Request, res: Response) => {
		try {
			const { userId = 1, problemId, language = "python3", source } = req.body

			if (!problemId || !source) {
				return res.status(400).json({ error: "problemId and source are required" })
			}

			// 1. Rate-limit check
			const now = Date.now()
			const lastTime = userLastSubmission.get(userId) || 0
			if (now - lastTime < RATE_LIMIT_MS) {
				const waitSec = Math.ceil((RATE_LIMIT_MS - (now - lastTime)) / 1000)
				return res.status(429).json({
					error: `Rate limit exceeded: max 1 submission per 5 seconds. Please wait ${waitSec}s.`,
				})
			}
			userLastSubmission.set(userId, now)

			// 2. Static reject: size > 64 KB or banned imports
			const staticCheck = checkStaticRejection(source, language)
			if (!staticCheck.valid) {
				return res.status(400).json({
					error: staticCheck.reason,
					verdict: "IE",
				})
			}

			const db = getDatabase()
			const problem = await db.getProblemById(Number(problemId))
			if (!problem) {
				return res.status(404).json({ error: `Problem ${problemId} not found` })
			}

			// 3. Create submission in queue (verdict = null)
			const submission = await db.createSubmission(
				Number(userId),
				problem.id,
				problem.version,
				language,
				source
			)

			// Return 202 Accepted with submission ID
			return res.status(202).json({
				id: submission.id,
				status: "queued",
				problemId: problem.id,
				problemVersion: problem.version,
				createdAt: submission.created_at,
			})
		} catch (err: any) {
			console.error("Submission error:", err)
			return res.status(500).json({ error: err.message || "Internal server error" })
		}
	})

	// GET /api/submissions/:id -> live status
	router.get("/:id", async (req: Request, res: Response) => {
		try {
			const db = getDatabase()
			const sub = await db.getSubmissionById(Number(req.params.id))
			if (!sub) {
				return res.status(404).json({ error: `Submission ${req.params.id} not found` })
			}

			return res.json({
				id: sub.id,
				userId: sub.user_id,
				problemId: sub.problem_id,
				problemVersion: sub.problem_ver,
				language: sub.language,
				status: sub.verdict ? "completed" : "processing",
				verdict: sub.verdict,
				failedSeed: sub.failed_seed,
				runtimeMs: sub.runtime_ms,
				memoryKb: sub.memory_kb,
				message: sub.message,
				createdAt: sub.created_at,
			})
		} catch (err: any) {
			return res.status(500).json({ error: err.message || "Internal server error" })
		}
	})

	// POST /api/submissions/run-sample -> Runs user code against sample tests only
	router.post("/run-sample", async (req: Request, res: Response) => {
		try {
			const { problemId, language = "python3", source } = req.body
			if (!problemId || !source) {
				return res.status(400).json({ error: "problemId and source are required" })
			}

			// Static check
			const staticCheck = checkStaticRejection(source, language)
			if (!staticCheck.valid) {
				return res.status(400).json({ error: staticCheck.reason })
			}

			const db = getDatabase()
			const problem = await db.getProblemById(Number(problemId))
			if (!problem) {
				return res.status(404).json({ error: `Problem ${problemId} not found` })
			}

			const samples = await db.getSampleTests(problem.id)
			const config = await db.getProblemConfig(problem.id)
			const mode = config?.comparison || "exact"

			const results = []
			for (let i = 0; i < samples.length; i++) {
				const s = samples[i]
				const execRes = await executor.run({
					language,
					source,
					stdin: s.input,
					timeoutMs: problem.time_limit_ms,
					memoryMb: problem.memory_limit_mb,
				})

				const cmp = await compareOutput(execRes.stdout, s.output, {
					mode,
					floatEps: config?.float_eps,
					input: s.input,
					executor,
				})

				results.push({
					sampleIndex: i + 1,
					input: s.input,
					expectedOutput: s.output,
					userOutput: execRes.stdout,
					passed: cmp.passed,
					exitCode: execRes.exitCode,
					stderr: execRes.stderr,
					runtimeMs: execRes.wallMs,
					timedOut: execRes.timedOut,
				})
			}

			return res.json({
				problemId: problem.id,
				samples: results,
				allPassed: results.every((r) => r.passed),
			})
		} catch (err: any) {
			return res.status(500).json({ error: err.message || "Internal server error" })
		}
	})

	return router
}
