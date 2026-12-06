import { runGenerator } from "../generatorRunner"
import { runReference } from "../referenceRunner"
import { spawnSync } from "child_process"
import path from "path"

const GENERATOR_SOURCE = `import sys, random
seed, tier = int(sys.argv[1]), sys.argv[2]
rng = random.Random(seed)
N = {'tiny': 8, 'small': 200, 'medium': 5000, 'large': 100000, 'adversarial': 100000}[tier]
n = rng.randint(1, N)
if tier == 'adversarial':
    mode = rng.choice(['all_neg', 'all_pos', 'alternating', 'max_mag'])
    if mode == 'all_neg':     a = [rng.randint(-10**9, -1) for _ in range(n)]
    elif mode == 'all_pos':   a = [rng.randint(1, 10**9) for _ in range(n)]
    elif mode == 'alternating': a = [(10**9 if i % 2 else -10**9) for i in range(n)]
    else:                     a = [rng.choice([-10**9, 10**9]) for _ in range(n)]
else:
    a = [rng.randint(-10**9, 10**9) for _ in range(n)]
print(n); print(' '.join(map(str, a)))
`

const REFERENCE_SOURCE = `import sys
d = sys.stdin.read().split()
if not d:
    sys.exit(0)
n = int(d[0]); a = list(map(int, d[1:1+n]))
best = cur = a[0]
for x in a[1:]:
    cur = max(x, cur + x); best = max(best, cur)
print(best)
`

async function runPhase1Tests() {
	console.log("=== PHASE 1 ACCEPTANCE TESTS ===")
	const seed = 42
	const tier = "small"

	console.log(`\n[Test 1] Running generator 10 times with seed=${seed}, tier='${tier}'...`)
	const outputs: string[] = []

	for (let i = 1; i <= 10; i++) {
		const out = await runGenerator({
			source: GENERATOR_SOURCE,
			seed,
			tier,
			timeoutMs: 3000,
		})
		outputs.push(out)
		process.stdout.write(`  Run ${i}: ${out.length} bytes\n`)
	}

	// Verify all 10 outputs are byte-identical
	const firstOutput = outputs[0]
	let allIdentical = true
	for (let i = 1; i < outputs.length; i++) {
		if (outputs[i] !== firstOutput) {
			console.error(`--> Discrepancy detected between Run 1 and Run ${i + 1}!`)
			allIdentical = false
		}
	}

	if (allIdentical) {
		console.log("--> PASS: All 10 consecutive generator runs are 100% byte-identical!")
	} else {
		console.error("--> FAIL: Generator outputs differed across runs with identical seed and tier.")
		process.exit(1)
	}

	// Test Reference Runner
	console.log("\n[Test 2] Running reference solution on generated input...")
	const refOutput = await runReference({
		source: REFERENCE_SOURCE,
		input: firstOutput,
		timeoutMs: 3000,
	})
	console.log("Reference Output:", refOutput.trim())
	if (refOutput.trim().length > 0 && !isNaN(Number(refOutput.trim()))) {
		console.log("--> PASS: Reference runner produced valid output:", refOutput.trim())
	} else {
		console.error("--> FAIL: Reference runner did not produce valid numeric output")
		process.exit(1)
	}

	// Test 3: Process restart determinism
	console.log("\n[Test 3] Testing cross-process restart determinism...")
	const childScript = `
const { runGenerator } = require('./src/judge/generatorRunner');
runGenerator({
	source: ${JSON.stringify(GENERATOR_SOURCE)},
	seed: ${seed},
	tier: '${tier}'
}).then(out => {
	process.stdout.write(out);
}).catch(err => {
	console.error(err);
	process.exit(1);
});
`
	const child = spawnSync("node", ["-r", "ts-node/register", "-e", childScript], {
		cwd: path.resolve(__dirname, "../../.."),
		encoding: "utf8",
	})

	if (child.error) {
		console.error("Child process error:", child.error)
		process.exit(1)
	}

	const childOutput = child.stdout
	if (childOutput === firstOutput) {
		console.log("--> PASS: Child process output is 100% byte-identical across process restart!")
	} else {
		console.error("--> FAIL: Output across process restart was not byte-identical.")
		console.error("Original length:", firstOutput.length, "Child length:", childOutput.length)
		process.exit(1)
	}

	console.log("\n==================================")
	console.log("ALL PHASE 1 ACCEPTANCE CRITERIA PASSED!")
	process.exit(0)
}

runPhase1Tests().catch((err) => {
	console.error("Fatal error in Phase 1 tests:", err)
	process.exit(1)
})
