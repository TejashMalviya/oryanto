import { Executor, getDefaultExecutor } from "./executor"
import { checkStaticRejection } from "./executor/staticChecker"
import { getBundle, BundleGenerationAssets, TestCaseBundleItem } from "./bundleCache"
import { ComparisonMode, compareOutput } from "./comparators"

export type Verdict = "AC" | "WA" | "TLE" | "MLE" | "RE" | "CE" | "IE"

export interface JudgeSubmissionRequest {
	problemId: number
	version: number
	language: string
	source: string
	timeLimitMs?: number
	memoryLimitMb?: number
	comparison?: ComparisonMode
	floatEps?: number
	checkerSource?: string
	assetsResolver?: () => Promise<BundleGenerationAssets> | BundleGenerationAssets
}

export interface JudgeResult {
	verdict: Verdict
	failedSeed?: number
	failedTier?: string
	runtimeMs: number
	memoryKb: number
	testsPassed: number
	totalTests: number
	message?: string
}

const TIER_PRIORITY: Record<string, number> = {
	tiny: 1,
	small: 2,
	medium: 3,
	large: 4,
	adversarial: 5,
}

export async function judgeSubmission(
	req: JudgeSubmissionRequest,
	customExecutor?: Executor
): Promise<JudgeResult> {
	const executor = customExecutor || getDefaultExecutor()
	const timeLimitMs = req.timeLimitMs || 2000
	const memoryLimitMb = req.memoryLimitMb || 256
	const comparisonMode = req.comparison || "exact"

	// 1. Static check
	const staticCheck = checkStaticRejection(req.source, req.language)
	if (!staticCheck.valid) {
		return {
			verdict: "IE",
			runtimeMs: 0,
			memoryKb: 0,
			testsPassed: 0,
			totalTests: 0,
			message: staticCheck.reason,
		}
	}

	// 2. Resolve test bundle from cache
	const bundle = await getBundle(
		req.problemId,
		req.version,
		req.assetsResolver,
		executor
	)

	// 3. Sort tests in fail-fast tier order (tiny -> small -> medium -> large -> adversarial)
	const sortedTests = [...bundle.tests].sort((a, b) => {
		const prioA = TIER_PRIORITY[a.tier.toLowerCase()] || 99
		const prioB = TIER_PRIORITY[b.tier.toLowerCase()] || 99
		return prioA - prioB
	})

	let maxRuntime = 0
	let maxMemory = 0
	let testsPassed = 0

	// 4. Test execution loop
	for (const test of sortedTests) {
		const res = await executor.run({
			language: req.language,
			source: req.source,
			stdin: test.input,
			timeoutMs: timeLimitMs,
			memoryMb: memoryLimitMb,
		})

		maxRuntime = Math.max(maxRuntime, res.wallMs)
		maxMemory = Math.max(maxMemory, res.memoryKb)

		// Check TLE
		if (res.timedOut || res.wallMs > timeLimitMs) {
			return {
				verdict: "TLE",
				failedSeed: test.seed,
				failedTier: test.tier,
				runtimeMs: res.wallMs,
				memoryKb: res.memoryKb,
				testsPassed,
				totalTests: sortedTests.length,
				message: `Time limit exceeded (${res.wallMs}ms > ${timeLimitMs}ms)`,
			}
		}

		// Check Syntax Error / Compilation Error (CE)
		const isSyntaxError =
			res.stderr.includes("SyntaxError") ||
			res.stderr.includes("IndentationError") ||
			res.stderr.includes("compile_output") ||
			res.stderr.toLowerCase().includes("compilation error")

		if (isSyntaxError) {
			return {
				verdict: "CE",
				failedSeed: test.seed,
				failedTier: test.tier,
				runtimeMs: res.wallMs,
				memoryKb: res.memoryKb,
				testsPassed,
				totalTests: sortedTests.length,
				message: res.stderr,
			}
		}

		// Check Memory Limit Exceeded (MLE)
		const memoryCapKb = memoryLimitMb * 1024
		const isMLE =
			(res.memoryKb > 0 && res.memoryKb >= memoryCapKb) ||
			(res.stderr.includes("Killed") && res.memoryKb >= memoryCapKb * 0.8) ||
			res.stderr.includes("MemoryError") ||
			res.stderr.includes("std::bad_alloc") ||
			res.stderr.includes("JavaScript heap out of memory") ||
			res.exitCode === 137


		if (isMLE) {
			return {
				verdict: "MLE",
				failedSeed: test.seed,
				failedTier: test.tier,
				runtimeMs: res.wallMs,
				memoryKb: res.memoryKb,
				testsPassed,
				totalTests: sortedTests.length,
				message: `Memory limit exceeded (${res.memoryKb} KB > ${memoryLimitMb * 1024} KB)`,
			}
		}

		// Check Runtime Error (RE)
		if (res.exitCode !== 0) {
			return {
				verdict: "RE",
				failedSeed: test.seed,
				failedTier: test.tier,
				runtimeMs: res.wallMs,
				memoryKb: res.memoryKb,
				testsPassed,
				totalTests: sortedTests.length,
				message: res.stderr,
			}
		}

		// Check Output Comparison (WA / AC)
		const comparison = await compareOutput(res.stdout, test.expected, {
			mode: comparisonMode,
			floatEps: req.floatEps,
			checkerSource: req.checkerSource,
			input: test.input,
			executor,
		})

		if (!comparison.passed) {
			return {
				verdict: "WA",
				failedSeed: test.seed,
				failedTier: test.tier,
				runtimeMs: res.wallMs,
				memoryKb: res.memoryKb,
				testsPassed,
				totalTests: sortedTests.length,
				message: comparison.reason || `Output did not match expected for seed ${test.seed}`,
			}
		}

		testsPassed++
	}

	// 5. All passed -> AC
	return {
		verdict: "AC",
		runtimeMs: maxRuntime,
		memoryKb: maxMemory,
		testsPassed,
		totalTests: sortedTests.length,
	}
}
