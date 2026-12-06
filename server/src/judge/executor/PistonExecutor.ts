import { Executor, RunOptions, RunResult } from "./types"

const DEFAULT_PISTON_URL = process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston"

const LANGUAGE_VERSIONS: Record<string, { language: string; version: string }> = {
	python: { language: "python", version: "3.10.0" },
	python3: { language: "python", version: "3.10.0" },
	py: { language: "python", version: "3.10.0" },
	javascript: { language: "javascript", version: "18.15.0" },
	js: { language: "javascript", version: "18.15.0" },
	node: { language: "javascript", version: "18.15.0" },
	typescript: { language: "typescript", version: "5.0.3" },
	ts: { language: "typescript", version: "5.0.3" },
	cpp: { language: "c++", version: "10.2.0" },
	"c++": { language: "c++", version: "10.2.0" },
	java: { language: "java", version: "15.0.2" },
}

export class PistonExecutor implements Executor {
	private baseUrl: string

	constructor(baseUrl: string = DEFAULT_PISTON_URL) {
		this.baseUrl = baseUrl.replace(/\/+$/, "")
	}

	public async run(opts: RunOptions): Promise<RunResult> {
		const langKey = (opts.language || "python3").toLowerCase().trim()
		const langConfig = LANGUAGE_VERSIONS[langKey] || { language: langKey, version: "*" }
		const timeoutMs = opts.timeoutMs || 2000

		const controller = new AbortController()
		const abortTimeout = setTimeout(() => controller.abort(), timeoutMs + 10000)

		const startTime = Date.now()

		try {
			const response = await fetch(`${this.baseUrl}/execute`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					language: langConfig.language,
					version: langConfig.version,
					files: [{ content: opts.source }],
					stdin: opts.stdin || "",
					run_timeout: timeoutMs,
					compile_timeout: 10000,
				}),
				signal: controller.signal,
			})

			clearTimeout(abortTimeout)

			if (!response.ok) {
				const errText = await response.text().catch(() => "")
				throw new Error(
					`Piston HTTP error ${response.status}: ${errText || response.statusText}`
				)
			}

			const data: any = await response.json()
			const elapsedMs = Date.now() - startTime

			const run = data.run || {}
			const compile = data.compile

			let combinedStderr = (run.stderr || "").trim()
			if (compile && compile.stderr) {
				combinedStderr = (
					compile.stderr +
					(combinedStderr ? "\n" + combinedStderr : "")
				).trim()
			}

			const isTLE =
				run.signal === "SIGKILL" ||
				run.signal === "SIGTERM" ||
				combinedStderr.toLowerCase().includes("timed out")

			return {
				stdout: run.stdout || "",
				stderr: combinedStderr,
				exitCode: isTLE ? 124 : (run.code ?? (compile?.code || 0)),
				wallMs: elapsedMs,
				memoryKb: 0,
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
