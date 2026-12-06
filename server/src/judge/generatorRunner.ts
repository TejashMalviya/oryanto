import { Executor, getDefaultExecutor } from "./executor"
import { checkStaticRejection } from "./executor/staticChecker"

export interface GeneratorRunOptions {
	source: string
	language?: string
	seed: number
	tier: string
	timeoutMs?: number
}

export async function runGenerator(
	opts: GeneratorRunOptions,
	customExecutor?: Executor
): Promise<string> {
	const executor = customExecutor || getDefaultExecutor()
	const language = opts.language || "python3"
	const timeoutMs = opts.timeoutMs || 3000

	// Static security check
	const staticCheck = checkStaticRejection(opts.source, language)
	if (!staticCheck.valid) {
		throw new Error(`Generator rejected: ${staticCheck.reason}`)
	}

	// Prepare source with argv injection to ensure universal CLI arg compatibility
	let preparedSource = opts.source
	const normalizedLang = language.toLowerCase()

	if (normalizedLang.includes("python") || normalizedLang === "py") {
		const argvPrefix = `import sys\nsys.argv = ['generator.py', '${opts.seed}', '${opts.tier}']\n`
		preparedSource = argvPrefix + opts.source
	} else if (normalizedLang.includes("javascript") || normalizedLang === "js") {
		const argvPrefix = `process.argv = ['node', 'generator.js', '${opts.seed}', '${opts.tier}'];\n`
		preparedSource = argvPrefix + opts.source
	}

	const result = await executor.run({
		language,
		source: preparedSource,
		timeoutMs,
	})

	if (result.timedOut) {
		throw new Error(`Generator timed out (> ${timeoutMs}ms) for seed ${opts.seed} and tier '${opts.tier}'`)
	}

	if (result.exitCode !== 0) {
		throw new Error(
			`Generator failed (exit code ${result.exitCode}) for seed ${opts.seed}, tier '${opts.tier}': ${result.stderr || result.stdout}`
		)
	}

	return result.stdout
}
