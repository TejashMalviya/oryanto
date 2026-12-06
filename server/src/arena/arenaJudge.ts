import {
	ArenaProblem,
	TestCase,
	ArenaScoring,
	SUBMISSION_VERDICT,
} from "../types/arena"
import { spawn } from "child_process"
import { promises as fs } from "fs"
import path from "path"
import os from "os"
import { getSandboxedProcessEnv } from "../utils/security"

const MAX_ARENA_OUTPUT_BYTES = 256 * 1024

const runtimeFileExtensions: Record<string, string> = {
	javascript: "js",
	typescript: "ts",
	python: "py",
	java: "java",
	cpp: "cpp",
}

function buildRunResponse(
	stdout: string,
	stderr: string,
	code: number | null,
	executionTime: number,
) {
	return {
		stdout,
		stderr,
		code,
		executionTime,
	}
}

function findJavaMainClass(sourceCode: string): string {
	const publicClassMatch = sourceCode.match(/public\s+(?:final\s+)?class\s+([A-Za-z0-9_]+)/)
	if (publicClassMatch) {
		return publicClassMatch[1]
	}
	const classMatches = Array.from(sourceCode.matchAll(/class\s+([A-Za-z0-9_]+)/g))
	for (let i = 0; i < classMatches.length; i++) {
		const clsName = classMatches[i][1]
		const startIdx = classMatches[i].index!
		const nextIdx = i + 1 < classMatches.length ? classMatches[i + 1].index! : sourceCode.length
		const classBody = sourceCode.substring(startIdx, nextIdx)
		if (/public\s+static\s+void\s+main/.test(classBody)) {
			return clsName
		}
	}
	if (/class\s+Main\b/.test(sourceCode)) {
		return "Main"
	}
	return classMatches.length > 0 ? classMatches[0][1] : "Main"
}

export async function executeCode(
	language: string,
	sourceCode: string,
	stdin: string,
	timeoutMs: number = 10000
): Promise<{ stdout: string; stderr: string; code: number | null; executionTime: number }> {
	const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "arena-sync-"))
	const extension = runtimeFileExtensions[language] || "txt"
	const filePath = path.join(tempDir, `main.${extension}`)

	await fs.writeFile(filePath, sourceCode, "utf8")

	const runCommand = (command: string, args: string[] = [], overrideTimeout?: number) =>
		new Promise<{ stdout: string; stderr: string; code: number | null; executionTime: number }>((resolve) => {
			const startTime = Date.now()
			const child = spawn(command, args, {
				cwd: tempDir,
				shell: process.platform === "win32",
				env: getSandboxedProcessEnv(),
			})

			let stdout = ""
			let stderr = ""

			const actualTimeout = overrideTimeout ?? timeoutMs
			let timeoutId = setTimeout(() => {
				child.kill("SIGKILL")
				resolve(buildRunResponse(stdout, "Time Limit Exceeded", 137, Date.now() - startTime))
			}, actualTimeout)

			child.stdout.on("data", (chunk) => {
				if (stdout.length < MAX_ARENA_OUTPUT_BYTES) {
					stdout += chunk.toString().slice(0, MAX_ARENA_OUTPUT_BYTES - stdout.length)
				}
			})

			child.stderr.on("data", (chunk) => {
				if (stderr.length < MAX_ARENA_OUTPUT_BYTES) {
					stderr += chunk.toString().slice(0, MAX_ARENA_OUTPUT_BYTES - stderr.length)
				}
			})

			child.on("error", (error: any) => {
				clearTimeout(timeoutId)
				if (error?.code === "ENOENT") {
					resolve(buildRunResponse(stdout, `Runtime Error: '${command}' not found on this system.`, 1, Date.now() - startTime))
				} else {
					resolve(buildRunResponse(stdout, stderr || error.message, 1, Date.now() - startTime))
				}
			})

			child.on("close", (code) => {
				clearTimeout(timeoutId)
				resolve(buildRunResponse(stdout, stderr, code, Date.now() - startTime))
			})

			if (stdin) {
				child.stdin.write(stdin)
			}
			child.stdin.end()
		})

	try {
		if (language === "javascript" || language === "typescript") {
			return await runCommand("node", [filePath])
		} else if (language === "python") {
			return await runCommand("python", [filePath])
		} else if (language === "cpp") {
			const outPath = path.join(tempDir, process.platform === "win32" ? "main.exe" : "main.out")
			const compile = await runCommand("g++", [filePath, "-o", outPath, "-std=c++17"], 15000)
			if (compile.code !== 0) {
				return compile
			}
			return await runCommand(outPath, [])
		} else if (language === "java") {
			const className = findJavaMainClass(sourceCode)
			const javaFilePath = path.join(tempDir, `${className}.java`)
			await fs.writeFile(javaFilePath, sourceCode, "utf8")

			const compile = await runCommand("javac", [javaFilePath], 15000)
			if (compile.code !== 0) {
				return compile
			}
			return await runCommand("java", ["-cp", tempDir, className])
		}
		throw new Error(`Unsupported language: ${language}`)
	} catch (error: any) {
		return buildRunResponse(error?.stdout ?? "", error?.stderr ?? error?.message ?? "", 1, 0)
	} finally {
		try {
			await fs.rm(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 })
		} catch {
			// Silently ignore temporary Windows file locking errors so they never crash execution
		}
	}
}

// ---------------------------------------------------------------------------
// Code wrapping: auto-wrap LeetCode-style Solution classes into full programs
// that read from stdin and print to stdout so executeCode() can judge them.
// ---------------------------------------------------------------------------

/**
 * Detects whether user code already has a main/entry point.
 * If it does, we run the code as-is. If not, we wrap it with a
 * problem-specific harness that reads stdin and prints stdout.
 */
function codeHasEntryPoint(code: string, language: string): boolean {
	switch (language) {
		case "javascript":
		case "typescript":
			return /require\s*\(\s*['"](?:readline|fs)['"]\s*\)|from\s+['"]fs['"]|process\.stdin|readFileSync|readline\(\)/i.test(code) ||
				/^(?!.*(?:function|=>|class)).*console\.log/m.test(code) ||
				/process\.argv/i.test(code)
		case "python":
			return /\binput\s*\(/i.test(code) || /\bsys\.stdin/i.test(code) ||
				/^(?![\s#]).*print\s*\(/m.test(code) ||
				/if\s+__name__\s*==\s*['"]__main__['"]/i.test(code)
		case "java":
			return /public\s+static\s+void\s+main/i.test(code) ||
				/Scanner|BufferedReader|System\.in/i.test(code)
		case "cpp":
			return /int\s+main\s*\(/i.test(code) || /cin\s*>>/i.test(code)
		default:
			return true
	}
}

/**
 * Build a problem-specific harness. Each problem has known stdin format and
 * expected Solution class method signature. The harness reads stdin, calls
 * the user's Solution, and prints the result to stdout.
 */
function wrapCodeWithHarness(code: string, language: string, problemId: string): string {
	const harnesses = getHarnesses(problemId)
	const harness = harnesses[language]
	if (!harness) {
		return code
	}
	let processedCode = code
	if (language === "java") {
		processedCode = code
			.replace(/^\s*package\s+[^;]+;\s*/gm, "")
			.replace(/\bpublic\s+class\s+Solution\b/g, "class Solution")
	}
	return harness(processedCode)
}

type HarnessBuilder = (userCode: string) => string

function getHarnesses(problemId: string): Record<string, HarnessBuilder> {
	switch (problemId) {
		case "two-sum":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = Integer.parseInt(sc.nextLine().trim());
        String[] parts = sc.nextLine().trim().split("\\\\s+");
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = Integer.parseInt(parts[i]);
        int target = Integer.parseInt(sc.nextLine().trim());
        Solution sol = new Solution();
        int[] res = sol.twoSum(nums, target);
        System.out.println(res[0] + " " + res[1]);
    }
}`,
				javascript: (code) => `
${code}
const lines = require('fs').readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
const n = parseInt(lines[0]);
const nums = lines[1].split(' ').map(Number);
const target = parseInt(lines[2]);
let sol;
if (typeof Solution !== 'undefined') { sol = new Solution(); const r = sol.twoSum(nums, target); console.log(r[0] + ' ' + r[1]); }
else if (typeof twoSum === 'function') { const r = twoSum(nums, target); console.log(r[0] + ' ' + r[1]); }
else if (typeof solve === 'function') { const r = solve(nums, target); console.log(r[0] + ' ' + r[1]); }
`,
				python: (code) => `
import sys
${code}
lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
nums = list(map(int, lines[1].split()))
target = int(lines[2])
sol = Solution()
res = sol.twoSum(nums, target)
print(res[0], res[1])
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;
${code}
int main() {
    int n; cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target; cin >> target;
    Solution sol;
    vector<int> res = sol.twoSum(nums, target);
    cout << res[0] << " " << res[1] << endl;
    return 0;
}`,
			}

		case "valid-parentheses":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine().trim();
        Solution sol = new Solution();
        System.out.println(sol.isValid(s));
    }
}`,
				javascript: (code) => `
${code}
const s = require('fs').readFileSync(0, 'utf-8').trim();
let res;
if (typeof Solution !== 'undefined') { res = new Solution().isValid(s); }
else if (typeof isValid === 'function') { res = isValid(s); }
else if (typeof solve === 'function') { res = solve(s); }
console.log(String(res));
`,
				python: (code) => `
import sys
${code}
s = sys.stdin.read().strip()
sol = Solution()
print(str(sol.isValid(s)).lower())
`,
				cpp: (code) => `
#include <iostream>
#include <stack>
#include <string>
using namespace std;
${code}
int main() {
    string s;
    getline(cin, s);
    Solution sol;
    cout << (sol.isValid(s) ? "true" : "false") << endl;
    return 0;
}`,
			}

		case "reverse-string":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine();
        Solution sol = new Solution();
        char[] arr = s.toCharArray();
        sol.reverseString(arr);
        System.out.println(new String(arr));
    }
}`,
				javascript: (code) => `
${code}
const s = require('fs').readFileSync(0, 'utf-8').trim();
let res;
if (typeof Solution !== 'undefined') { const sol = new Solution(); const arr = s.split(''); sol.reverseString(arr); res = arr.join(''); }
else if (typeof reverseString === 'function') { const arr = s.split(''); reverseString(arr); res = arr.join(''); }
else if (typeof solve === 'function') { res = solve(s); }
else { res = s.split('').reverse().join(''); }
console.log(res);
`,
				python: (code) => `
import sys
${code}
s = sys.stdin.read().strip()
sol = Solution()
arr = list(s)
sol.reverseString(arr)
print(''.join(arr))
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;
${code}
int main() {
    string s;
    getline(cin, s);
    Solution sol;
    vector<char> arr(s.begin(), s.end());
    sol.reverseString(arr);
    cout << string(arr.begin(), arr.end()) << endl;
    return 0;
}`,
			}

		case "fizz-buzz":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = Integer.parseInt(sc.nextLine().trim());
        Solution sol = new Solution();
        List<String> res = sol.fizzBuzz(n);
        System.out.println(String.join(" ", res));
    }
}`,
				javascript: (code) => `
${code}
const n = parseInt(require('fs').readFileSync(0, 'utf-8').trim());
let res;
if (typeof Solution !== 'undefined') { res = new Solution().fizzBuzz(n); }
else if (typeof fizzBuzz === 'function') { res = fizzBuzz(n); }
else if (typeof solve === 'function') { res = solve(n); }
console.log(res.join(' '));
`,
				python: (code) => `
import sys
${code}
n = int(sys.stdin.read().strip())
sol = Solution()
res = sol.fizzBuzz(n)
print(' '.join(res))
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
#include <string>
using namespace std;
${code}
int main() {
    int n; cin >> n;
    Solution sol;
    vector<string> res = sol.fizzBuzz(n);
    for (int i = 0; i < (int)res.size(); i++) {
        if (i > 0) cout << " ";
        cout << res[i];
    }
    cout << endl;
    return 0;
}`,
			}

		case "maximum-subarray":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = Integer.parseInt(sc.nextLine().trim());
        String[] parts = sc.nextLine().trim().split("\\\\s+");
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = Integer.parseInt(parts[i]);
        Solution sol = new Solution();
        System.out.println(sol.maxSubArray(nums));
    }
}`,
				javascript: (code) => `
${code}
const lines = require('fs').readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
const n = parseInt(lines[0]);
const nums = lines[1].split(' ').map(Number);
let res;
if (typeof Solution !== 'undefined') { res = new Solution().maxSubArray(nums); }
else if (typeof maxSubArray === 'function') { res = maxSubArray(nums); }
else if (typeof solve === 'function') { res = solve(nums); }
console.log(res);
`,
				python: (code) => `
import sys
${code}
lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
nums = list(map(int, lines[1].split()))
sol = Solution()
print(sol.maxSubArray(nums))
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
#include <climits>
using namespace std;
${code}
int main() {
    int n; cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    Solution sol;
    cout << sol.maxSubArray(nums) << endl;
    return 0;
}`,
			}

		case "binary-search":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = Integer.parseInt(sc.nextLine().trim());
        String[] parts = sc.nextLine().trim().split("\\\\s+");
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = Integer.parseInt(parts[i]);
        int target = Integer.parseInt(sc.nextLine().trim());
        Solution sol = new Solution();
        System.out.println(sol.search(nums, target));
    }
}`,
				javascript: (code) => `
${code}
const lines = require('fs').readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
const n = parseInt(lines[0]);
const nums = lines[1].split(' ').map(Number);
const target = parseInt(lines[2]);
let res;
if (typeof Solution !== 'undefined') { res = new Solution().search(nums, target); }
else if (typeof search === 'function') { res = search(nums, target); }
else if (typeof solve === 'function') { res = solve(nums, target); }
console.log(res);
`,
				python: (code) => `
import sys
${code}
lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
nums = list(map(int, lines[1].split()))
target = int(lines[2])
sol = Solution()
print(sol.search(nums, target))
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
using namespace std;
${code}
int main() {
    int n; cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target; cin >> target;
    Solution sol;
    cout << sol.search(nums, target) << endl;
    return 0;
}`,
			}

		case "merge-intervals":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = Integer.parseInt(sc.nextLine().trim());
        int[][] intervals = new int[n][2];
        for (int i = 0; i < n; i++) {
            String[] p = sc.nextLine().trim().split("\\\\s+");
            intervals[i][0] = Integer.parseInt(p[0]);
            intervals[i][1] = Integer.parseInt(p[1]);
        }
        Solution sol = new Solution();
        int[][] res = sol.merge(intervals);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < res.length; i++) {
            if (i > 0) sb.append("\\n");
            sb.append(res[i][0]).append(" ").append(res[i][1]);
        }
        System.out.println(sb.toString());
    }
}`,
				javascript: (code) => `
${code}
const lines = require('fs').readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
const n = parseInt(lines[0]);
const intervals = [];
for (let i = 1; i <= n; i++) { const [a, b] = lines[i].split(' ').map(Number); intervals.push([a, b]); }
let res;
if (typeof Solution !== 'undefined') { res = new Solution().merge(intervals); }
else if (typeof merge === 'function') { res = merge(intervals); }
else if (typeof solve === 'function') { res = solve(intervals); }
console.log(res.map(r => r[0] + ' ' + r[1]).join('\\n'));
`,
				python: (code) => `
import sys
${code}
lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
intervals = []
for i in range(1, n + 1):
    a, b = map(int, lines[i].split())
    intervals.append([a, b])
sol = Solution()
res = sol.merge(intervals)
for r in res:
    print(r[0], r[1])
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;
${code}
int main() {
    int n; cin >> n;
    vector<vector<int>> intervals(n, vector<int>(2));
    for (int i = 0; i < n; i++) cin >> intervals[i][0] >> intervals[i][1];
    Solution sol;
    vector<vector<int>> res = sol.merge(intervals);
    for (int i = 0; i < (int)res.size(); i++) {
        cout << res[i][0] << " " << res[i][1];
        if (i < (int)res.size() - 1) cout << "\\n";
    }
    cout << endl;
    return 0;
}`,
			}

		case "longest-substring":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine().trim() : "";
        Solution sol = new Solution();
        System.out.println(sol.lengthOfLongestSubstring(s));
    }
}`,
				javascript: (code) => `
${code}
const s = require('fs').readFileSync(0, 'utf-8').trim();
let res;
if (typeof Solution !== 'undefined') { res = new Solution().lengthOfLongestSubstring(s); }
else if (typeof lengthOfLongestSubstring === 'function') { res = lengthOfLongestSubstring(s); }
else if (typeof solve === 'function') { res = solve(s); }
console.log(res);
`,
				python: (code) => `
import sys
${code}
s = sys.stdin.read().strip()
sol = Solution()
print(sol.lengthOfLongestSubstring(s))
`,
				cpp: (code) => `
#include <iostream>
#include <string>
#include <unordered_map>
#include <unordered_set>
using namespace std;
${code}
int main() {
    string s;
    getline(cin, s);
    Solution sol;
    cout << sol.lengthOfLongestSubstring(s) << endl;
    return 0;
}`,
			}

		case "container-with-most-water":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = Integer.parseInt(sc.nextLine().trim());
        String[] parts = sc.nextLine().trim().split("\\\\s+");
        int[] height = new int[n];
        for (int i = 0; i < n; i++) height[i] = Integer.parseInt(parts[i]);
        Solution sol = new Solution();
        System.out.println(sol.maxArea(height));
    }
}`,
				javascript: (code) => `
${code}
const lines = require('fs').readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
const n = parseInt(lines[0]);
const height = lines[1].split(' ').map(Number);
let res;
if (typeof Solution !== 'undefined') { res = new Solution().maxArea(height); }
else if (typeof maxArea === 'function') { res = maxArea(height); }
else if (typeof solve === 'function') { res = solve(height); }
console.log(res);
`,
				python: (code) => `
import sys
${code}
lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
height = list(map(int, lines[1].split()))
sol = Solution()
print(sol.maxArea(height))
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
using namespace std;
${code}
int main() {
    int n; cin >> n;
    vector<int> height(n);
    for (int i = 0; i < n; i++) cin >> height[i];
    Solution sol;
    cout << sol.maxArea(height) << endl;
    return 0;
}`,
			}

		case "trapping-rain-water":
			return {
				java: (code) => `
import java.util.*;
${code}
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = Integer.parseInt(sc.nextLine().trim());
        String[] parts = sc.nextLine().trim().split("\\\\s+");
        int[] height = new int[n];
        for (int i = 0; i < n; i++) height[i] = Integer.parseInt(parts[i]);
        Solution sol = new Solution();
        System.out.println(sol.trap(height));
    }
}`,
				javascript: (code) => `
${code}
const lines = require('fs').readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
const n = parseInt(lines[0]);
const height = lines[1].split(' ').map(Number);
let res;
if (typeof Solution !== 'undefined') { res = new Solution().trap(height); }
else if (typeof trap === 'function') { res = trap(height); }
else if (typeof solve === 'function') { res = solve(height); }
console.log(res);
`,
				python: (code) => `
import sys
${code}
lines = sys.stdin.read().strip().splitlines()
n = int(lines[0])
height = list(map(int, lines[1].split()))
sol = Solution()
print(sol.trap(height))
`,
				cpp: (code) => `
#include <iostream>
#include <vector>
using namespace std;
${code}
int main() {
    int n; cin >> n;
    vector<int> height(n);
    for (int i = 0; i < n; i++) cin >> height[i];
    Solution sol;
    cout << sol.trap(height) << endl;
    return 0;
}`,
			}

		default:
			return {} // no harness — code must have its own main
	}
}

/**
 * Prepare code for execution: if the code doesn't have an entry point,
 * wrap it with a problem-specific harness.
 */
function prepareCodeForExecution(code: string, language: string, problemId: string): string {
	if (codeHasEntryPoint(code, language)) {
		return code
	}
	return wrapCodeWithHarness(code, language, problemId)
}

// ---------------------------------------------------------------------------
// Test case execution — real compilation & execution
// ---------------------------------------------------------------------------

export interface TestCaseResult {
	id: string
	passed: boolean
	input?: string
	actualOutput: string
	expectedOutput: string
	executionTime: number
	error?: string
}

/**
 * Normalize output for comparison: trim whitespace, normalize line endings,
 * remove trailing empty lines.
 */
function normalizeOutput(output: string): string {
	return output
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n")
		.trim()
		.split("\n")
		.map(line => line.trimEnd())
		.join("\n")
}

/**
 * Run the user's code against each test case by compiling ONCE and then
 * executing the compiled binary/script against each test case sequentially.
 * This provides massive performance improvement (sub-2s responses) and
 * prevents client submission timeouts.
 */
export async function runTestCases(
	code: string,
	language: string,
	testCases: TestCase[],
	problem?: ArenaProblem,
	_geminiApiKey?: string // kept for backward compat, no longer used
): Promise<TestCaseResult[]> {
	if (!code || code.trim().length < 5) {
		return testCases.map(tc => ({
			id: tc.id,
			passed: false,
			actualOutput: "",
			expectedOutput: tc.expectedOutput,
			executionTime: 0,
			error: "No code provided.",
		}))
	}

	const problemId = problem?.id || ""
	const preparedCode = prepareCodeForExecution(code, language, problemId)
	const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "arena-run-"))

	const runProcess = (command: string, args: string[], stdin: string, timeoutMs: number) =>
		new Promise<{ stdout: string; stderr: string; code: number | null; executionTime: number }>((resolve) => {
			const startTime = Date.now()
			const child = spawn(command, args, {
				cwd: tempDir,
				shell: process.platform === "win32",
				env: getSandboxedProcessEnv(),
			})

			let stdout = ""
			let stderr = ""

			const timeoutId = setTimeout(() => {
				child.kill("SIGKILL")
				resolve(buildRunResponse(stdout, "Time Limit Exceeded", 137, Date.now() - startTime))
			}, timeoutMs)

			child.stdout.on("data", (chunk) => {
				if (stdout.length < MAX_ARENA_OUTPUT_BYTES) {
					stdout += chunk.toString().slice(0, MAX_ARENA_OUTPUT_BYTES - stdout.length)
				}
			})
			child.stderr.on("data", (chunk) => {
				if (stderr.length < MAX_ARENA_OUTPUT_BYTES) {
					stderr += chunk.toString().slice(0, MAX_ARENA_OUTPUT_BYTES - stderr.length)
				}
			})

			child.on("error", (error: any) => {
				clearTimeout(timeoutId)
				if (error?.code === "ENOENT") {
					resolve(buildRunResponse(stdout, `Runtime Error: '${command}' not found on this system.`, 1, Date.now() - startTime))
				} else {
					resolve(buildRunResponse(stdout, stderr || error.message, 1, Date.now() - startTime))
				}
			})

			child.on("close", (code) => {
				clearTimeout(timeoutId)
				resolve(buildRunResponse(stdout, stderr, code, Date.now() - startTime))
			})

			if (stdin) {
				child.stdin.write(stdin)
			}
			child.stdin.end()
		})

	try {
		let execCommand = ""
		let execArgs: string[] = []

		if (language === "java") {
			const className = findJavaMainClass(preparedCode)
			const javaFilePath = path.join(tempDir, `${className}.java`)
			await fs.writeFile(javaFilePath, preparedCode, "utf8")

			// COMPILE ONCE
			const compile = await runProcess("javac", [javaFilePath], "", 15000)
			if (compile.code !== 0) {
				const errMsg = compile.stderr.trim() || "Compilation failed"
				return testCases.map(tc => ({
					id: tc.id,
					passed: false,
					actualOutput: "",
					expectedOutput: tc.expectedOutput,
					executionTime: compile.executionTime,
					error: `Compilation Error: ${errMsg.slice(0, 500)}`,
				}))
			}

			execCommand = "java"
			execArgs = ["-cp", tempDir, className]
		} else if (language === "cpp") {
			const cppFilePath = path.join(tempDir, "main.cpp")
			await fs.writeFile(cppFilePath, preparedCode, "utf8")
			const outPath = path.join(tempDir, process.platform === "win32" ? "main.exe" : "main.out")

			// COMPILE ONCE
			const compile = await runProcess("g++", [cppFilePath, "-o", outPath, "-std=c++17"], "", 15000)
			if (compile.code !== 0) {
				const errMsg = compile.stderr.trim() || "Compilation failed"
				return testCases.map(tc => ({
					id: tc.id,
					passed: false,
					actualOutput: "",
					expectedOutput: tc.expectedOutput,
					executionTime: compile.executionTime,
					error: `Compilation Error: ${errMsg.slice(0, 500)}`,
				}))
			}

			execCommand = outPath
			execArgs = []
		} else if (language === "python") {
			const pyFilePath = path.join(tempDir, "main.py")
			await fs.writeFile(pyFilePath, preparedCode, "utf8")
			execCommand = "python"
			execArgs = [pyFilePath]
		} else if (language === "javascript") {
			const jsFilePath = path.join(tempDir, "main.js")
			await fs.writeFile(jsFilePath, preparedCode, "utf8")
			execCommand = "node"
			execArgs = [jsFilePath]
		} else if (language === "typescript") {
			const tsFilePath = path.join(tempDir, "main.ts")
			await fs.writeFile(tsFilePath, preparedCode, "utf8")
			execCommand = "node"
			execArgs = [tsFilePath]
		} else {
			return testCases.map(tc => ({
				id: tc.id,
				passed: false,
				actualOutput: "",
				expectedOutput: tc.expectedOutput,
				executionTime: 0,
				error: `Unsupported language: ${language}`,
			}))
		}

		// RUN ALL TEST CASES IN THE SAME COMPILED SANDBOX
		const results: TestCaseResult[] = []

		for (const tc of testCases) {
			const timeoutMs = tc.timeLimit || 5000
			const result = await runProcess(execCommand, execArgs, tc.input, timeoutMs)

			const actualNorm = normalizeOutput(result.stdout)
			const expectedNorm = normalizeOutput(tc.expectedOutput)

			if (result.stderr && result.stderr.includes("Time Limit Exceeded")) {
				results.push({
					id: tc.id,
					passed: false,
					input: tc.input,
					actualOutput: result.stdout.trim(),
					expectedOutput: tc.expectedOutput,
					executionTime: result.executionTime,
					error: "Time Limit Exceeded",
				})
			} else if (result.code !== 0 && result.code !== null) {
				const errorMsg = result.stderr.trim() || "Runtime Error"
				results.push({
					id: tc.id,
					passed: false,
					input: tc.input,
					actualOutput: result.stdout.trim(),
					expectedOutput: tc.expectedOutput,
					executionTime: result.executionTime,
					error: `Runtime Error: ${errorMsg.slice(0, 500)}`,
				})
			} else {
				const passed = actualNorm === expectedNorm
				results.push({
					id: tc.id,
					passed,
					input: tc.input,
					actualOutput: result.stdout.trim(),
					expectedOutput: tc.expectedOutput,
					executionTime: result.executionTime,
					error: passed ? undefined : `Wrong Answer: expected "${expectedNorm}" but got "${actualNorm}"`,
				})
			}
		}

		return results
	} finally {
		try {
			await fs.rm(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 })
		} catch {
			// Silently ignore Windows file locking errors
		}
	}
}

// ---------------------------------------------------------------------------
// Submission judging — runs all test cases and calculates scores
// ---------------------------------------------------------------------------

export async function judgeSubmission(
	code: string,
	language: string,
	problem: ArenaProblem,
	arenaStartTime: number,
	arenaDurationMinutes: number,
	_geminiApiKey?: string // kept for backward compat
): Promise<{
	verdict: SUBMISSION_VERDICT
	testCasesPassed: number
	totalTestCases: number
	executionTime: number
	scoring: ArenaScoring | null
	details: TestCaseResult[]
}> {
	const allTestCases = [...problem.visibleTestCases, ...problem.hiddenTestCases]

	// Actually run the code against all test cases
	const details = await runTestCases(code, language, allTestCases, problem)

	const passedCount = details.filter(d => d.passed).length
	const totalCount = allTestCases.length

	// Determine verdict
	let verdict: SUBMISSION_VERDICT

	// Check for compilation errors (if first test case has compilation error, all will)
	const firstError = details.find(d => d.error)
	if (firstError?.error?.startsWith("Compilation Error")) {
		verdict = SUBMISSION_VERDICT.COMPILATION_ERROR
	} else if (firstError?.error === "Time Limit Exceeded") {
		verdict = SUBMISSION_VERDICT.TIME_LIMIT_EXCEEDED
	} else if (firstError?.error?.startsWith("Runtime Error")) {
		verdict = SUBMISSION_VERDICT.RUNTIME_ERROR
	} else if (passedCount === totalCount) {
		verdict = SUBMISSION_VERDICT.ACCEPTED
	} else {
		verdict = SUBMISSION_VERDICT.WRONG_ANSWER
	}

	// Analyze code quality, AI vs self-written origin, and answer correctness using live AI monitor
	const monitor = await realtimeAiMonitorCode(code, language, _geminiApiKey, {
		problem,
		verdictHint: `${verdict} (${passedCount}/${totalCount} tests passed)`,
	})

	// Calculate average execution time
	const avgExecTime = details.length > 0
		? Math.round(details.reduce((sum, d) => sum + d.executionTime, 0) / details.length)
		: 0

	// Calculate scoring
	const timeTakenSeconds = (Date.now() - arenaStartTime) / 1000
	const totalDurationSeconds = arenaDurationMinutes * 60
	const timeLimit = problem.visibleTestCases[0]?.timeLimit || 2000

	// 1. Code Quality Score (0-35): based on structure, cleanliness, syntax status
	const baseQuality = Math.round(((monitor.healthScore || 85) / 100) * 35)
	const codeQuality = verdict === SUBMISSION_VERDICT.COMPILATION_ERROR ? 5 : Math.max(10, Math.min(35, baseQuality))

	// 2. Efficiency Score (0-35): based on algorithmic approach and time complexity
	let efficiency = 25
	const detectedTime = monitor.timeComplexity || "O(N)"
	if (detectedTime === problem.expectedTimeComplexity || detectedTime === "O(1)" || detectedTime === "O(log N)") {
		efficiency = 35
	} else if (detectedTime === "O(N)" && problem.expectedTimeComplexity.includes("log")) {
		efficiency = 28
	} else if (detectedTime.includes("N²") || detectedTime.includes("N^2")) {
		efficiency = 18
	} else {
		efficiency = 30
	}
	if (verdict === SUBMISSION_VERDICT.COMPILATION_ERROR) efficiency = 5

	// 3. Execution / Correctness Score (0-20): based on test cases passed
	const correctness = totalCount > 0 ? Math.round((passedCount / totalCount) * 20) : 15

	// 4. Speed Bonus (0-10): based on how quickly submitted
	const speed = Math.max(0, Math.min(10, Math.round(((totalDurationSeconds - timeTakenSeconds) / totalDurationSeconds) * 10)))

	const totalScore = Math.min(100, Math.max(10, correctness + efficiency + codeQuality + speed))

	const feedbackParts = [monitor.answerCheck, monitor.advice].filter(Boolean)
	const scoring: ArenaScoring = {
		correctness,
		efficiency,
		codeQuality,
		runtime: Math.max(0, Math.min(10, Math.round(10 - (avgExecTime / timeLimit) * 10))),
		speed,
		total: totalScore,
		timeComplexity: monitor.timeComplexity || problem.expectedTimeComplexity || "O(N)",
		spaceComplexity: monitor.spaceComplexity || problem.expectedSpaceComplexity || "O(1)",
		approach: monitor.approach || "Standard Implementation",
		feedback: feedbackParts.join(" — ") || "Evaluated.",
	}

	return {
		verdict,
		testCasesPassed: passedCount,
		totalTestCases: totalCount,
		executionTime: avgExecTime,
		scoring,
		details,
	}
}

/**
 * Executes full user code against user-provided custom input.
 */
export async function runCustomInput(
	code: string,
	language: string,
	customInput: string,
	timeoutMs: number = 10000
): Promise<{ stdout: string; stderr: string; executionTime: number; code: number | null }> {
	return await executeCode(language, code, customInput, timeoutMs)
}

// ---------------------------------------------------------------------------
// Real-time AI code monitoring, answer verification, and origin detection
// ---------------------------------------------------------------------------

export interface AiMonitorContext {
	problem?: ArenaProblem | null
	telemetry?: {
		pasteCount?: number
		largePasteDetected?: boolean
		pastedChars?: number
		tabSwitchCount?: number
		timeAwaySeconds?: number
		wpm?: number
		backspaceRatio?: number
	}
	verdictHint?: string
}

export interface AiMonitorResult {
	syntaxStatus: "clean" | "warning" | "error"
	approach: string
	timeComplexity: string
	spaceComplexity: string
	healthScore: number
	solutionProgress: number
	answerStatus: "CORRECT_LOGIC" | "PARTIAL_LOGIC" | "WRONG_LOGIC" | "INCOMPLETE"
	answerCheck: string
	originVerdict: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED"
	aiProbability: number
	originReason: string
	advice: string
	integrity: string
}

export async function realtimeAiMonitorCode(
	code: string,
	language: string,
	geminiApiKey?: string,
	context?: AiMonitorContext
): Promise<AiMonitorResult> {
	const telemetry = context?.telemetry
	const problem = context?.problem

	if (!code || code.trim().length < 10) {
		return {
			syntaxStatus: "clean",
			approach: "Drafting",
			timeComplexity: "O(1)",
			spaceComplexity: "O(1)",
			healthScore: 100,
			solutionProgress: 0,
			answerStatus: "INCOMPLETE",
			answerCheck: "Waiting for implementation.",
			originVerdict: "SELF_WRITTEN",
			aiProbability: 0,
			originReason: "Starter buffer",
			advice: "Begin writing your solution inside main.",
			integrity: "Self-Written",
		}
	}

	const openBraces = (code.match(/\{/g) || []).length
	const closeBraces = (code.match(/\}/g) || []).length
	const openParens = (code.match(/\(/g) || []).length
	const closeParens = (code.match(/\)/g) || []).length
	const hasSyntaxWarning = openBraces !== closeBraces || openParens !== closeParens

	const strippedComments = code
		.replace(/\/\/.*$/gm, "")
		.replace(/#.*$/gm, "")
		.replace(/\/\*[\s\S]*?\*\//g, "")
	const hasLogicStatements = /for\s*\(|for\s+\w+|while\s*\(|while\s+|if\s*\(|return\s+\S|System\.out\.print|console\.log|print\s*\(/i.test(strippedComments)

	let approach = "Sequential Logic"
	let timeComplexity = "O(N)"
	let spaceComplexity = "O(1)"

	if (/new\s+Map|new\s+HashMap|new\s+HashSet|new\s+Set|\{\}|seen\s*=|map\s*\(/i.test(code)) {
		approach = "Hash Table Lookup"
		timeComplexity = "O(N)"
		spaceComplexity = "O(N)"
	} else if (/for[\s\S]{0,120}for|while[\s\S]{0,120}while/i.test(code)) {
		approach = "Nested Iteration"
		timeComplexity = "O(N²)"
	} else if (/\.sort\(|Arrays\.sort/i.test(code)) {
		approach = "Sorting & Scan"
		timeComplexity = "O(N log N)"
	} else if (/left\s*<=\s*right|mid\s*=|binary/i.test(code)) {
		approach = "Binary Search"
		timeComplexity = "O(log N)"
	} else if (/left\+\+|right--|while.*left\s*<\s*right/i.test(code)) {
		approach = "Two Pointers"
		timeComplexity = "O(N)"
	}

	// Deterministic Stylometry & Telemetry baseline for AI-Written vs Self-Written
	let baseAiProb = 8
	const originSignals: string[] = []

	if (telemetry?.largePasteDetected) {
		baseAiProb += 45
		originSignals.push("large clipboard paste detected")
	} else if ((telemetry?.pasteCount || 0) > 0) {
		baseAiProb += Math.min(35, (telemetry?.pasteCount || 0) * 18)
		originSignals.push(`${telemetry?.pasteCount} paste event(s)`)
	}

	if ((telemetry?.tabSwitchCount || 0) >= 2) {
		baseAiProb += Math.min(25, (telemetry?.tabSwitchCount || 0) * 8)
		originSignals.push(`${telemetry?.tabSwitchCount} tab switch(es)`)
	}

	if ((telemetry?.wpm || 0) > 130 && (telemetry?.backspaceRatio ?? 1) < 0.03 && code.length > 220) {
		baseAiProb += 25
		originSignals.push("fast transcription without corrections")
	}

	if (/\/\/\s*(?:Time|Space)\s*Complexity:|#\s*(?:Time|Space)\s*Complexity:|Initialize variables|Base case:|Helper function/i.test(code)) {
		baseAiProb += 28
		originSignals.push("unprompted complexity/tutorial comments")
	}
	if (/\bcurr_max\b|\bmax_so_far\b|\btotal_water\b|\bcomplement\b/i.test(code) && (telemetry?.pasteCount || 0) > 0) {
		baseAiProb += 15
	}

	baseAiProb = Math.min(99, Math.max(0, baseAiProb))
	const fallbackOriginVerdict: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED" =
		baseAiProb >= 60 ? "AI_GENERATED" : baseAiProb >= 30 ? "MIXED_ASSISTED" : "SELF_WRITTEN"

	const fallbackProgress = !hasLogicStatements
		? 10
		: hasSyntaxWarning
			? 55
			: 78

	const fallbackResult: AiMonitorResult = {
		syntaxStatus: hasSyntaxWarning ? "warning" : "clean",
		approach: hasLogicStatements ? approach : "Starter Stub",
		timeComplexity,
		spaceComplexity,
		healthScore: hasSyntaxWarning ? 72 : 94,
		solutionProgress: fallbackProgress,
		answerStatus: !hasLogicStatements ? "INCOMPLETE" : "PARTIAL_LOGIC",
		answerCheck: !hasLogicStatements
			? "Only starter I/O detected; solution logic is incomplete."
			: hasSyntaxWarning
				? "Syntax mismatch in brackets/parentheses."
				: `Implements ${approach}; run tests or submit to verify output.`,
		originVerdict: fallbackOriginVerdict,
		aiProbability: baseAiProb,
		originReason: originSignals.length > 0
			? `Flagged: ${originSignals.join(", ")}`
			: "Natural editing flow with manual keystrokes.",
		advice: hasSyntaxWarning
			? "Close unmatched brackets or parentheses."
			: `Detected ${approach} (${timeComplexity}).`,
		integrity: fallbackOriginVerdict === "AI_GENERATED"
			? `AI Suspected (${baseAiProb}%)`
			: fallbackOriginVerdict === "MIXED_ASSISTED"
				? `Assisted (${baseAiProb}% AI)`
				: `Self-Written (${100 - baseAiProb}% Trust)`,
	}

	if (!geminiApiKey) return fallbackResult

	const modelsToTry = Array.from(new Set([
		process.env.GEMINI_MODEL || "gemini-3-flash-preview",
		"gemini-3-flash-preview",
		"gemini-2.5-flash",
		"gemini-3.5-flash",
	]))

	const problemContext = problem
		? `Problem: ${problem.title} (${problem.difficulty}, expected ${problem.expectedTimeComplexity} / ${problem.expectedSpaceComplexity})
Description: ${problem.description.slice(0, 500)}
Sample I/O: ${problem.examples.slice(0, 2).map(e => `In: ${JSON.stringify(e.input)} -> Out: ${JSON.stringify(e.output)}`).join(" | ")}`
		: "Problem: General Competitive Coding Task"

	const telemetryContext = telemetry
		? `Telemetry: pastes=${telemetry.pasteCount ?? 0}, largePaste=${Boolean(telemetry.largePasteDetected)}, pastedChars=${telemetry.pastedChars ?? 0}, tabSwitches=${telemetry.tabSwitchCount ?? 0}, wpm=${telemetry.wpm ?? 0}, backspaceRatio=${((telemetry.backspaceRatio ?? 0) * 100).toFixed(1)}%`
		: "Telemetry: unavailable"

	const prompt = `You are a live competitive coding judge and AI plagiarism detector.
${problemContext}
${telemetryContext}
${context?.verdictHint ? `Execution Result: ${context.verdictHint}` : ""}

Analyze this ${language} code for:
1. Whether the logic actually solves the problem & produces correct stdout output ("answerStatus": "CORRECT_LOGIC" | "PARTIAL_LOGIC" | "WRONG_LOGIC" | "INCOMPLETE", "answerCheck": concise 1-sentence evaluation mentioning exact bug if wrong).
2. Whether this code appears AI-generated/pasted vs self-written ("originVerdict": "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED", "aiProbability": 0-100, "originReason": concise 1 sentence citing stylometry or telemetry).

Reply ONLY with valid JSON (no markdown fences):
{
  "syntaxStatus": "clean" | "warning" | "error",
  "approach": "<2-4 words>",
  "timeComplexity": "<e.g. O(N)>",
  "spaceComplexity": "<e.g. O(1)>",
  "healthScore": <0-100>,
  "solutionProgress": <0-100>,
  "answerStatus": "CORRECT_LOGIC" | "PARTIAL_LOGIC" | "WRONG_LOGIC" | "INCOMPLETE",
  "answerCheck": "<concise answer correctness check, max 18 words>",
  "originVerdict": "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED",
  "aiProbability": <0-100>,
  "originReason": "<concise reason, max 16 words>",
  "advice": "<constructive next tip, max 15 words>"
}

Code (${language}):
${code.slice(0, 2000)}`

	for (const model of modelsToTry) {
		try {
			const controller = new AbortController()
			const timeoutId = setTimeout(() => controller.abort(), 9000)
			const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`
			const res = await fetch(endpoint, {
				method: "POST",
				signal: controller.signal,
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					contents: [{ role: "user", parts: [{ text: prompt }] }],
					generationConfig: { temperature: 0.1, maxOutputTokens: 350 },
				}),
			})
			clearTimeout(timeoutId)

			if (res.ok) {
				const data = (await res.json()) as any
				const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "{}"
				const match = text.match(/\{[\s\S]*\}/)
				if (match) {
					const parsed = JSON.parse(match[0])
					const modelAiProb = typeof parsed.aiProbability === "number" ? parsed.aiProbability : baseAiProb
					const combinedAiProb = Math.min(99, Math.max(modelAiProb, telemetry?.largePasteDetected ? 65 : baseAiProb))
					const finalOriginVerdict: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED" =
						combinedAiProb >= 60 ? "AI_GENERATED" : combinedAiProb >= 30 ? "MIXED_ASSISTED" : (parsed.originVerdict || "SELF_WRITTEN")

					return {
						syntaxStatus: parsed.syntaxStatus || fallbackResult.syntaxStatus,
						approach: parsed.approach || fallbackResult.approach,
						timeComplexity: parsed.timeComplexity || fallbackResult.timeComplexity,
						spaceComplexity: parsed.spaceComplexity || fallbackResult.spaceComplexity,
						healthScore: typeof parsed.healthScore === "number" ? parsed.healthScore : fallbackResult.healthScore,
						solutionProgress: typeof parsed.solutionProgress === "number" ? parsed.solutionProgress : fallbackResult.solutionProgress,
						answerStatus: parsed.answerStatus || fallbackResult.answerStatus,
						answerCheck: parsed.answerCheck || fallbackResult.answerCheck,
						originVerdict: finalOriginVerdict,
						aiProbability: combinedAiProb,
						originReason: parsed.originReason || fallbackResult.originReason,
						advice: parsed.advice || fallbackResult.advice,
						integrity: finalOriginVerdict === "AI_GENERATED"
							? `AI Suspected (${combinedAiProb}%)`
							: finalOriginVerdict === "MIXED_ASSISTED"
								? `Assisted (${combinedAiProb}% AI)`
								: `Self-Written (${100 - combinedAiProb}% Trust)`,
					}
				}
			}
		} catch (e) {
			// Try next Gemini model
		}
	}

	return fallbackResult
}
