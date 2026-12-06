import { getDefaultExecutor } from "../executor"
import { checkStaticRejection } from "../executor/staticChecker"

async function runPhase0Tests() {
	console.log("=== PHASE 0 ACCEPTANCE TESTS ===")
	const executor = getDefaultExecutor()
	let allPassed = true

	// Test 1: Python printing hello -> stdout 'hello', exit 0
	console.log("\n[Test 1] Run python code: print('hello')")
	const res1 = await executor.run({
		language: "python3",
		source: 'print("hello")',
		timeoutMs: 3000,
	})
	console.log("Test 1 Result:", {
		stdout: res1.stdout.trim(),
		exitCode: res1.exitCode,
		timedOut: res1.timedOut,
		wallMs: res1.wallMs,
	})
	if (res1.stdout.trim() === "hello" && res1.exitCode === 0 && !res1.timedOut) {
		console.log("--> PASS: stdout is 'hello' and exit code is 0")
	} else {
		console.error("--> FAIL: Expected stdout 'hello' with exit code 0")
		allPassed = false
	}

	// Test 2: Infinite loop -> timedOut: true within the limit
	console.log("\n[Test 2] Run python code: while True: pass")
	const res2 = await executor.run({
		language: "python3",
		source: "while True: pass",
		timeoutMs: 2000,
	})
	console.log("Test 2 Result:", {
		exitCode: res2.exitCode,
		timedOut: res2.timedOut,
		wallMs: res2.wallMs,
		stderr: res2.stderr,
	})
	if (res2.timedOut) {
		console.log("--> PASS: timedOut is true within the limit")
	} else {
		console.error("--> FAIL: Expected timedOut to be true")
		allPassed = false
	}

	// Test 3a: Static reject: import socket
	console.log("\n[Test 3a] Static rejection: import socket")
	const staticCheck = checkStaticRejection("import socket\nsocket.socket()", "python3")
	console.log("Static Check Result:", staticCheck)
	if (!staticCheck.valid) {
		console.log("--> PASS: Static checker blocked 'import socket'")
	} else {
		console.error("--> FAIL: Static checker did not block 'import socket'")
		allPassed = false
	}

	// Test 3b: Sandbox block: network socket connection attempt
	console.log("\n[Test 3b] Sandbox network isolation check")
	const res3 = await executor.run({
		language: "python3",
		source: `import socket
s = socket.socket()
s.settimeout(2)
s.connect(("1.1.1.1", 80))
`,
		timeoutMs: 3000,
	})
	console.log("Test 3b Result:", {
		exitCode: res3.exitCode,
		stderr: res3.stderr.substring(0, 200),
	})
	if (res3.exitCode !== 0 || res3.stderr.includes("unreachable") || res3.stderr.includes("Error")) {
		console.log("--> PASS: Network access was blocked in the sandbox")
	} else {
		console.error("--> FAIL: Network access was not blocked")
		allPassed = false
	}

	console.log("\n==================================")
	if (allPassed) {
		console.log("ALL PHASE 0 ACCEPTANCE CRITERIA PASSED!")
		process.exit(0)
	} else {
		console.error("PHASE 0 ACCEPTANCE CRITERIA FAILED!")
		process.exit(1)
	}
}

runPhase0Tests().catch((err) => {
	console.error("Fatal error in Phase 0 tests:", err)
	process.exit(1)
})
