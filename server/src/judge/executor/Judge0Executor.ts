import { Executor, RunOptions, RunResult } from "./types"

const DEFAULT_JUDGE0_URL = process.env.JUDGE0_API_URL || "https://ce.judge0.com"

const LANGUAGE_MAP: Record<string, number> = {
	python: 71,
	python3: 71,
	py: 71,
	javascript: 63,
	js: 63,
	node: 63,
	typescript: 74,
	ts: 74,
	cpp: 54,
	"c++": 54,
	c: 50,
	java: 62,
}

export class Judge0Executor implements Executor {
	private baseUrl: string

	constructor(baseUrl: string = DEFAULT_JUDGE0_URL) {
		this.baseUrl = baseUrl.replace(/\/+$/, "")
	}

	public async run(opts: RunOptions): Promise<RunResult> {
		const langKey = (opts.language || "python3").toLowerCase().trim()
		const languageId = LANGUAGE_MAP[langKey] || 71
		const timeoutMs = opts.timeoutMs || 2000
		const cpuTimeLimitSec = Math.max(1, Math.ceil(timeoutMs / 1000))
		const memoryLimitKb = opts.memoryMb ? opts.memoryMb * 1024 : undefined

		const controller = new AbortController()
		const abortTimeout = setTimeout(() => controller.abort(), timeoutMs + 10000)

		const startTime = Date.now()

		try {
			const response = await fetch(`${this.baseUrl}/submissions?wait=true`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					source_code: opts.source,
					language_id: languageId,
					stdin: opts.stdin || "",
					cpu_time_limit: cpuTimeLimitSec,
					memory_limit: memoryLimitKb,
				}),
				signal: controller.signal,
			})

			clearTimeout(abortTimeout)

			if (!response.ok) {
				const errText = await response.text().catch(() => "")
				throw new Error(
					`Judge0 HTTP error ${response.status}: ${errText || response.statusText}`
				)
			}

			const data: any = await response.json()
			const elapsedMs = Date.now() - startTime

			const statusId = data.status?.id || 0
			const statusDesc = data.status?.description || ""
			const message = data.message || ""

			// Judge0 Status IDs:
			// 1: In Queue, 2: Processing, 3: Accepted, 4: Wrong Answer,
			// 5: Time Limit Exceeded, 6: Compilation Error, 7-12: Runtime Errors, 13: Internal Error, 14: Exec Format Error
			const isTLE =
				statusId === 5 ||
				message.toLowerCase().includes("time limit") ||
				statusDesc.toLowerCase().includes("time limit")

			let exitCode: number | null = 0
			if (isTLE) {
				exitCode = 124
			} else if (statusId === 6) {
				exitCode = 1
			} else if (statusId > 3) {
				exitCode = 1
			}

			let combinedStderr = (data.stderr || "").trim()
			if (data.compile_output) {
				combinedStderr = (
					data.compile_output +
					(combinedStderr ? "\n" + combinedStderr : "")
				).trim()
			}
			if (message && statusId !== 3 && !combinedStderr) {
				combinedStderr = message
			}

			const wallMs = data.time ? Math.round(parseFloat(data.time) * 1000) : elapsedMs
			const memoryKb = data.memory || 0

			return {
				stdout: data.stdout || "",
				stderr: combinedStderr,
				exitCode,
				wallMs,
				memoryKb,
				timedOut: isTLE,
			}
		} catch (error: any) {
			clearTimeout(abortTimeout)
			const isAbort = error.name === "AbortError"
			return {
				stdout: "",
				stderr: isAbort ? "Execution timed out (client abort)" : error.message,
				exitCode: isAbort ? 124 : 1,
				wallMs: Date.now() - startTime,
				memoryKb: 0,
				timedOut: isAbort,
			}
		}
	}
}
