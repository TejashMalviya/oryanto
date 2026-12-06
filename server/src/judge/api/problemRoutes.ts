import { Router, Request, Response } from "express"
import { getDatabase } from "../db/database"
import { authorProblem } from "../../admin/authoring/geminiAuthoring"
import { verifyAdminSecret } from "../../utils/security"

export function createProblemRouter(): Router {
	const router = Router()

	// GET /api/problems -> list published problems
	router.get("/", async (req: Request, res: Response) => {
		try {
			const db = getDatabase()
			const problems = await db.listProblems("published")
			return res.json(
				problems.map((p) => ({
					id: p.id,
					slug: p.slug,
					title: p.title,
					difficulty: p.difficulty,
					timeLimitMs: p.time_limit_ms,
					memoryLimitMb: p.memory_limit_mb,
					version: p.version,
					createdAt: p.created_at,
				}))
			)
		} catch (err: any) {
			return res.status(500).json({ error: err.message || "Failed to list problems" })
		}
	})

	// GET /api/problems/:slug -> problem details, statement, samples
	router.get("/:slug", async (req: Request, res: Response) => {
		try {
			const db = getDatabase()
			const problem = await db.getProblemBySlug(req.params.slug)
			if (!problem) {
				return res.status(404).json({ error: `Problem '${req.params.slug}' not found` })
			}

			const config = await db.getProblemConfig(problem.id)
			const samples = await db.getSampleTests(problem.id)

			return res.json({
				id: problem.id,
				slug: problem.slug,
				title: problem.title,
				difficulty: problem.difficulty,
				statementMd: problem.statement_md,
				timeLimitMs: problem.time_limit_ms,
				memoryLimitMb: problem.memory_limit_mb,
				version: problem.version,
				status: problem.status,
				comparison: config?.comparison || "exact",
				samples: samples.map((s) => ({
					id: s.id,
					input: s.input,
					output: s.output,
					explanation: s.explanation,
				})),
			})
		} catch (err: any) {
			return res.status(500).json({ error: err.message || "Failed to get problem" })
		}
	})

	// POST /api/problems/author -> Admin Gemini authoring endpoint
	router.post("/author", async (req: Request, res: Response) => {
		try {
			if (!process.env.ADMIN_SECRET) {
				return res.status(503).json({
					error: "Admin authoring is disabled until ADMIN_SECRET is configured on the server",
				})
			}
			if (!verifyAdminSecret(req.headers["x-admin-secret"])) {
				return res.status(401).json({ error: "Unauthorized: invalid or missing x-admin-secret header" })
			}

			const { statement, slug, title, difficulty = "easy" } = req.body
			if (!statement || !slug || !title) {
				return res.status(400).json({ error: "statement, slug, and title are required" })
			}

			const result = await authorProblem(statement, slug, title, difficulty)
			return res.json(result)
		} catch (err: any) {
			return res.status(500).json({ error: err.message || "Authoring failed" })
		}
	})

	return router
}
