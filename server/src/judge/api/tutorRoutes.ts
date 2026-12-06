import { Router, Request, Response } from "express"
import { getDatabase } from "../db/database"

export function createTutorRouter(): Router {
	const router = Router()

	router.post("/hint", async (req: Request, res: Response) => {
		try {
			const { problemId, code, language = "python3", verdict, failedTier } = req.body
			if (!problemId || !code || !verdict) {
				return res.status(400).json({ error: "problemId, code, and verdict are required" })
			}

			const db = getDatabase()
			const problem = await db.getProblemById(Number(problemId))
			if (!problem) {
				return res.status(404).json({ error: "Problem not found" })
			}

			const apiKey = process.env.GEMINI_API_KEY
			if (!apiKey) {
				return res.status(503).json({ error: "AI Tutor is not configured on the server" })
			}

			let systemPrompt = ""
			let userPrompt = ""

			if (verdict === "WA") {
				systemPrompt = `You are an encouraging computer science professor and coding mentor.
The student submitted a solution to a problem and received a Wrong Answer verdict.
Your goal is to explain the likely logical error or edge-case without revealing any hidden test cases or writing the full solution for them.
Give a clear, actionable hint that helps them discover the bug themselves. Keep it under 150 words.`

				userPrompt = `Problem: ${problem.title}
Statement:
${problem.statement_md}

Student's code (${language}):
\`\`\`${language}
${code}
\`\`\`

The solution failed on a test case in the '${failedTier || "test"}' size tier.
Provide a helpful, educational hint pointing out what logic or edge case they should reconsider.`
			} else if (verdict === "AC") {
				systemPrompt = `You are an expert algorithm analysis tutor.
The student's solution was Accepted.
Provide a concise analysis of:
1. Time complexity (Big-O)
2. Space complexity (Big-O)
3. One potential optimization or alternative approach if applicable.
Keep it under 150 words.`

				userPrompt = `Problem: ${problem.title}
Student's accepted code (${language}):
\`\`\`${language}
${code}
\`\`\`
Analyze the time and space complexity and suggest any potential improvements.`
			} else {
				systemPrompt = `You are a helpful coding tutor. Explain the likely cause of this ${verdict} error and how to address it in under 100 words.`
				userPrompt = `Student code (${language}):
\`\`\`${language}
${code}
\`\`\`
Verdict: ${verdict}`
			}

			const response = await fetch(
				`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${apiKey}`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
					}),
				}
			)

			if (!response.ok) {
				return res.status(502).json({ error: "AI Tutor temporarily unavailable" })
			}

			const data: any = await response.json()
			const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No hint available"

			return res.json({
				verdict,
				hint: text,
			})
		} catch (err: any) {
			return res.status(500).json({ error: err.message || "Tutor error" })
		}
	})

	return router
}
