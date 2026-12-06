import { judgeSubmission } from "../judgePipeline"
import { invalidateBundle, clearMemoryCache } from "../bundleCache"
import { exactCompare, trimmedCompare, floatEpsCompare, unorderedCompare } from "../comparators"

const GENERATOR_SOURCE = `import sys, random
seed, tier = int(sys.argv[1]), sys.argv[2]
rng = random.Random(seed)
n = rng.randint(3, 10)
a = [rng.randint(1, 100) for _ in range(n)]
print(n)
print(' '.join(map(str, a)))
`

const REFERENCE_SOURCE = `import sys
d = sys.stdin.read().split()
if not d:
    sys.exit(0)
n = int(d[0]); a = list(map(int, d[1:1+n]))
print(sum(a))
`

async function runPhase3Tests() {
	console.log("=== PHASE 3 ACCEPTANCE TESTS ===")
	const problemId = 555
	const version = 1
	const seeds = [10, 20, 30]
	const tiers: Record<number, string> = { 10: "tiny", 20: "small", 30: "medium" }

	await invalidateBundle(problemId, version)
	clearMemoryCache()

	const assetsResolver = () => ({
		generatorSource: GENERATOR_SOURCE,
		referenceSource: REFERENCE_SOURCE,
		seeds,
		tiers,
	})

	// Sub-test 0: Verify comparison modes directly
	console.log("\n[Test 0] Verifying comparison modes:")
	console.log("  - exactCompare:", exactCompare("hello \n", "hello\n"))
	console.log("  - trimmedCompare:", trimmedCompare("a   b   c\n", "a b c"))
	console.log("  - floatEpsCompare:", floatEpsCompare("3.1415926", "3.1415927", 1e-6))
	console.log("  - unorderedCompare:", unorderedCompare("apple\nbanana\ncherry", "cherry\napple\nbanana"))

	if (
		exactCompare("hello \n", "hello\n") &&
		trimmedCompare("a   b   c\n", "a b c") &&
		floatEpsCompare("3.1415926", "3.1415927", 1e-6) &&
		unorderedCompare("apple\nbanana\ncherry", "cherry\napple\nbanana")
	) {
		console.log("--> PASS: All 4 pure comparators validated!")
	} else {
		console.error("--> FAIL: Comparator verification failed")
		process.exit(1)
	}

	// Test 1: Correct solution -> AC
	console.log("\n[Test 1] Correct solution -> AC")
	const acCode = `import sys
d = sys.stdin.read().split()
if d:
    n = int(d[0]); a = list(map(int, d[1:1+n]))
    print(sum(a))
`
	const resAC = await judgeSubmission({
		problemId,
		version,
		language: "python3",
		source: acCode,
		timeLimitMs: 2000,
		assetsResolver,
	})
	console.log("Verdict AC test:", resAC.verdict, `(Passed ${resAC.testsPassed}/${resAC.totalTests})`)
	if (resAC.verdict === "AC" && resAC.testsPassed === 3) {
		console.log("--> PASS: Correct solution received AC")
	} else {
		console.error("--> FAIL: Expected AC, got:", resAC)
		process.exit(1)
	}

	// Test 2: Off-by-one solution -> WA with failed_seed = 10
	console.log("\n[Test 2] Off-by-one solution -> WA with failed_seed=10 (fail-fast tiny tier)")
	const waCode = `import sys
d = sys.stdin.read().split()
if d:
    n = int(d[0]); a = list(map(int, d[1:1+n]))
    print(sum(a) + 1)
`
	const resWA = await judgeSubmission({
		problemId,
		version,
		language: "python3",
		source: waCode,
		timeLimitMs: 2000,
		assetsResolver,
	})
	console.log("Verdict WA test:", resWA.verdict, "Failed seed:", resWA.failedSeed, "Tier:", resWA.failedTier)
	if (resWA.verdict === "WA" && resWA.failedSeed === 10) {
		console.log("--> PASS: Off-by-one received WA with failed_seed=10")
	} else {
		console.error("--> FAIL: Expected WA with failed_seed=10, got:", resWA)
		process.exit(1)
	}

	// Test 3: Infinite loop -> TLE
	console.log("\n[Test 3] Infinite loop -> TLE")
	const tleCode = `while True: pass`
	const resTLE = await judgeSubmission({
		problemId,
		version,
		language: "python3",
		source: tleCode,
		timeLimitMs: 2000,
		assetsResolver,
	})
	console.log("Verdict TLE test:", resTLE.verdict, "Runtime:", resTLE.runtimeMs)
	if (resTLE.verdict === "TLE") {
		console.log("--> PASS: Infinite loop received TLE")
	} else {
		console.error("--> FAIL: Expected TLE, got:", resTLE)
		process.exit(1)
	}

	// Test 4: Syntax error -> CE
	console.log("\n[Test 4] Syntax error -> CE")
	const ceCode = `def invalid_syntax(: pass`
	const resCE = await judgeSubmission({
		problemId,
		version,
		language: "python3",
		source: ceCode,
		timeLimitMs: 2000,
		assetsResolver,
	})
	console.log("Verdict CE test:", resCE.verdict, "Message:", resCE.message?.substring(0, 100))
	if (resCE.verdict === "CE") {
		console.log("--> PASS: Syntax error received CE")
	} else {
		console.error("--> FAIL: Expected CE, got:", resCE)
		process.exit(1)
	}

	// Test 5: Excessive memory allocation -> MLE
	console.log("\n[Test 5] Memory allocation exceeding limit (2 GB) -> MLE")
	const mleCode = `
# Allocate 2GB memory
try:
    big = bytearray(2 * 1024 * 1024 * 1024)
    print(len(big))
except Exception as e:
    import sys
    print("MemoryError", file=sys.stderr)
    sys.exit(1)
`
	const resMLE = await judgeSubmission({
		problemId,
		version,
		language: "python3",
		source: mleCode,
		memoryLimitMb: 128, // 128 MB limit
		timeLimitMs: 3000,
		assetsResolver,
	})
	console.log("Verdict MLE test:", resMLE.verdict, "Message:", resMLE.message?.substring(0, 100))
	if (resMLE.verdict === "MLE") {
		console.log("--> PASS: 2GB allocation received MLE")
	} else {
		console.error("--> FAIL: Expected MLE, got:", resMLE)
		process.exit(1)
	}

	// Cleanup
	await invalidateBundle(problemId, version)

	console.log("\n==================================")
	console.log("ALL PHASE 3 ACCEPTANCE CRITERIA PASSED!")
	process.exit(0)
}

runPhase3Tests().catch((err) => {
	console.error("Fatal error in Phase 3 tests:", err)
	process.exit(1)
})
