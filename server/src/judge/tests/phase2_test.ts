import { getBundle, clearMemoryCache, invalidateBundle } from "../bundleCache"

const GENERATOR_SOURCE = `import sys, random
seed, tier = int(sys.argv[1]), sys.argv[2]
rng = random.Random(seed)
n = rng.randint(5, 20)
a = [rng.randint(-100, 100) for _ in range(n)]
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

async function runPhase2Tests() {
	console.log("=== PHASE 2 ACCEPTANCE TESTS ===")
	const problemId = 999
	let currentVersion = 1
	const seeds = [101, 102, 103]
	const tiers: Record<number, string> = { 101: "tiny", 102: "small", 103: "medium" }

	const resolver = async () => {
		console.log("  -> [Resolver Called] Generating test bundle from generator & reference...")
		return {
			generatorSource: GENERATOR_SOURCE,
			referenceSource: REFERENCE_SOURCE,
			seeds,
			tiers,
		}
	}

	// Clean up any previous test cache
	await invalidateBundle(problemId, 1)
	await invalidateBundle(problemId, 2)
	clearMemoryCache()

	// Test 1: First call (Cache MISS) -> Generates bundle, takes a few seconds
	console.log("\n[Test 1] First getBundle call (Cache MISS)...")
	const t0 = Date.now()
	const bundle1 = await getBundle(problemId, currentVersion, resolver)
	const dur1 = Date.now() - t0
	console.log(`First call completed in ${dur1} ms. Generated ${bundle1.tests.length} tests.`)

	if (bundle1.tests.length === 3 && dur1 > 200) {
		console.log("--> PASS: First call successfully generated the bundle from source.")
	} else {
		console.error("--> FAIL: First call did not generate bundle properly.")
		process.exit(1)
	}

	// Test 2: Second call (Cache HIT) -> Must return in under 50 ms
	console.log("\n[Test 2] Second getBundle call (In-memory Cache HIT)...")
	const t1 = Date.now()
	const bundle2 = await getBundle(problemId, currentVersion, resolver)
	const dur2 = Date.now() - t1
	console.log(`Second call completed in ${dur2} ms.`)

	if (dur2 < 50 && bundle2.tests.length === 3) {
		console.log(`--> PASS: Second call returned in ${dur2} ms (< 50 ms requirement met)!`)
	} else {
		console.error(`--> FAIL: Second call took ${dur2} ms, which exceeds 50 ms.`)
		process.exit(1)
	}

	// Test 3: Disk Gzip Cache HIT (Clear memory cache to force disk load)
	console.log("\n[Test 3] Third getBundle call (Disk Gzip Cache HIT)...")
	clearMemoryCache()
	const t2 = Date.now()
	const bundle3 = await getBundle(problemId, currentVersion, resolver)
	const dur3 = Date.now() - t2
	console.log(`Disk cache read & decompress completed in ${dur3} ms.`)

	if (dur3 < 50 && bundle3.tests.length === 3) {
		console.log(`--> PASS: Disk gzip cache loaded in ${dur3} ms (< 50 ms)!`)
	} else {
		console.error(`--> FAIL: Disk cache load took ${dur3} ms.`)
		process.exit(1)
	}

	// Test 4: Bumping problems.version forces regeneration
	console.log("\n[Test 4] Bumping problem version to 2 (forces regeneration)...")
	currentVersion = 2
	let resolverCalledOnBump = false
	const bumpResolver = async () => {
		resolverCalledOnBump = true
		return resolver()
	}

	const t3 = Date.now()
	const bundleV2 = await getBundle(problemId, currentVersion, bumpResolver)
	const durBump = Date.now() - t3
	console.log(`Version 2 generation completed in ${durBump} ms.`)

	if (resolverCalledOnBump && bundleV2.version === 2) {
		console.log("--> PASS: Bumping version forced regeneration (cache MISS on new version)!")
	} else {
		console.error("--> FAIL: Version bump did not trigger regeneration.")
		process.exit(1)
	}

	// Clean up test cache
	await invalidateBundle(problemId, 1)
	await invalidateBundle(problemId, 2)

	console.log("\n==================================")
	console.log("ALL PHASE 2 ACCEPTANCE CRITERIA PASSED!")
	process.exit(0)
}

runPhase2Tests().catch((err) => {
	console.error("Fatal error in Phase 2 tests:", err)
	process.exit(1)
})
