import { Executor, getDefaultExecutor } from "./executor"

export type ComparisonMode = "exact" | "trimmed" | "float_eps" | "unordered" | "checker"

export interface ComparisonOptions {
	mode: ComparisonMode
	floatEps?: number
	checkerSource?: string
	input?: string
	executor?: Executor
}

export function exactCompare(userOut: string, expectedOut: string): boolean {
	const normalize = (s: string) =>
		s
			.replace(/\r\n/g, "\n")
			.split("\n")
			.map((l) => l.replace(/\s+$/, ""))
			.join("\n")
			.replace(/\n+$/, "")

	return normalize(userOut) === normalize(expectedOut)
}

export function trimmedCompare(userOut: string, expectedOut: string): boolean {
	const normalize = (s: string) => s.trim().replace(/\s+/g, " ")
	return normalize(userOut) === normalize(expectedOut)
}

export function floatEpsCompare(
	userOut: string,
	expectedOut: string,
	eps: number = 1e-6
): boolean {
	const tokensA = userOut.trim().split(/\s+/).filter(Boolean)
	const tokensB = expectedOut.trim().split(/\s+/).filter(Boolean)

	if (tokensA.length !== tokensB.length) {
		return false
	}

	for (let i = 0; i < tokensA.length; i++) {
		const numA = Number(tokensA[i])
		const numB = Number(tokensB[i])

		if (!isNaN(numA) && !isNaN(numB)) {
			const diff = Math.abs(numA - numB)
			const allowed = eps * Math.max(1, Math.abs(numB))
			if (diff > allowed) {
				return false
			}
		} else {
			if (tokensA[i] !== tokensB[i]) {
				return false
			}
		}
	}

	return true
}

export function unorderedCompare(userOut: string, expectedOut: string): boolean {
	const normalizeAndSort = (s: string) => {
		const lines = s
			.replace(/\r\n/g, "\n")
			.split("\n")
			.map((l) => l.trim())
			.filter(Boolean)

		if (lines.length > 1) {
			return lines.sort().join("\n")
		}
		// Single-line token-based unordered
		return s.trim().split(/\s+/).filter(Boolean).sort().join(" ")
	}

	return normalizeAndSort(userOut) === normalizeAndSort(expectedOut)
}

export async function checkerCompare(
	userOut: string,
	expectedOut: string,
	input: string,
	checkerSource: string,
	customExecutor?: Executor
): Promise<{ passed: boolean; reason?: string }> {
	const executor = customExecutor || getDefaultExecutor()

	// Wrapper to pass input, user_out, and ref_out to checker.py
	const script = `
import sys, os, tempfile

# Prepare the three files
with tempfile.NamedTemporaryFile('w', delete=False) as f_in:
    f_in.write(${JSON.stringify(input)})
    in_path = f_in.name

with tempfile.NamedTemporaryFile('w', delete=False) as f_usr:
    f_usr.write(${JSON.stringify(userOut)})
    usr_path = f_usr.name

with tempfile.NamedTemporaryFile('w', delete=False) as f_ref:
    f_ref.write(${JSON.stringify(expectedOut)})
    ref_path = f_ref.name

sys.argv = ['checker.py', in_path, usr_path, ref_path]

try:
${checkerSource
	.split("\n")
	.map((l) => "    " + l)
	.join("\n")}
finally:
    for p in [in_path, usr_path, ref_path]:
        try: os.unlink(p)
        except: pass
`

	const res = await executor.run({
		language: "python3",
		source: script,
		timeoutMs: 3000,
	})

	if (res.exitCode === 0) {
		return { passed: true }
	}

	return {
		passed: false,
		reason: res.stderr || res.stdout || "Checker rejected output",
	}
}

export async function compareOutput(
	userOut: string,
	expectedOut: string,
	opts: ComparisonOptions
): Promise<{ passed: boolean; reason?: string }> {
	switch (opts.mode) {
		case "exact":
			return { passed: exactCompare(userOut, expectedOut) }
		case "trimmed":
			return { passed: trimmedCompare(userOut, expectedOut) }
		case "float_eps":
			return { passed: floatEpsCompare(userOut, expectedOut, opts.floatEps) }
		case "unordered":
			return { passed: unorderedCompare(userOut, expectedOut) }
		case "checker":
			if (!opts.checkerSource || opts.input === undefined) {
				throw new Error("Checker comparison requires checkerSource and input")
			}
			return checkerCompare(
				userOut,
				expectedOut,
				opts.input,
				opts.checkerSource,
				opts.executor
			)
		default:
			return { passed: exactCompare(userOut, expectedOut) }
	}
}
