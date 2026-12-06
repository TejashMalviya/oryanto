import { Executor, getDefaultExecutor } from "./executor"
import { checkStaticRejection } from "./executor/staticChecker"

export interface ReferenceRunOptions {
	source: string
	language?: string
	input: string
	timeoutMs?: number
}

export async function runReference(
	opts: ReferenceRunOptions,
	customExecutor?: Executor
): Promise<string> {
	const executor = customExecutor || getDefaultExecutor()
	const language = opts.language || "python3"
	const timeoutMs = opts.timeoutMs || 3000

	// Static security check
	const staticCheck = checkStaticRejection(opts.source, language)
	if (!staticCheck.valid) {
		throw new Error(`Reference solution rejected: ${staticCheck.reason}`)
	}

	const result = await executor.run({
		language,
		source: opts.source,
		stdin: opts.input,
		timeoutMs,
	})

	if (result.timedOut) {
		throw new Error(`Reference solution timed out (> ${timeoutMs}ms)`)
	}

	if (result.exitCode !== 0) {
		throw new Error(
			`Reference solution failed (exit code ${result.exitCode}): ${result.stderr || result.stdout}`
		)
	}

	return result.stdout
}
