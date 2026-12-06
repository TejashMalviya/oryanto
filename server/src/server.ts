import express, { Response, Request } from "express"
import dotenv from "dotenv"
import http from "http"
import cors from "cors"
import { spawn } from "child_process"
import { promises as fs, existsSync, readdirSync } from "fs"
import { SocketEvent, SocketId } from "./types/socket"
import { USER_CONNECTION_STATUS, USER_ROLE, ROOM_MODE, User } from "./types/user"
import { Server } from "socket.io"
import path from "path"
import os from "os"
import crypto from "crypto"
import {
	createRateLimiter,
	getAllowedOrigins,
	getSandboxedProcessEnv,
	isOriginAllowed,
	sanitizeJavaClassName,
	securityHeadersMiddleware,
} from "./utils/security"
import {
	createArena,
	joinArena,
	leaveArena,
	startCountdown,
	startArena,
	endArena,
	getArenaList,
	getArenaById,
	getArenaPlayer,
	updatePlayerStatus,
	updatePlayerCode,
	handlePlayerDisconnect,
	handlePlayerReconnect,
	buildLeaderboard,
	recordSubmission
} from "./arena/arenaEngine"
import { judgeSubmission, runTestCases, realtimeAiMonitorCode, runCustomInput } from "./arena/arenaJudge"
import { ArenaSubmission, SUBMISSION_VERDICT, PLAYER_STATUS, ARENA_STATUS } from "./types/arena"

dotenv.config()

type RunResponse = {
	stdout: string
	stderr: string
	code: number | null
	signal: NodeJS.Signals | null
	output: string
	message: string | null
	status: string | null
}

type Runtime = {
	language: string
	version: string
	aliases: string[]
}

type GeminiCandidate = {
	content?: {
		parts?: Array<{ text?: string }>
	}
}

const localRuntimes: Runtime[] = [
	{
		language: "javascript",
		version: process.versions.node,
		aliases: ["js", "node", "javascript"],
	},
	{
		language: "typescript",
		version: process.versions.node,
		aliases: ["ts", "typescript"],
	},
	{
		language: "python",
		version: "3",
		aliases: ["py", "python", "python3"],
	},
	{
		language: "java",
		version: "17",
		aliases: ["java", "jar"],
	},
]

const runtimeFileExtensions: Record<string, string> = {
	javascript: "js",
	typescript: "ts",
	python: "py",
	java: "java",
}

function buildRunResponse(
	stdout: string,
	stderr: string,
	code: number | null,
	signal: NodeJS.Signals | null,
): RunResponse {
	return {
		stdout,
		stderr,
		code,
		signal,
		output: `${stdout}${stderr}`,
		message: code === 0 ? null : "Execution finished with errors",
		status: code === 0 ? null : "RE",
	}
}

function getJavaBinaries(): { java: string; javac: string } {
	if (process.env.JAVA_HOME) {
		const javaBin = path.join(process.env.JAVA_HOME, "bin", process.platform === "win32" ? "java.exe" : "java")
		const javacBin = path.join(process.env.JAVA_HOME, "bin", process.platform === "win32" ? "javac.exe" : "javac")
		if (existsSync(javaBin)) {
			return { java: `"${javaBin}"`, javac: `"${javacBin}"` }
		}
	}

	if (process.platform === "win32") {
		const candidateRoots = [
			"C:\\Program Files\\Eclipse Adoptium",
			"C:\\Program Files\\Java",
			"C:\\Program Files\\Microsoft",
			"C:\\Program Files (x86)\\Java",
		]
		for (const root of candidateRoots) {
			try {
				if (existsSync(root)) {
					const subdirs = readdirSync(root)
					for (const sub of subdirs) {
						const javaBin = path.join(root, sub, "bin", "java.exe")
						const javacBin = path.join(root, sub, "bin", "javac.exe")
						if (existsSync(javaBin)) {
							return { java: `"${javaBin}"`, javac: `"${javacBin}"` }
						}
					}
				}
			} catch {}
		}
	}

	return { java: "java", javac: "javac" }
}

const EXECUTION_TIMEOUT_MS = 10_000
const MAX_OUTPUT_BYTES = 256 * 1024

async function runLocalCode(language: string, sourceFile: string, stdin = "") {
	const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "oryanto-"))
	const extension = runtimeFileExtensions[language]
	if (!extension) {
		throw new Error(`Unsupported language: ${language}`)
	}

	const filePath = path.join(tempDir, `main.${extension}`)
	await fs.writeFile(filePath, sourceFile, "utf8")

	const runCommand = (command: string, args: string[] = []) =>
		new Promise<RunResponse>((resolve) => {
			const child = spawn(command, args, {
				cwd: tempDir,
				shell: process.platform === "win32",
				env: getSandboxedProcessEnv(),
			})

			let stdout = ""
			let stderr = ""
			let settled = false

			const finish = (res: RunResponse) => {
				if (settled) return
				settled = true
				clearTimeout(timeoutId)
				resolve(res)
			}

			const timeoutId = setTimeout(() => {
				try {
					child.kill("SIGKILL")
				} catch {
					// ignore kill failure
				}
				finish(buildRunResponse(stdout, `${stderr}\nExecution timed out (10s limit).`.trim(), 124, "SIGKILL"))
			}, EXECUTION_TIMEOUT_MS)

			child.stdout.on("data", (chunk) => {
				if (stdout.length < MAX_OUTPUT_BYTES) {
					stdout += chunk.toString().slice(0, MAX_OUTPUT_BYTES - stdout.length)
				}
			})

			child.stderr.on("data", (chunk) => {
				if (stderr.length < MAX_OUTPUT_BYTES) {
					stderr += chunk.toString().slice(0, MAX_OUTPUT_BYTES - stderr.length)
				}
			})

			child.on("error", (error) => {
				finish(
					buildRunResponse(
						stdout,
						stderr || error.message,
						1,
						null,
					),
				)
			})

			child.on("close", (code, signal) => {
				finish(buildRunResponse(stdout, stderr, code, signal))
			})

			if (stdin) {
				child.stdin.write(stdin)
			}
			child.stdin.end()
		})

	try {
		if (language === "javascript") {
			return await runCommand("node", [filePath])
		}

		if (language === "typescript") {
			const tsNodeBinary = path.join(
				process.cwd(),
				"node_modules",
				".bin",
				process.platform === "win32" ? "ts-node.cmd" : "ts-node",
			)
			return await runCommand(tsNodeBinary, [filePath])
		}

		if (language === "python") {
			return await runCommand("python", [filePath])
		}

		if (language === "java") {
			const className = sanitizeJavaClassName(sourceFile)
			const javaFilePath = path.join(tempDir, `${className}.java`)
			await fs.writeFile(javaFilePath, sourceFile, "utf8")

			const { java: javaCmd, javac: javacCmd } = getJavaBinaries()

			// Try single-file execution (Java 11+)
			const singleRun = await runCommand(javaCmd, [javaFilePath])
			if (singleRun.code === 0 || (singleRun.stderr && !singleRun.stderr.toLowerCase().includes("not recognized") && !singleRun.stderr.toLowerCase().includes("cannot find"))) {
				return singleRun
			}

			// Fallback: javac compile then java execute
			const compile = await runCommand(javacCmd, [javaFilePath])
			if (compile.code !== 0) {
				return compile
			}
			return await runCommand(javaCmd, ["-cp", tempDir, className])
		}

		throw new Error(`Unsupported language: ${language}`)
	} catch (error: any) {
		return buildRunResponse(
			error?.stdout ?? "",
			error?.stderr ?? error?.message ?? "",
			error?.code ?? 1,
			error?.signal ?? null,
		)
	} finally {
		await fs.rm(tempDir, { recursive: true, force: true })
	}
}

const app = express()
app.disable("x-powered-by")
app.set("trust proxy", 1)
app.use(securityHeadersMiddleware)
app.use(express.json({ limit: "1mb" }))

app.use(
	cors({
		origin: (origin, callback) => {
			if (isOriginAllowed(origin)) {
				return callback(null, true)
			}
			return callback(new Error("CORS origin not allowed"))
		},
	}),
)

const aiRateLimiter = createRateLimiter({
	windowMs: 60_000,
	max: 30,
	message: "AI request rate limit exceeded. Please wait a moment and try again.",
})

const execRateLimiter = createRateLimiter({
	windowMs: 60_000,
	max: 40,
	message: "Execution rate limit exceeded. Please wait a moment and try again.",
})

app.use(["/api/copilot", "/api/codebuddy", "/api/interview/analyze-cheat", "/api/tutor"], aiRateLimiter)
app.use("/api/v2/execute", execRateLimiter)

// Zero-Storage Judge API Routes
import { createSubmissionRouter } from "./judge/api/submissionRoutes"
import { createProblemRouter } from "./judge/api/problemRoutes"
import { createTutorRouter } from "./judge/api/tutorRoutes"
import { getDatabase } from "./judge/db/database"
import { getSubmissionWorker } from "./judge/queue/submissionWorker"

app.use("/api/submissions", createSubmissionRouter())
app.use("/api/problems", createProblemRouter())
app.use("/api/tutor", createTutorRouter())

// Initialize judge DB, worker, and seed initial problems
getDatabase().init().then(async () => {
	getSubmissionWorker().start()
	const db = getDatabase()
	const existing = await db.listProblems()
	if (existing.length === 0) {
		// Seed Maximum Subarray Sum
		await db.createProblem(
			{
				slug: "maximum-subarray-sum",
				title: "Maximum Subarray Sum",
				difficulty: "medium",
				statement_md: `# Maximum Subarray Sum\n\nGiven an integer array \`nums\`, find the subarray with the largest sum, and return *its sum*.\n\nA **subarray** is a contiguous non-empty sequence of elements within an array.\n\n### Input Format\n- **Line 1:** An integer \`n\` ($1 \\le n \\le 100,000$)\n- **Line 2:** \`n\` space-separated integers\n\n### Output Format\n- Print a single integer representing the maximum subarray sum.\n\n### Constraints\n- $1 \\le n \\le 100,000$\n- $-10^9 \\le nums[i] \\le 10^9$`,
				version: 1,
				status: "published",
				time_limit_ms: 2000,
				memory_limit_mb: 256,
			},
			[
				{
					kind: "generator",
					language: "python3",
					source: `import sys, random\nseed, tier = int(sys.argv[1]), sys.argv[2]\nrng = random.Random(seed)\nN = {'tiny': 8, 'small': 200, 'medium': 5000, 'large': 100000, 'adversarial': 100000}[tier]\nn = rng.randint(1, N)\nif tier == 'adversarial':\n    mode = rng.choice(['all_neg', 'all_pos', 'alternating', 'max_mag'])\n    if mode == 'all_neg':     a = [rng.randint(-10**9, -1) for _ in range(n)]\n    elif mode == 'all_pos':   a = [rng.randint(1, 10**9) for _ in range(n)]\n    elif mode == 'alternating': a = [(10**9 if i % 2 else -10**9) for i in range(n)]\n    else:                     a = [rng.choice([-10**9, 10**9]) for _ in range(n)]\nelse:\n    a = [rng.randint(-10**9, 10**9) for _ in range(n)]\nprint(n); print(' '.join(map(str, a)))\n`
				},
				{
					kind: "reference",
					language: "python3",
					source: `import sys\nd = sys.stdin.read().split()\nif not d: sys.exit(0)\nn = int(d[0]); a = list(map(int, d[1:1+n]))\nbest = cur = a[0]\nfor x in a[1:]:\n    cur = max(x, cur + x); best = max(best, cur)\nprint(best)\n`
				},
				{
					kind: "alt_reference",
					language: "python3",
					source: `import sys\nd = sys.stdin.read().split()\nif not d: sys.exit(0)\nn = int(d[0]); a = list(map(int, d[1:1+n]))\nprint(max(sum(a[i:j+1]) for i in range(n) for j in range(i, n)))\n`
				}
			],
			{
				seeds: Array.from({ length: 40 }, (_, i) => i + 1),
				tiers: { "1": "tiny", "9": "small", "21": "medium", "31": "large", "37": "adversarial" },
				comparison: "exact",
				float_eps: 1e-6,
			},
			[
				{
					input: "9\n-2 1 -3 4 -1 2 1 -5 4\n",
					output: "6\n",
					explanation: "The subarray [4, -1, 2, 1] has the largest sum 6."
				},
				{
					input: "1\n1\n",
					output: "1\n",
					explanation: "The subarray [1] has the largest sum 1."
				},
				{
					input: "5\n5 4 -1 7 8\n",
					output: "23\n",
					explanation: "The subarray [5, 4, -1, 7, 8] has the largest sum 23."
				}
			]
		)

		// Seed Two Sum
		await db.createProblem(
			{
				slug: "two-sum",
				title: "Two Sum",
				difficulty: "easy",
				statement_md: `# Two Sum\n\nGiven an array of integers \`nums\` and an integer \`target\`, return *indices of the two numbers such that they add up to \`target\`*.\n\nYou may assume that each input would have **exactly one solution**, and you may not use the same element twice.\n\n### Input Format\n- **Line 1:** Two integers \`n\` and \`target\` ($2 \\le n \\le 10,000$)\n- **Line 2:** \`n\` space-separated integers representing \`nums\`\n\n### Output Format\n- Print two space-separated indices \`i j\` with $i < j$.\n\n### Constraints\n- $2 \\le n \\le 10,000$\n- $-10^9 \\le nums[i], target \\le 10^9$`,
				version: 1,
				status: "published",
				time_limit_ms: 2000,
				memory_limit_mb: 256,
			},
			[
				{
					kind: "generator",
					language: "python3",
					source: `import sys, random\nseed, tier = int(sys.argv[1]), sys.argv[2]\nrng = random.Random(seed)\nN = {'tiny': 5, 'small': 50, 'medium': 1000, 'large': 10000, 'adversarial': 10000}[tier]\nn = rng.randint(2, N)\nnums = [rng.randint(-10**5, 10**5) for _ in range(n)]\ni, j = sorted(rng.sample(range(n), 2))\ntarget = nums[i] + nums[j]\nprint(f"{n} {target}")\nprint(' '.join(map(str, nums)))\n`
				},
				{
					kind: "reference",
					language: "python3",
					source: `import sys\nd = sys.stdin.read().split()\nif not d: sys.exit(0)\nn, target = int(d[0]), int(d[1])\nnums = list(map(int, d[2:2+n]))\nseen = {}\nfor idx, x in enumerate(nums):\n    comp = target - x\n    if comp in seen:\n        print(f"{seen[comp]} {idx}")\n        sys.exit(0)\n    seen[x] = idx\n`
				}
			],
			{
				seeds: Array.from({ length: 40 }, (_, i) => i + 1),
				tiers: { "1": "tiny", "9": "small", "21": "medium", "31": "large", "37": "adversarial" },
				comparison: "exact",
				float_eps: 1e-6,
			},
			[
				{
					input: "4 9\n2 7 11 15\n",
					output: "0 1\n",
					explanation: "Because nums[0] + nums[1] == 9, we return 0 1."
				},
				{
					input: "3 6\n3 2 4\n",
					output: "1 2\n",
					explanation: "Because nums[1] + nums[2] == 6, we return 1 2."
				}
			]
		)
	}
})

interface ServerProctorEvent {
	id: string
	timestamp: number
	username: string
	type: "paste" | "tab_switch" | "wpm_spike" | "phone_transcribe_pattern" | "ai_stylometry_match"
	severity: "low" | "medium" | "high" | "critical"
	title: string
	description: string
	meta?: any
}

interface RoomMetadata {
	roomId: string
	isInterviewMode: boolean
	aiDisabled: boolean
	proctorEvents: ServerProctorEvent[]
	cheatScore: number
	riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
}

const roomMetadataMap = new Map<string, RoomMetadata>()

function getOrCreateRoomMetadata(roomId: string, isInterviewMode = false): RoomMetadata {
	let meta = roomMetadataMap.get(roomId)
	if (!meta) {
		meta = {
			roomId,
			isInterviewMode,
			aiDisabled: isInterviewMode,
			proctorEvents: [],
			cheatScore: 0,
			riskLevel: "LOW",
		}
		roomMetadataMap.set(roomId, meta)
	}
	if (isInterviewMode) {
		meta.isInterviewMode = true
	}
	return meta
}

function computeRoomCheatScore(events: ServerProctorEvent[]): { score: number; riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" } {
	let score = 0
	for (const e of events) {
		if (e.type === "paste") {
			const lines = e.meta?.pastedLines || 1
			const chars = e.meta?.pastedChars || 50
			score += (lines >= 5 || chars >= 150) ? 35 : 15
		} else if (e.type === "tab_switch") {
			score += 15
		} else if (e.type === "wpm_spike" || e.type === "phone_transcribe_pattern") {
			score += 25
		} else if (e.type === "ai_stylometry_match") {
			score += 35
		}
	}
	score = Math.min(100, Math.max(0, score))
	let riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" = "LOW"
	if (score >= 80) riskLevel = "CRITICAL"
	else if (score >= 60) riskLevel = "HIGH"
	else if (score >= 30) riskLevel = "MEDIUM"

	return { score, riskLevel }
}

function isAiBlockedForRoom(req: Request): boolean {
	const roomId = (req.headers["x-room-id"] as string) || req.body?.roomId
	if (roomId) {
		const meta = roomMetadataMap.get(roomId)
		if (meta?.isInterviewMode) {
			return meta.aiDisabled !== false
		}
	}
	return false
}

function resolveGeminiApiKey(req: Request): string | undefined {
	return process.env.GEMINI_API_KEY || (req.headers["x-gemini-api-key"] as string) || req.body?.apiKey
}

app.post("/api/copilot/generate", async (req: Request, res: Response) => {
	if (isAiBlockedForRoom(req)) {
		return res.status(403).json({ message: "AI assistance is disabled by the interviewer in this session." })
	}
	try {
		const geminiApiKey = resolveGeminiApiKey(req)
		if (!geminiApiKey) {
			return res.status(500).json({
				message: "GEMINI_API_KEY is not configured on the server",
			})
		}

		const prompt = String(req.body?.prompt ?? "").trim()
		if (!prompt) {
			return res.status(400).json({ message: "prompt is required" })
		}

		const systemPrompt =
			"You are a code generator copilot for project named Oryanto. Generate code based on the given prompt without any explanation. Return only the code, formatted in Markdown using the appropriate language syntax (e.g., js for JavaScript, py for Python). Do not include any additional text or explanations. If you don't know the answer, respond with 'I don't know'."

		const generatedText = await callGemini(geminiApiKey, systemPrompt, prompt, 0.2, 4096)
		return res.json({ text: generatedText })
	} catch (error: any) {
		console.error("[Copilot error]:", error?.message)
		return res.status(500).json({
			message: error?.message ?? "Failed to generate code",
		})
	}
})

async function callGemini(
    apiKey: string,
    systemPrompt: string,
    userPrompt: string,
    temperature = 0.2,
    maxTokens = 512
): Promise<string> {
    const modelsToTry = Array.from(new Set([
        process.env.GEMINI_MODEL || "gemini-3-flash-preview",
        "gemini-3-flash-preview",
        "gemini-2.5-flash",
        "gemini-3.5-flash",
        "gemini-3.6-flash",
    ]))

    let lastError = ""
    for (const model of modelsToTry) {
        try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
            const controller = new AbortController()
            const timeout = setTimeout(() => controller.abort(), 12000)

            const response = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
                    generationConfig: { temperature, topP: 0.95, maxOutputTokens: maxTokens },
                }),
                signal: controller.signal,
            })
            clearTimeout(timeout)

            if (response.ok) {
                const data = (await response.json()) as { candidates?: GeminiCandidate[] }
                const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim() ?? ""
                if (text) return text
            }

            const errorText = await response.text()
            lastError = `Model ${model} returned ${response.status}: ${errorText}`
            console.warn(`[Gemini] ${model} attempt failed: ${response.status}. Retrying next model...`)
        } catch (err: any) {
            lastError = err?.message || "fetch failed"
            console.warn(`[Gemini] ${model} network error: ${lastError}. Retrying next model...`)
        }
    }
    throw new Error(lastError || "Failed to reach Gemini API")
}

function extractJson<T = any>(text: string, fallback: T): T {
    try {
        const clean = text.replace(/^```[a-z]*\s*/i, "").replace(/\s*```$/i, "").trim()
        const match = clean.match(/\{[\s\S]*\}/)
        if (match) {
            return JSON.parse(match[0])
        }
    } catch (e) {
        // Fallback
    }
    return fallback
}

app.post("/api/codebuddy/suggest", async (req: Request, res: Response) => {
    if (isAiBlockedForRoom(req)) {
        return res.status(403).json({ message: "AI assistance is disabled by the interviewer in this session." })
    }
    try {
        const geminiApiKey = resolveGeminiApiKey(req)
        if (!geminiApiKey) {
            return res.status(500).json({ message: "Gemini API key not configured. Please provide one in settings." })
        }

        const { code = "", cursorPosition = 0, language = "javascript", problemStatement = "", suggestionType = "code" } = req.body ?? {}

        const systemPrompt = `You are a real-time coding buddy assistant for competitive programming and coding practice.
You track the user's code in real-time.
${problemStatement ? `The user is solving this problem:\n"""\n${problemStatement}\n"""\n` : ""}
Your task: Suggest the immediate next step or line(s) of code.

Rules:
- If suggestionType is 'code': Provide ONLY the next 1-2 lines of clean code to continue the solution. No markdown, no fences, no explanation.
- If suggestionType is 'hint': Provide a concise 1-line hint or comment describing the exact next action/logic (e.g. "// Next: iterate through array and check if complement exists in set").
- Match existing indentation and variable names.
- Keep it concise and immediately actionable.`

        const userPrompt = `Language: ${language}
${problemStatement ? `Problem: ${problemStatement}\n` : ""}
Current Code:
\`\`\`${language}
${code}
\`\`\`
Cursor is at position ${cursorPosition}.
Provide the immediate next ${suggestionType === "hint" ? "approach hint" : "code line"}:`

        const text = await callGemini(geminiApiKey, systemPrompt, userPrompt, 0.1, 128)
        const cleanSuggestion = text.replace(/^```[\w]*\n?/, "").replace(/\n?```$/, "").trim()

        return res.json({ suggestion: cleanSuggestion })
    } catch (error: any) {
        console.error("[CodeBuddy suggest error]:", error.message)
        return res.status(500).json({ message: error?.message ?? "Failed to generate suggestion" })
    }
})

app.post("/api/codebuddy/help", async (req: Request, res: Response) => {
    if (isAiBlockedForRoom(req)) {
        return res.status(403).json({ message: "AI assistance is disabled by the interviewer in this session." })
    }
    try {
        const geminiApiKey = resolveGeminiApiKey(req)
        if (!geminiApiKey) {
            return res.status(500).json({ message: "Gemini API key not configured. Please provide one in settings." })
        }

        const { code = "", cursorPosition = 0, language = "javascript", problemStatement = "" } = req.body ?? {}

        const systemPrompt = `You are Code Buddy, a supportive pair-programming mentor.
${problemStatement ? `The user is solving this problem:\n"""\n${problemStatement}\n"""\n` : ""}
The user paused their coding and asked for help.

Respond in structured JSON format with this exact schema:
{
  "message": "Brief encouraging analysis (2-3 sentences max) of where they currently are and the next logic step",
  "approachHint": "Short 1-2 sentence hint on what algorithm/data structure or logic to apply next",
  "nextCodeLine": "1-3 lines of code they can write right now to make progress"
}
Ensure the output is valid JSON only.`

        const userPrompt = `Language: ${language}
${problemStatement ? `Problem Statement: ${problemStatement}\n` : ""}
Current Code:
\`\`\`${language}
${code}
\`\`\`
Cursor position: ${cursorPosition}. What should I do next?`

        const raw = await callGemini(geminiApiKey, systemPrompt, userPrompt, 0.3, 400)
        const parsed = extractJson(raw, {
            message: raw,
            approachHint: raw,
            nextCodeLine: "",
        })

        return res.json(parsed)
    } catch (error: any) {
        console.error("[CodeBuddy help error]:", error.message)
        return res.status(500).json({ message: error?.message ?? "Failed to generate help" })
    }
})

app.post("/api/codebuddy/hint", async (req: Request, res: Response) => {
    if (isAiBlockedForRoom(req)) {
        return res.status(403).json({ message: "AI assistance is disabled by the interviewer in this session." })
    }
    try {
        const geminiApiKey = resolveGeminiApiKey(req)
        if (!geminiApiKey) {
            return res.status(500).json({ message: "Gemini API key not configured. Please provide one in settings." })
        }

        const { code = "", language = "javascript", problemStatement = "" } = req.body ?? {}

        const systemPrompt = `You are a coding mentor. The user wants a conceptual hint without giving away the full code.
${problemStatement ? `The problem being solved:\n"""\n${problemStatement}\n"""\n` : ""}
Rules:
- Explain the logic, data structure, or algorithm concept in 2-3 clear sentences.
- Do NOT write whole code solutions.
- Give a hint on how to handle edge cases or the next logic block.`

        const userPrompt = `Language: ${language}
${problemStatement ? `Problem: ${problemStatement}\n` : ""}
Current Code:
\`\`\`${language}
${code}
\`\`\`
Give me a conceptual hint for what to do next:`

        const hint = await callGemini(geminiApiKey, systemPrompt, userPrompt, 0.4, 256)
        return res.json({ hint })
    } catch (error: any) {
        console.error("[CodeBuddy hint error]:", error.message)
        return res.status(500).json({ message: error?.message ?? "Failed to generate hint" })
    }
})

app.post("/api/codebuddy/explain-error", async (req: Request, res: Response) => {
    if (isAiBlockedForRoom(req)) {
        return res.status(403).json({ message: "AI assistance is disabled by the interviewer in this session." })
    }
    try {
        const geminiApiKey = resolveGeminiApiKey(req)
        if (!geminiApiKey) {
            return res.status(500).json({ message: "Gemini API key not configured. Please provide one in settings." })
        }

        const { code = "", errorOutput = "", language = "javascript", problemStatement = "" } = req.body ?? {}

        const systemPrompt = `You are Code Buddy, an expert debugging companion.
${problemStatement ? `The user is attempting to solve this problem:\n"""\n${problemStatement}\n"""\n` : ""}
The user ran their code and encountered an error or unexpected output.
Your goal is to clearly and kindly explain what is wrong and how to fix it.

Rules:
- Identify the exact bug or error (syntax error, runtime exception, logic flaw, or edge case).
- Explain WHY it happened in simple, friendly terms.
- Provide the corrected code snippet or exact fix.
- Keep the explanation under 150 words.
- Format with markdown.`

        const userPrompt = `Language: ${language}
${problemStatement ? `Problem: ${problemStatement}\n` : ""}
User's Code:
\`\`\`${language}
${code}
\`\`\`

Execution Output / Error:
\`\`\`
${errorOutput}
\`\`\`

Please explain what is wrong with my code and how to fix it:`

        const explanation = await callGemini(geminiApiKey, systemPrompt, userPrompt, 0.2, 512)
        return res.json({ explanation })
    } catch (error: any) {
        console.error("[CodeBuddy explain-error error]:", error.message)
        return res.status(500).json({ message: error?.message ?? "Failed to explain error" })
    }
})

app.post("/api/interview/analyze-cheat", async (req: Request, res: Response) => {
    try {
        const geminiApiKey = resolveGeminiApiKey(req)
        if (!geminiApiKey) {
            return res.status(500).json({ message: "Gemini API key not configured. Please provide one in settings or on the server." })
        }

        const { code = "", language = "unknown", telemetry, events = [], problemStatement = "" } = req.body ?? {}
        if (!code && events.length === 0) {
            return res.status(400).json({ message: "Code or telemetry events are required for cheat analysis." })
        }

        const systemPrompt = `You are an elite Anti-Cheat Proctor and AI Code Detection Engine for technical coding interviews.
Analyze the candidate's code, typing telemetry, and flagged behavior to determine whether they cheated (e.g. copied from a phone, used ChatGPT/Claude, pasted code, or transcribed without understanding).

Look for:
1. AI Stylometry: Textbook ChatGPT variable naming (dummy, curr, prev, dp, memo, res, left, right), unprompted complexity comments ("// Time Complexity: O(N)", "// Base case"), synthetic boilerplate.
2. Telemetry signals: Pasted blocks, high WPM with near-zero backspaces (typical of phone transcription), frequent tab switches.
3. Code authenticity: Does the code look human-crafted with natural structure, or AI-generated?

You MUST reply with ONLY a valid JSON object matching this schema (NO markdown backticks, just raw JSON):
{
  "cheatScore": <number between 0 and 100 representing percentage chance of cheating>,
  "riskLevel": "<LOW | MEDIUM | HIGH | CRITICAL>",
  "summary": "<2-3 sentence overview of findings>",
  "reasons": ["<reason 1>", "<reason 2>", ...],
  "suspiciousSnippets": ["<line or comment that raised suspicion>", ...],
  "interviewerQuestions": [
    "<Technical question 1 to quiz candidate on specific logic>",
    "<Technical question 2 to ask how they would handle an edge case>",
    "<Technical question 3 to verify they genuinely wrote this>"
  ]
}`

        const userPrompt = `Language: ${language}
${problemStatement ? `Problem Statement: ${problemStatement}\n` : ""}
Candidate Code:
\`\`\`${language}
${code}
\`\`\`

Candidate Telemetry:
- Pastes Detected: ${telemetry?.pasteCount ?? 0} (largest paste: ${telemetry?.largestPasteChars ?? 0} chars, ${telemetry?.largestPasteLines ?? 0} lines)
- Window Lost Focus / Tab Switches: ${telemetry?.tabSwitchCount ?? 0} times (away duration: ${telemetry?.totalAwaySeconds ?? 0}s)
- Current WPM: ${telemetry?.currentWpm ?? 0} WPM (average: ${telemetry?.averageWpm ?? 0} WPM)
- Keystrokes & Corrections: ${telemetry?.backspaceCount ?? 0} backspaces out of ${telemetry?.totalKeystrokes ?? 0} total keystrokes (backspace ratio: ${((telemetry?.backspaceRatio ?? 0) * 100).toFixed(1)}%)
- Recent Flags: ${events.map((e: any) => e.title).join(", ") || "None"}

Analyze the submission and return valid JSON.`

        const rawResult = await callGemini(geminiApiKey, systemPrompt, userPrompt, 0.1, 1024)
        const score = (telemetry?.pasteCount > 0 || events.length > 0) ? 65 : 15
        const parsed = extractJson(rawResult, {
            cheatScore: score,
            riskLevel: score >= 60 ? "HIGH" : "LOW",
            summary: rawResult.slice(0, 250),
            reasons: ["Telemetry anomaly detected", "AI analysis completed"],
            suspiciousSnippets: [],
            interviewerQuestions: [
                "Can you explain your code line-by-line?",
                "What is the time and space complexity of your solution?",
                "How would your approach handle negative or empty inputs?"
            ]
        })
        return res.json(parsed)
    } catch (error: any) {
        console.error("[Anti-Cheat analyze error]:", error.message)
        return res.status(500).json({ message: error?.message ?? "Failed to analyze code for cheating" })
    }
})

app.get("/api/v2/runtimes", (_req: Request, res: Response) => {
	res.json(localRuntimes)
})

app.post("/api/v2/execute", async (req: Request, res: Response) => {
	try {
		const { language, files, stdin = "" } = req.body ?? {}
		if (!language || !Array.isArray(files) || files.length === 0) {
			return res.status(400).json({ message: "language and files are required" })
		}

		const sourceFile = String(files[0]?.content ?? "")
		const langNormalized = String(language).toLowerCase().trim()
		const runtime = localRuntimes.find(
			(item) => item.language.toLowerCase() === langNormalized || item.aliases.some((a) => a.toLowerCase() === langNormalized),
		)
		if (!runtime) {
			return res.status(400).json({ message: `Unsupported language: ${language}` })
		}

		const run = await runLocalCode(runtime.language, sourceFile, String(stdin))
		return res.json({
			language: runtime.language,
			version: runtime.version,
			run,
		})
	} catch (error: any) {
		return res.status(500).json({
			message: error?.message ?? "Failed to execute code",
		})
	}
})

app.use(express.static(path.join(__dirname, "public"))) // Serve static files

const server = http.createServer(app)
const io = new Server(server, {
	cors: {
		origin: (origin, callback) => {
			if (isOriginAllowed(origin)) {
				return callback(null, true)
			}
			return callback(new Error("Socket CORS origin not allowed"))
		},
	},
	maxHttpBufferSize: 1e7,
	pingTimeout: 60000,
})

let userSocketMap: User[] = []

// Function to get all users in a room
function getUsersInRoom(roomId: string): User[] {
	return userSocketMap.filter((user) => user.roomId == roomId)
}

// Function to get room id by socket id
function getRoomId(socketId: SocketId): string | null {
	const roomId = userSocketMap.find(
		(user) => user.socketId === socketId
	)?.roomId

	if (!roomId) {
		console.error("Room ID is undefined for socket ID:", socketId)
		return null
	}
	return roomId
}

function getUserBySocketId(socketId: SocketId): User | null {
	const user = userSocketMap.find((user) => user.socketId === socketId)
	if (!user) {
		console.error("User not found for socket ID:", socketId)
		return null
	}
	return user
}

io.on("connection", (socket) => {
	// Handle user actions
	socket.on(SocketEvent.JOIN_REQUEST, ({ roomId, username, role, roomMode }) => {
		// Check is username exist in the room
		const isUsernameExist = getUsersInRoom(roomId).filter(
			(u) => u.username === username
		)
		if (isUsernameExist.length > 0) {
			io.to(socket.id).emit(SocketEvent.USERNAME_EXISTS)
			return
		}

		const isInterview = roomMode === ROOM_MODE.INTERVIEW || role === USER_ROLE.INTERVIEWER || role === USER_ROLE.CANDIDATE
		const roomMeta = getOrCreateRoomMetadata(roomId, isInterview)

		let effectiveRole = role || USER_ROLE.COLLABORATOR
		let effectiveRoomMode = roomMode || ROOM_MODE.COLLABORATION

		if (roomMeta.isInterviewMode) {
			effectiveRoomMode = ROOM_MODE.INTERVIEW
			if (effectiveRole !== USER_ROLE.INTERVIEWER) {
				effectiveRole = USER_ROLE.CANDIDATE
			}
		}

		const user: User = {
			username,
			roomId,
			status: USER_CONNECTION_STATUS.ONLINE,
			cursorPosition: 0,
			typing: false,
			socketId: socket.id,
			currentFile: null,
			role: effectiveRole,
			roomMode: effectiveRoomMode,
		}
		userSocketMap.push(user)
		socket.join(roomId)
		socket.broadcast.to(roomId).emit(SocketEvent.USER_JOINED, { user })
		const users = getUsersInRoom(roomId)
		io.to(socket.id).emit(SocketEvent.JOIN_ACCEPTED, { user, users, roomMeta })
	})

	socket.on("disconnecting", () => {
		const user = getUserBySocketId(socket.id)
		if (user) {
			const roomId = user.roomId
			socket.broadcast
				.to(roomId)
				.emit(SocketEvent.USER_DISCONNECTED, { user })
			userSocketMap = userSocketMap.filter((u) => u.socketId !== socket.id)
			socket.leave(roomId)
		}

		const arenaDisconnect = handlePlayerDisconnect(socket.id)
		if (arenaDisconnect) {
			const { arenaId } = arenaDisconnect
			const arena = getArenaById(arenaId)
			if (arena) {
				io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_LEFT, {
					socketId: socket.id,
					players: Array.from(arena.players.values())
				})
			}
		}
	})

	// Handle file actions
	socket.on(
		SocketEvent.SYNC_FILE_STRUCTURE,
		({ fileStructure, openFiles, activeFile, socketId }) => {
			io.to(socketId).emit(SocketEvent.SYNC_FILE_STRUCTURE, {
				fileStructure,
				openFiles,
				activeFile,
			})
		}
	)

	socket.on(
		SocketEvent.DIRECTORY_CREATED,
		({ parentDirId, newDirectory }) => {
			const roomId = getRoomId(socket.id)
			if (!roomId) return
			socket.broadcast.to(roomId).emit(SocketEvent.DIRECTORY_CREATED, {
				parentDirId,
				newDirectory,
			})
		}
	)

	socket.on(SocketEvent.DIRECTORY_UPDATED, ({ dirId, children }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.DIRECTORY_UPDATED, {
			dirId,
			children,
		})
	})

	socket.on(SocketEvent.DIRECTORY_RENAMED, ({ dirId, newName }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.DIRECTORY_RENAMED, {
			dirId,
			newName,
		})
	})

	socket.on(SocketEvent.DIRECTORY_DELETED, ({ dirId }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.DIRECTORY_DELETED, { dirId })
	})

	socket.on(SocketEvent.FILE_CREATED, ({ parentDirId, newFile }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.FILE_CREATED, { parentDirId, newFile })
	})

	socket.on(SocketEvent.FILE_UPDATED, ({ fileId, newContent }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.FILE_UPDATED, {
			fileId,
			newContent,
		})
	})

	socket.on(SocketEvent.FILE_RENAMED, ({ fileId, newName }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.FILE_RENAMED, {
			fileId,
			newName,
		})
	})

	socket.on(SocketEvent.FILE_DELETED, ({ fileId }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.FILE_DELETED, { fileId })
	})

	// Handle user status
	socket.on(SocketEvent.USER_OFFLINE, ({ socketId }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socketId) {
				return { ...user, status: USER_CONNECTION_STATUS.OFFLINE }
			}
			return user
		})
		const roomId = getRoomId(socketId)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.USER_OFFLINE, { socketId })
	})

	socket.on(SocketEvent.USER_ONLINE, ({ socketId }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socketId) {
				return { ...user, status: USER_CONNECTION_STATUS.ONLINE }
			}
			return user
		})
		const roomId = getRoomId(socketId)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.USER_ONLINE, { socketId })
	})

	// Handle chat actions
	socket.on(SocketEvent.SEND_MESSAGE, ({ message }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.RECEIVE_MESSAGE, { message })
	})

	// Handle cursor position and selection
	socket.on(SocketEvent.TYPING_START, ({ cursorPosition, selectionStart, selectionEnd }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socket.id) {
				return {
					...user,
					typing: true,
					cursorPosition,
					selectionStart,
					selectionEnd
				}
			}
			return user
		})
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		socket.broadcast.to(roomId).emit(SocketEvent.TYPING_START, { user })
	})

	socket.on(SocketEvent.TYPING_PAUSE, () => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socket.id) {
				return { ...user, typing: false }
			}
			return user
		})
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		socket.broadcast.to(roomId).emit(SocketEvent.TYPING_PAUSE, { user })
	})

	// Handle cursor movement without typing
	socket.on(SocketEvent.CURSOR_MOVE, ({ cursorPosition, selectionStart, selectionEnd }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socket.id) {
				return {
					...user,
					cursorPosition,
					selectionStart,
					selectionEnd
				}
			}
			return user
		})
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		socket.broadcast.to(roomId).emit(SocketEvent.CURSOR_MOVE, { user })
	})

	socket.on(SocketEvent.REQUEST_DRAWING, () => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.REQUEST_DRAWING, { socketId: socket.id })
	})

	socket.on(SocketEvent.SYNC_DRAWING, ({ drawingData, socketId }) => {
		socket.broadcast
			.to(socketId)
			.emit(SocketEvent.SYNC_DRAWING, { drawingData })
	})

	socket.on(SocketEvent.DRAWING_UPDATE, ({ drawingData }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.DRAWING_UPDATE, {
			drawingData,
		})
	})

	// Proctoring and Anti-Cheat Event Handling
	socket.on(SocketEvent.PROCTOR_EVENT, (eventData) => {
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		const roomMeta = getOrCreateRoomMetadata(roomId)

		const newEvent: ServerProctorEvent = {
			id: Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
			timestamp: Date.now(),
			username: user.username,
			type: eventData.type || "paste",
			severity: eventData.severity || "medium",
			title: eventData.title || "Suspicious Activity",
			description: eventData.description || "",
			meta: eventData.meta || {},
		}

		roomMeta.proctorEvents.unshift(newEvent)
		if (roomMeta.proctorEvents.length > 100) {
			roomMeta.proctorEvents = roomMeta.proctorEvents.slice(0, 100)
		}

		const { score, riskLevel } = computeRoomCheatScore(roomMeta.proctorEvents)
		roomMeta.cheatScore = score
		roomMeta.riskLevel = riskLevel

		// Broadcast to all interviewers in the room
		const interviewers = getUsersInRoom(roomId).filter((u) => u.role === USER_ROLE.INTERVIEWER)
		for (const interviewer of interviewers) {
			io.to(interviewer.socketId).emit(SocketEvent.PROCTOR_SCORE_UPDATE, {
				events: roomMeta.proctorEvents,
				cheatScore: roomMeta.cheatScore,
				riskLevel: roomMeta.riskLevel,
				candidateUsername: user.username,
			})
		}
	})

	socket.on(SocketEvent.ROOM_SETTINGS_UPDATE, (settings) => {
		const user = getUserBySocketId(socket.id)
		if (!user || user.role !== USER_ROLE.INTERVIEWER) return
		const roomId = user.roomId
		const roomMeta = getOrCreateRoomMetadata(roomId)

		if (typeof settings.aiDisabled === "boolean") {
			roomMeta.aiDisabled = settings.aiDisabled
		}
		if (typeof settings.isInterviewMode === "boolean") {
			roomMeta.isInterviewMode = settings.isInterviewMode
		}

		io.to(roomId).emit(SocketEvent.ROOM_SETTINGS_UPDATE, {
			aiDisabled: roomMeta.aiDisabled,
			isInterviewMode: roomMeta.isInterviewMode,
		})
	})
	// Arena Events
	socket.on(SocketEvent.ARENA_CREATE, ({ config, username }) => {
		const arena = createArena(config, username, socket.id)
		joinArena(arena.id, username, socket.id)
		socket.join(`arena:${arena.id}`)
		socket.emit(SocketEvent.ARENA_CREATE, { arenaId: arena.id, arena: { ...arena, players: Array.from(arena.players.values()) } })
		io.emit(SocketEvent.ARENA_LIST_UPDATE, getArenaList())
	})

	socket.on(SocketEvent.ARENA_JOIN, ({ arenaId, username }) => {
		const result = joinArena(arenaId, username, socket.id)
		if (result.success && result.arena) {
			socket.join(`arena:${arenaId}`)
			socket.emit(SocketEvent.ARENA_JOIN, {
				arenaId,
				arena: { ...result.arena, players: Array.from(result.arena.players.values()) }
			})
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_JOINED, {
				player: result.arena.players.get(socket.id),
				players: Array.from(result.arena.players.values())
			})
			io.emit(SocketEvent.ARENA_LIST_UPDATE, getArenaList())
		} else {
			socket.emit(SocketEvent.ARENA_ERROR, { message: result.error })
		}
	})

	socket.on(SocketEvent.ARENA_LEAVE, ({ arenaId }) => {
		const player = leaveArena(arenaId, socket.id)
		socket.leave(`arena:${arenaId}`)
		if (player) {
			const arena = getArenaById(arenaId)
			if (arena) {
				io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_LEFT, {
					socketId: socket.id,
					players: Array.from(arena.players.values())
				})
			}
			io.emit(SocketEvent.ARENA_LIST_UPDATE, getArenaList())
		}
	})

	socket.on(SocketEvent.ARENA_START, ({ arenaId }) => {
		const arena = getArenaById(arenaId)
		if (arena && arena.creatorSocketId === socket.id) {
			startCountdown(arenaId, io)
			io.emit(SocketEvent.ARENA_LIST_UPDATE, getArenaList())
		}
	})

	socket.on(SocketEvent.ARENA_PLAYER_STATUS, ({ arenaId, status, code, language, telemetry }) => {
		updatePlayerStatus(arenaId, socket.id, status)
		const arena = getArenaById(arenaId)
		const player = getArenaPlayer(arenaId, socket.id)
		const currentCode = code !== undefined ? code : (player?.code || "")
		const currentLang = language !== undefined ? language : (player?.language || "javascript")
		updatePlayerCode(arenaId, socket.id, currentCode, currentLang, telemetry)
		if (arena) {
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_STATUS, {
				socketId: socket.id,
				status,
				players: Array.from(arena.players.values())
			})
			const leaderboard = buildLeaderboard(arenaId)
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_LEADERBOARD_UPDATE, { leaderboard })
		}
	})

	socket.on(SocketEvent.ARENA_RUN_CODE, async ({ arenaId, code, language, customInput }) => {
		console.log(`[ARENA_RUN_CODE] Socket ${socket.id} requesting run for arena=${arenaId}, lang=${language}, hasCustomInput=${typeof customInput === "string"}`)
		const arena = getArenaById(arenaId)
		if (!arena || !arena.problem) {
			console.log(`[ARENA_RUN_CODE] Arena ${arenaId} not found or expired`)
			socket.emit(SocketEvent.ARENA_ERROR, { message: "Arena session expired or restarted. Please recreate or rejoin an arena." })
			return
		}
		updatePlayerCode(arenaId, socket.id, code, language)
		updatePlayerStatus(arenaId, socket.id, PLAYER_STATUS.TESTING)
		io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_STATUS, {
			socketId: socket.id, status: PLAYER_STATUS.TESTING, players: Array.from(arena.players.values())
		})
		
		try {
			if (typeof customInput === "string") {
				const customResult = await runCustomInput(code, language, customInput)
				console.log(`[ARENA_RUN_CODE] Custom run finished: exit=${customResult.code}, time=${customResult.executionTime}ms`)
				socket.emit(SocketEvent.ARENA_RUN_RESULT, {
					results: [{
						id: "custom-1",
						passed: customResult.code === 0,
						actualOutput: customResult.stdout.trim(),
						expectedOutput: "",
						executionTime: customResult.executionTime,
						error: customResult.stderr.trim() || undefined,
					}],
					customOutput: customResult
				})
			} else {
				const geminiApiKey = process.env.GEMINI_API_KEY
				const results = await runTestCases(code, language, arena.problem.visibleTestCases, arena.problem, geminiApiKey)
				console.log(`[ARENA_RUN_CODE] Run complete: ${results.filter(r => r.passed).length}/${results.length} passed`)
				socket.emit(SocketEvent.ARENA_RUN_RESULT, { results })
			}
		} catch (runErr: any) {
			console.error("[ARENA_RUN_CODE] Error:", runErr)
			socket.emit(SocketEvent.ARENA_RUN_RESULT, { results: [] })
			socket.emit(SocketEvent.ARENA_ERROR, { message: "Test run error: " + (runErr?.message || "Execution error") })
		} finally {
			updatePlayerStatus(arenaId, socket.id, PLAYER_STATUS.CODING)
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_STATUS, {
				socketId: socket.id, status: PLAYER_STATUS.CODING, players: Array.from(arena.players.values())
			})
		}
	})

	socket.on(SocketEvent.ARENA_SUBMIT, async ({ arenaId, code, language, telemetry }) => {
		console.log(`[ARENA_SUBMIT] Socket ${socket.id} submitting code for arena=${arenaId}, lang=${language}, codeLen=${code?.length}`)
		const arena = getArenaById(arenaId)
		if (!arena || !arena.problem) {
			console.log(`[ARENA_SUBMIT] Arena ${arenaId} not found or expired`)
			socket.emit(SocketEvent.ARENA_ERROR, { message: "Arena session expired or restarted. Please recreate or rejoin an arena." })
			return
		}
		let player = getArenaPlayer(arenaId, socket.id)
		if (!player) {
			// Find player by connected socket or previous session
			for (const p of arena.players.values()) {
				if (!p.connected || p.socketId !== socket.id) {
					p.socketId = socket.id
					p.connected = true
					arena.players.set(socket.id, p)
					player = p
					break
				}
			}
		}
		if (!player) {
			console.log(`[ARENA_SUBMIT] Player record not found for socket ${socket.id}`)
			socket.emit(SocketEvent.ARENA_ERROR, { message: "Player record not found in arena. Please rejoin." })
			return
		}
		
		updatePlayerCode(arenaId, socket.id, code, language, telemetry)
		updatePlayerStatus(arenaId, socket.id, PLAYER_STATUS.SUBMITTED)
		io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_STATUS, {
			socketId: socket.id, status: PLAYER_STATUS.SUBMITTED, players: Array.from(arena.players.values())
		})

		try {
			const durationMinutes = arena.config.durationMinutes || 30
			const geminiApiKey = process.env.GEMINI_API_KEY
			const startTime = arena.startedAt || Date.now()
			console.log(`[ARENA_SUBMIT] Judging submission for player=${player.username}...`)
			const result = await judgeSubmission(code, language, arena.problem, startTime, durationMinutes, geminiApiKey)
			console.log(`[ARENA_SUBMIT] Judge finished: verdict=${result.verdict}, passed=${result.testCasesPassed}/${result.totalTestCases}`)
			
			const submission: ArenaSubmission = {
				id: crypto.randomUUID(),
				playerId: socket.id,
				username: player.username,
				code,
				language,
				submittedAt: Date.now(),
				verdict: result.verdict,
				testCasesPassed: result.testCasesPassed,
				totalTestCases: result.totalTestCases,
				executionTime: result.executionTime,
				scoring: result.scoring,
			}
			
			recordSubmission(arenaId, socket.id, submission)
			const updatedPlayer = getArenaPlayer(arenaId, socket.id)
			
			console.log(`[ARENA_SUBMIT] Emitting ARENA_SUBMISSION_RESULT to socket ${socket.id}`)
			socket.emit(SocketEvent.ARENA_SUBMISSION_RESULT, { submission, details: result.details })
			
			if (result.verdict === SUBMISSION_VERDICT.ACCEPTED) {
				updatePlayerStatus(arenaId, socket.id, PLAYER_STATUS.SOLVED)
			} else {
				updatePlayerStatus(arenaId, socket.id, PLAYER_STATUS.CODING)
			}
			
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_STATUS, {
				socketId: socket.id, status: updatedPlayer?.status, players: Array.from(arena.players.values())
			})
			
			const leaderboard = buildLeaderboard(arenaId)
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_LEADERBOARD_UPDATE, { leaderboard })
			console.log(`[ARENA_SUBMIT] Leaderboard updated and broadcast`)
		} catch (submitErr: any) {
			console.error("[ARENA_SUBMIT] Error:", submitErr)
			updatePlayerStatus(arenaId, socket.id, PLAYER_STATUS.CODING)
			socket.emit(SocketEvent.ARENA_ERROR, { message: "Submission failed: " + (submitErr?.message || "Internal judge error") })
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_STATUS, {
				socketId: socket.id, status: PLAYER_STATUS.CODING, players: Array.from(arena.players.values())
			})
		}
	})

	socket.on(SocketEvent.ARENA_PLAYER_RECONNECT, ({ arenaId, username }) => {
		const arena = getArenaById(arenaId)
		if (!arena) {
			socket.emit(SocketEvent.ARENA_ERROR, { message: "Arena not found" })
			return
		}
		let player = handlePlayerReconnect(arenaId, username, socket.id)
		if (!player) {
			for (const p of arena.players.values()) {
				if (p.username === username) {
					arena.players.delete(p.socketId)
					p.socketId = socket.id
					p.connected = true
					arena.players.set(socket.id, p)
					player = p
					break
				}
			}
		}
		if (player) {
			socket.join(`arena:${arenaId}`)
			socket.emit(SocketEvent.ARENA_JOIN, {
				arenaId,
				arena: { ...arena, players: Array.from(arena.players.values()) }
			})
			if (arena.status === ARENA_STATUS.LIVE && arena.startedAt && arena.endsAt && arena.problem) {
				socket.emit(SocketEvent.ARENA_START, {
					startedAt: arena.startedAt,
					endsAt: arena.endsAt,
					problem: arena.problem,
					players: Array.from(arena.players.values()),
					code: player.code,
					language: player.language,
				})
			}
			const leaderboard = buildLeaderboard(arenaId)
			socket.emit(SocketEvent.ARENA_LEADERBOARD_UPDATE, { leaderboard })
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_JOINED, {
				player,
				players: Array.from(arena.players.values())
			})
		} else {
			socket.emit(SocketEvent.ARENA_ERROR, { message: "Could not restore player session" })
		}
	})
})

const PORT = process.env.PORT || 3000

app.get("/api/arena/list", (_req, res) => {
	res.json(getArenaList())
})

app.get("/api/arena/:id", (req, res) => {
	const arena = getArenaById(req.params.id)
	if (arena) {
		const safeArena = { ...arena, players: Array.from(arena.players.values()) }
		res.json(safeArena)
	} else {
		res.status(404).json({ message: "Arena not found" })
	}
})

app.post("/api/arena/create", (req, res) => {
	const { config, username, socketId } = req.body
	if (!config || !username || !socketId) return res.status(400).json({ message: "Missing params" })
	const arena = createArena(config, username, socketId)
	res.json({ id: arena.id })
	io.emit(SocketEvent.ARENA_LIST_UPDATE, getArenaList())
})

app.get("/api/arena/:id/results", (req, res) => {
	const arena = getArenaById(req.params.id)
	if (arena) {
		res.json({
			arenaId: arena.id,
			arenaName: arena.config.name,
			leaderboard: arena.leaderboard,
			problem: arena.problem,
		})
	} else {
		res.status(404).json({ message: "Arena not found" })
	}
})

app.post("/api/arena/ai-monitor", async (req, res) => {
	const { code, language, arenaId, username, telemetry } = req.body || {}
	const arena = arenaId ? getArenaById(arenaId) : undefined

	if (!code) {
		return res.json({
			syntaxStatus: "clean",
			approach: "Drafting",
			timeComplexity: "O(1)",
			spaceComplexity: "O(1)",
			healthScore: 100,
			solutionProgress: 0,
			answerStatus: "INCOMPLETE",
			answerCheck: "Waiting for code.",
			originVerdict: "SELF_WRITTEN",
			aiProbability: 0,
			originReason: "Starter buffer",
			advice: "Begin writing your solution.",
			integrity: "Self-Written",
		})
	}

	const geminiApiKey = (req.headers["x-gemini-api-key"] as string) || process.env.GEMINI_API_KEY
	const result = await realtimeAiMonitorCode(code, language || "javascript", geminiApiKey, {
		problem: arena?.problem || null,
		telemetry,
	})

	// Update live player state & broadcast updated AI origin / progress / leaderboard
	if (arena && username) {
		for (const p of arena.players.values()) {
			if (p.username === username) {
				updatePlayerCode(
					arenaId,
					p.socketId,
					code,
					language || p.language,
					telemetry,
					{
						solutionProgress: result.solutionProgress,
						aiProbability: result.aiProbability,
						originVerdict: result.originVerdict,
						originReason: result.originReason,
					}
				)
				io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_PLAYER_STATUS, {
					socketId: p.socketId,
					status: p.status,
					players: Array.from(arena.players.values()),
				})
				const leaderboard = buildLeaderboard(arenaId)
				io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_LEADERBOARD_UPDATE, { leaderboard })
				break
			}
		}
	}

	res.json(result)
})

app.get("/", (req: Request, res: Response) => {
	// Send the index.html file
	res.sendFile(path.join(__dirname, "..", "public", "index.html"))
})

server.listen(PORT, () => {
	console.log(`Listening on port ${PORT}`)
	const allowed = getAllowedOrigins()
	if (process.env.NODE_ENV === "production" && allowed.length === 0) {
		console.warn("[Security Warning] FRONTEND_URL / ALLOWED_ORIGINS is not set in production. Cross-origin browser requests will be blocked.")
	} else {
		console.log(`[Security] Allowed CORS origins: ${allowed.join(", ") || "none"}`)
	}
	if (!process.env.GEMINI_API_KEY) {
		console.warn("[Warning] GEMINI_API_KEY is not set. AI features will require a server key.")
	}
})
