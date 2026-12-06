import {
	ArenaProblem,
	TestCase,
	ProblemExample,
	ARENA_DIFFICULTY,
} from "../types/arena"

const twoSumTestCases: TestCase[] = [
	{
		id: "ts-1",
		input: "4\n2 7 11 15\n9",
		expectedOutput: "0 1",
		isHidden: false,
		timeLimit: 2000,
	},
	{
		id: "ts-2",
		input: "3\n3 2 4\n6",
		expectedOutput: "1 2",
		isHidden: false,
		timeLimit: 2000,
	},
	{
		id: "ts-3",
		input: "2\n3 3\n6",
		expectedOutput: "0 1",
		isHidden: true,
		timeLimit: 2000,
	},
	{
		id: "ts-4",
		input: "5\n-1 -2 -3 -4 -5\n-8",
		expectedOutput: "2 4",
		isHidden: true,
		timeLimit: 2000,
	},
	{
		id: "ts-5",
		input: "4\n0 4 3 0\n0",
		expectedOutput: "0 3",
		isHidden: true,
		timeLimit: 2000,
	},
]

const validParenthesesTestCases: TestCase[] = [
	{ id: "vp-1", input: "()", expectedOutput: "true", isHidden: false, timeLimit: 2000 },
	{ id: "vp-2", input: "()[]{}", expectedOutput: "true", isHidden: false, timeLimit: 2000 },
	{ id: "vp-3", input: "(]", expectedOutput: "false", isHidden: true, timeLimit: 2000 },
	{ id: "vp-4", input: "([)]", expectedOutput: "false", isHidden: true, timeLimit: 2000 },
	{ id: "vp-5", input: "{[]}", expectedOutput: "true", isHidden: true, timeLimit: 2000 },
	{ id: "vp-6", input: "(", expectedOutput: "false", isHidden: true, timeLimit: 2000 },
	{ id: "vp-7", input: "}", expectedOutput: "false", isHidden: true, timeLimit: 2000 },
]

const reverseStringTestCases: TestCase[] = [
	{ id: "rs-1", input: "hello", expectedOutput: "olleh", isHidden: false, timeLimit: 2000 },
	{ id: "rs-2", input: "Hannah", expectedOutput: "hannaH", isHidden: false, timeLimit: 2000 },
	{ id: "rs-3", input: "a", expectedOutput: "a", isHidden: true, timeLimit: 2000 },
	{ id: "rs-4", input: "ab", expectedOutput: "ba", isHidden: true, timeLimit: 2000 },
	{ id: "rs-5", input: "  ", expectedOutput: "  ", isHidden: true, timeLimit: 2000 },
]

const fizzBuzzTestCases: TestCase[] = [
	{ id: "fb-1", input: "3", expectedOutput: "1 2 Fizz", isHidden: false, timeLimit: 2000 },
	{ id: "fb-2", input: "5", expectedOutput: "1 2 Fizz 4 Buzz", isHidden: false, timeLimit: 2000 },
	{ id: "fb-3", input: "15", expectedOutput: "1 2 Fizz 4 Buzz Fizz 7 8 Fizz Buzz 11 Fizz 13 14 FizzBuzz", isHidden: true, timeLimit: 2000 },
]

const maximumSubarrayTestCases: TestCase[] = [
	{ id: "ms-1", input: "9\n-2 1 -3 4 -1 2 1 -5 4", expectedOutput: "6", isHidden: false, timeLimit: 2000 },
	{ id: "ms-2", input: "1\n1", expectedOutput: "1", isHidden: false, timeLimit: 2000 },
	{ id: "ms-3", input: "5\n5 4 -1 7 8", expectedOutput: "23", isHidden: true, timeLimit: 2000 },
	{ id: "ms-4", input: "3\n-1 -2 -3", expectedOutput: "-1", isHidden: true, timeLimit: 2000 },
]

const binarySearchTestCases: TestCase[] = [
	{ id: "bs-1", input: "6\n-1 0 3 5 9 12\n9", expectedOutput: "4", isHidden: false, timeLimit: 2000 },
	{ id: "bs-2", input: "6\n-1 0 3 5 9 12\n2", expectedOutput: "-1", isHidden: false, timeLimit: 2000 },
	{ id: "bs-3", input: "1\n5\n5", expectedOutput: "0", isHidden: true, timeLimit: 2000 },
	{ id: "bs-4", input: "2\n2 5\n0", expectedOutput: "-1", isHidden: true, timeLimit: 2000 },
]

const mergeIntervalsTestCases: TestCase[] = [
	{ id: "mi-1", input: "4\n1 3\n2 6\n8 10\n15 18", expectedOutput: "1 6\n8 10\n15 18", isHidden: false, timeLimit: 2000 },
	{ id: "mi-2", input: "2\n1 4\n4 5", expectedOutput: "1 5", isHidden: false, timeLimit: 2000 },
	{ id: "mi-3", input: "1\n1 1", expectedOutput: "1 1", isHidden: true, timeLimit: 2000 },
]

const longestSubstringTestCases: TestCase[] = [
	{ id: "ls-1", input: "abcabcbb", expectedOutput: "3", isHidden: false, timeLimit: 2000 },
	{ id: "ls-2", input: "bbbbb", expectedOutput: "1", isHidden: false, timeLimit: 2000 },
	{ id: "ls-3", input: "pwwkew", expectedOutput: "3", isHidden: true, timeLimit: 2000 },
	{ id: "ls-4", input: "", expectedOutput: "0", isHidden: true, timeLimit: 2000 },
]

const containerWithMostWaterTestCases: TestCase[] = [
	{ id: "cw-1", input: "9\n1 8 6 2 5 4 8 3 7", expectedOutput: "49", isHidden: false, timeLimit: 2000 },
	{ id: "cw-2", input: "2\n1 1", expectedOutput: "1", isHidden: false, timeLimit: 2000 },
	{ id: "cw-3", input: "3\n4 3 2", expectedOutput: "4", isHidden: true, timeLimit: 2000 },
]

const trappingRainWaterTestCases: TestCase[] = [
	{ id: "tr-1", input: "12\n0 1 0 2 1 0 1 3 2 1 2 1", expectedOutput: "6", isHidden: false, timeLimit: 2000 },
	{ id: "tr-2", input: "6\n4 2 0 3 2 5", expectedOutput: "9", isHidden: false, timeLimit: 2000 },
	{ id: "tr-3", input: "1\n1", expectedOutput: "0", isHidden: true, timeLimit: 2000 },
	{ id: "tr-4", input: "5\n5 4 3 2 1", expectedOutput: "0", isHidden: true, timeLimit: 2000 },
]

// Generic fallback starter templates
const starterCodes = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Read input from standard input:
        
        // Write your solution here
        
        // Print output to standard output:
    }
}`,
	python: `import sys

def main():
    # Read input from standard input:
    # input_data = sys.stdin.read()
    
    # Write your solution here
    
    # Print output to standard output:
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim();
    // Read input from standard input:
    
    // Write your solution here
    
    // Print output to standard output:
}

main();`,
	cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    // Read input from standard input:
    
    // Write your solution here
    
    // Print output to standard output:
    return 0;
}`,
}

// Problem-specific I/O starter templates (clean boilerplate without pre-filled solutions)
const twoSumStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();

        // Write your solution here and print "i j"
        
    }
}`,
	python: `import sys

def main():
    lines = sys.stdin.read().strip().splitlines()
    if len(lines) < 3:
        return
    n = int(lines[0])
    nums = list(map(int, lines[1].split()))
    target = int(lines[2])

    # Write your solution here and print two indices
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 3) return;
    const n = parseInt(lines[0]);
    const nums = lines[1].split(' ').map(Number);
    const target = parseInt(lines[2]);

    // Write your solution here and console.log("i j")
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 3) return;
    const n: number = parseInt(lines[0]);
    const nums: number[] = lines[1].split(' ').map(Number);
    const target: number = parseInt(lines[2]);

    // Write your solution here and console.log("i j")
    
}

main();`,
	cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target;
    cin >> target;

    // Write your solution here
    return 0;
}`,
}

const validParenthesesStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine().trim() : "";

        // Write your solution here and print true/false
        
    }
}`,
	python: `import sys

def main():
    s = sys.stdin.read().strip()

    # Write your solution here and print "true" or "false"
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const s = fs.readFileSync(0, 'utf-8').trim();

    // Write your solution here and console.log("true" / "false")
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const s: string = fs.readFileSync(0, 'utf-8').trim();

    // Write your solution here and console.log("true" / "false")
    
}

main();`,
	cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    if (!getline(cin, s)) return 0;

    // Write your solution here
    return 0;
}`,
}

const reverseStringStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine() : "";

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    s = sys.stdin.read().rstrip('\\n')

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const s = fs.readFileSync(0, 'utf-8').replace(/\\r?\\n$/, '');

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const s: string = fs.readFileSync(0, 'utf-8').replace(/\\r?\\n$/, '');

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);

    // Write your solution here
    return 0;
}`,
}

const fizzBuzzStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    line = sys.stdin.read().strip()
    if not line: return
    n = int(line)

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const raw = fs.readFileSync(0, 'utf-8').trim();
    if (!raw) return;
    const n = parseInt(raw);

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const raw = fs.readFileSync(0, 'utf-8').trim();
    if (!raw) return;
    const n: number = parseInt(raw);

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;

    // Write your solution here
    return 0;
}`,
}

const maximumSubarrayStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    lines = sys.stdin.read().strip().splitlines()
    if len(lines) < 2: return
    n = int(lines[0])
    nums = list(map(int, lines[1].split()))

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 2) return;
    const n = parseInt(lines[0]);
    const nums = lines[1].split(' ').map(Number);

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 2) return;
    const n: number = parseInt(lines[0]);
    const nums: number[] = lines[1].split(' ').map(Number);

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];

    // Write your solution here
    return 0;
}`,
}

const binarySearchStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    lines = sys.stdin.read().strip().splitlines()
    if len(lines) < 3: return
    n = int(lines[0])
    nums = list(map(int, lines[1].split()))
    target = int(lines[2])

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 3) return;
    const n = parseInt(lines[0]);
    const nums = lines[1].split(' ').map(Number);
    const target = parseInt(lines[2]);

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 3) return;
    const n: number = parseInt(lines[0]);
    const nums: number[] = lines[1].split(' ').map(Number);
    const target: number = parseInt(lines[2]);

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target;
    cin >> target;

    // Write your solution here
    return 0;
}`,
}

const mergeIntervalsStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[][] intervals = new int[n][2];
        for (int i = 0; i < n; i++) {
            intervals[i][0] = sc.nextInt();
            intervals[i][1] = sc.nextInt();
        }

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    lines = sys.stdin.read().strip().splitlines()
    if not lines: return
    n = int(lines[0])
    intervals = [list(map(int, lines[i].split())) for i in range(1, n + 1)]

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (!lines.length) return;
    const n = parseInt(lines[0]);
    const intervals = [];
    for (let i = 1; i <= n; i++) {
        intervals.push(lines[i].split(' ').map(Number));
    }

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (!lines.length) return;
    const n: number = parseInt(lines[0]);
    const intervals: number[][] = [];
    for (let i = 1; i <= n; i++) {
        intervals.push(lines[i].split(' ').map(Number));
    }

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<vector<int>> intervals(n, vector<int>(2));
    for (int i = 0; i < n; i++) cin >> intervals[i][0] >> intervals[i][1];

    // Write your solution here
    return 0;
}`,
}

const longestSubstringStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine().trim() : "";

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    s = sys.stdin.read().strip()

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const s = fs.readFileSync(0, 'utf-8').trim();

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const s: string = fs.readFileSync(0, 'utf-8').trim();

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);

    // Write your solution here
    return 0;
}`,
}

const containerWithMostWaterStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] height = new int[n];
        for (int i = 0; i < n; i++) height[i] = sc.nextInt();

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    lines = sys.stdin.read().strip().splitlines()
    if len(lines) < 2: return
    n = int(lines[0])
    height = list(map(int, lines[1].split()))

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 2) return;
    const n = parseInt(lines[0]);
    const height = lines[1].split(' ').map(Number);

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 2) return;
    const n: number = parseInt(lines[0]);
    const height: number[] = lines[1].split(' ').map(Number);

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> height(n);
    for (int i = 0; i < n; i++) cin >> height[i];

    // Write your solution here
    return 0;
}`,
}

const trappingRainWaterStarters: Record<string, string> = {
	java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] height = new int[n];
        for (int i = 0; i < n; i++) height[i] = sc.nextInt();

        // Write your solution here
        
    }
}`,
	python: `import sys

def main():
    lines = sys.stdin.read().strip().splitlines()
    if len(lines) < 2: return
    n = int(lines[0])
    height = list(map(int, lines[1].split()))

    # Write your solution here
    pass

if __name__ == "__main__":
    main()`,
	javascript: `const fs = require('fs');

function main() {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 2) return;
    const n = parseInt(lines[0]);
    const height = lines[1].split(' ').map(Number);

    // Write your solution here
    
}

main();`,
	typescript: `import * as fs from 'fs';

function main(): void {
    const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);
    if (lines.length < 2) return;
    const n: number = parseInt(lines[0]);
    const height: number[] = lines[1].split(' ').map(Number);

    // Write your solution here
    
}

main();`,
	cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> height(n);
    for (int i = 0; i < n; i++) cin >> height[i];

    // Write your solution here
    return 0;
}`,
};

export const problemBank: ArenaProblem[] = [
	{
		id: "two-sum",
		title: "Two Sum",
		description: `### Problem Description

Given an array of integers \`nums\` and an integer \`target\`, return the **0-indexed positions** of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one valid solution**, and you may **not** use the same element twice. You can return the answer in any order.

#### Algorithmic Insight
A brute force search comparing all pairs takes $O(N^2)$ time. A more optimal approach uses a **Hash Map** to store each number's value and its index, checking in $O(1)$ average time if the complement (\`target - nums[i]\`) already exists in the map as you iterate through the array.`,
		inputFormat: `The input consists of three lines:
1. Line 1: An integer \`N\` representing the number of elements in the array.
2. Line 2: \`N\` space-separated integers representing the array \`nums\`.
3. Line 3: An integer \`target\`.`,
		outputFormat: `Print two space-separated integers representing the 0-based indices of the two numbers that sum to \`target\`.`,
		constraints: [
			"2 <= N <= 10^4",
			"-10^9 <= nums[i] <= 10^9",
			"-10^9 <= target <= 10^9",
			"Only one valid answer exists."
		],
		examples: [
			{
				input: "4\n2 7 11 15\n9",
				output: "0 1",
				explanation: "Because nums[0] + nums[1] == 2 + 7 == 9, we return 0 and 1."
			},
			{
				input: "3\n3 2 4\n6",
				output: "1 2",
				explanation: "Because nums[1] + nums[2] == 2 + 4 == 6, we return 1 and 2."
			}
		],
		visibleTestCases: twoSumTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: twoSumTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.EASY,
		topics: ["Array", "Hash Table"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(N)",
		starterCode: twoSumStarters,
	},
	{
		id: "valid-parentheses",
		title: "Valid Parentheses",
		description: `### Problem Description

Given a string \`s\` containing just the bracket characters \`'('\`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is **valid**.

An input string is considered valid if and only if:
1. Open brackets must be closed by the **same type** of brackets.
2. Open brackets must be closed in the **correct sequential order**.
3. Every close bracket has a corresponding open bracket of the same type.

#### Algorithmic Insight
This is a quintessential **Stack** problem. As you scan the string from left to right:
- Push any opening bracket (\`(\`, \`{\`, \`[\`) onto the stack.
- When encountering a closing bracket (\`)\`, \`}\`, \`]\`), pop from the stack and verify that the popped bracket matches. If the stack is empty or the brackets mismatch, the string is invalid.
- At the end of the scan, the stack must be completely empty.`,
		inputFormat: `A single line containing the string \`s\`.`,
		outputFormat: `Print \`true\` if the brackets in \`s\` form a valid sequence, or \`false\` otherwise.`,
		constraints: [
			"1 <= s.length <= 10^4",
			"s consists of parentheses only: '()[]{}'."
		],
		examples: [
			{ 
				input: "()", 
				output: "true",
				explanation: "The single open parenthesis is properly matched and closed immediately."
			},
			{ 
				input: "()[]{}", 
				output: "true",
				explanation: "All three types of brackets are closed in their correct sequential order."
			},
			{ 
				input: "(]", 
				output: "false",
				explanation: "The open round bracket '(' cannot be closed by a square bracket ']'."
			}
		],
		visibleTestCases: validParenthesesTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: validParenthesesTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.EASY,
		topics: ["String", "Stack"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(N)",
		starterCode: validParenthesesStarters,
	},
	{
		id: "reverse-string",
		title: "Reverse String",
		description: `### Problem Description

Write an efficient algorithm that takes an input string \`s\` and outputs the **reversed string**.

The sequence of characters should be inverted such that the first character becomes the last, the second becomes the second-to-last, and so forth.

#### Algorithmic Insight
Using a **Two-Pointer** technique, you can maintain a left pointer at index 0 and a right pointer at index \`s.length - 1\`, swapping characters until the pointers meet in the middle. This achieves $O(N)$ time with $O(1)$ extra memory.`,
		inputFormat: `A single line containing the string \`s\`.`,
		outputFormat: `Print the reversed string.`,
		constraints: [
			"1 <= s.length <= 10^5",
			"s consists of printable ASCII characters including spaces and mixed-case letters."
		],
		examples: [
			{ 
				input: "hello", 
				output: "olleh",
				explanation: "Characters are reversed: 'h' -> last, 'o' -> first."
			},
			{ 
				input: "Hannah", 
				output: "hannaH",
				explanation: "Preserves exact casing during the inversion: uppercase 'H' is now at the end."
			}
		],
		visibleTestCases: reverseStringTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: reverseStringTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.EASY,
		topics: ["String", "Two Pointers"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(1)",
		starterCode: reverseStringStarters,
	},
	{
		id: "fizz-buzz",
		title: "FizzBuzz",
		description: `### Problem Description

Given an integer \`n\`, generate a sequence of strings representing numbers from \`1\` to \`n\` (1-indexed) according to the classic mathematical rules:

- Output \`"FizzBuzz"\` if the current index is divisible by **both 3 and 5**.
- Output \`"Fizz"\` if the current index is divisible by **3**.
- Output \`"Buzz"\` if the current index is divisible by **5**.
- Output the number itself as a string if none of the above conditions apply.

#### Algorithmic Insight
Order of evaluation matters: check for divisibility by 15 (both 3 and 5) first, or concatenate strings (\`res = ""\`; if \`i % 3 === 0\` add "Fizz"; if \`i % 5 === 0\` add "Buzz").`,
		inputFormat: `A single line containing the positive integer \`n\`.`,
		outputFormat: `Print the \`n\` resulting strings on a single line separated by spaces.`,
		constraints: [
			"1 <= n <= 10^4"
		],
		examples: [
			{ 
				input: "3", 
				output: "1 2 Fizz",
				explanation: "1 and 2 are printed as integers; 3 is divisible by 3, so 'Fizz' is printed."
			},
			{ 
				input: "5", 
				output: "1 2 Fizz 4 Buzz",
				explanation: "3 yields 'Fizz', 5 yields 'Buzz'."
			}
		],
		visibleTestCases: fizzBuzzTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: fizzBuzzTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.EASY,
		topics: ["Math", "Simulation"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(1)",
		starterCode: fizzBuzzStarters,
	},
	{
		id: "maximum-subarray",
		title: "Maximum Subarray",
		description: `### Problem Description

Given an integer array \`nums\`, find the **contiguous non-empty subarray** (containing at least one number) which has the **largest sum**, and return its sum.

A subarray is a contiguous part of an array.

#### Algorithmic Insight
This problem can be solved in linear time $O(N)$ using **Kadane's Algorithm** (Dynamic Programming):
- Maintain \`maxEndingHere\` and \`maxSoFar\`.
- For each element \`x\` in \`nums\`: \`maxEndingHere = max(x, maxEndingHere + x)\`.
- Update \`maxSoFar = max(maxSoFar, maxEndingHere)\`.`,
		inputFormat: `The input consists of two lines:
1. Line 1: An integer \`N\` representing the size of the array.
2. Line 2: \`N\` space-separated integers representing the array \`nums\`.`,
		outputFormat: `Print a single integer representing the maximum contiguous subarray sum.`,
		constraints: [
			"1 <= N <= 10^5",
			"-10^4 <= nums[i] <= 10^4"
		],
		examples: [
			{ 
				input: "9\n-2 1 -3 4 -1 2 1 -5 4", 
				output: "6", 
				explanation: "The contiguous subarray [4, -1, 2, 1] has the largest sum = 6." 
			},
			{ 
				input: "1\n1", 
				output: "1", 
				explanation: "The single element subarray [1] has sum = 1." 
			},
			{ 
				input: "5\n5 4 -1 7 8", 
				output: "23", 
				explanation: "The entire array [5, 4, -1, 7, 8] has the largest sum = 23." 
			}
		],
		visibleTestCases: maximumSubarrayTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: maximumSubarrayTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.MEDIUM,
		topics: ["Array", "Dynamic Programming"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(1)",
		starterCode: maximumSubarrayStarters,
	},
	{
		id: "binary-search",
		title: "Binary Search",
		description: `### Problem Description

Given an array of integers \`nums\` which is sorted in **ascending order**, and an integer \`target\`, write an optimal function to search for \`target\` in \`nums\`.

- If \`target\` exists in \`nums\`, return its **0-based index**.
- If \`target\` does not exist, return \`-1\`.

You must write an algorithm with **$O(\\log N)$** runtime complexity.

#### Algorithmic Insight
Initialize \`left = 0\` and \`right = nums.length - 1\`. In each step, calculate \`mid = left + Math.floor((right - left) / 2)\`. Halve the search space by comparing \`nums[mid]\` with \`target\`.`,
		inputFormat: `The input consists of three lines:
1. Line 1: An integer \`N\` representing array length.
2. Line 2: \`N\` space-separated sorted integers representing \`nums\`.
3. Line 3: An integer \`target\`.`,
		outputFormat: `Print the 0-based index of \`target\`, or \`-1\` if it is not present in the array.`,
		constraints: [
			"1 <= N <= 10^4",
			"-10^4 < nums[i], target < 10^4",
			"All integers in nums are unique.",
			"nums is sorted in ascending order."
		],
		examples: [
			{ 
				input: "6\n-1 0 3 5 9 12\n9", 
				output: "4",
				explanation: "9 exists in nums and its index is 4."
			},
			{ 
				input: "6\n-1 0 3 5 9 12\n2", 
				output: "-1",
				explanation: "2 does not exist in nums so return -1."
			}
		],
		visibleTestCases: binarySearchTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: binarySearchTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.EASY,
		topics: ["Array", "Binary Search"],
		expectedTimeComplexity: "O(log N)",
		expectedSpaceComplexity: "O(1)",
		starterCode: binarySearchStarters,
	},
	{
		id: "merge-intervals",
		title: "Merge Intervals",
		description: `### Problem Description

Given an array of \`intervals\` where \`intervals[i] = [start_i, end_i]\`, merge all **overlapping intervals**, and return an array of the non-overlapping intervals that cover all the intervals in the input.

Two intervals \`[a, b]\` and \`[c, d]\` overlap if \`c <= b\` (assuming \`a <= c\`). When merged, they form the single interval \`[a, max(b, d)]\`.

#### Algorithmic Insight
1. Sort intervals by their start values in ascending order.
2. Iterate through sorted intervals: if the current interval's start is $\\le$ the previous merged interval's end, merge them by updating the end to \`max(prev.end, curr.end)\`. Otherwise, push as a new non-overlapping interval.`,
		inputFormat: `The input consists of:
1. Line 1: An integer \`N\` representing the number of intervals.
2. Next \`N\` lines: Each line contains two space-separated integers \`start_i\` and \`end_i\`.`,
		outputFormat: `Print each merged interval on a new line as two space-separated integers (\`start end\`).`,
		constraints: [
			"1 <= N <= 10^4",
			"0 <= start_i <= end_i <= 10^4"
		],
		examples: [
			{ 
				input: "4\n1 3\n2 6\n8 10\n15 18", 
				output: "1 6\n8 10\n15 18",
				explanation: "Since intervals [1,3] and [2,6] overlap, merge them into [1,6]."
			},
			{ 
				input: "2\n1 4\n4 5", 
				output: "1 5",
				explanation: "Intervals [1,4] and [4,5] are considered overlapping because they touch at 4."
			}
		],
		visibleTestCases: mergeIntervalsTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: mergeIntervalsTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.MEDIUM,
		topics: ["Array", "Sorting", "Greedy"],
		expectedTimeComplexity: "O(N log N)",
		expectedSpaceComplexity: "O(N)",
		starterCode: mergeIntervalsStarters,
	},
	{
		id: "longest-substring",
		title: "Longest Substring Without Repeating Characters",
		description: `### Problem Description

Given a string \`s\`, find the **length of the longest substring** without repeating characters.

A **substring** is a contiguous sequence of characters within a string.

#### Algorithmic Insight
This problem is solved efficiently with a **Sliding Window** and a **Hash Map / Set**:
- Maintain a window \`[left, right]\`.
- As the \`right\` pointer expands the window, check if \`s[right]\` was previously seen within the current window.
- If repeated, move \`left\` to the right of the previous occurrence.
- Track \`maxLength = max(maxLength, right - left + 1)\`.`,
		inputFormat: `A single line containing the string \`s\`.`,
		outputFormat: `Print a single integer representing the length of the longest substring without repeating characters.`,
		constraints: [
			"0 <= s.length <= 5 * 10^4",
			"s consists of English letters, digits, symbols and spaces."
		],
		examples: [
			{ 
				input: "abcabcbb", 
				output: "3",
				explanation: "The answer is 'abc', with the length of 3."
			},
			{ 
				input: "bbbbb", 
				output: "1",
				explanation: "The answer is 'b', with the length of 1."
			},
			{ 
				input: "pwwkew", 
				output: "3",
				explanation: "The answer is 'wke', with length 3. 'pwke' is a subsequence and not a contiguous substring."
			}
		],
		visibleTestCases: longestSubstringTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: longestSubstringTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.MEDIUM,
		topics: ["String", "Two Pointers", "Sliding Window", "Hash Table"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(min(N, M))",
		starterCode: longestSubstringStarters,
	},
	{
		id: "container-with-most-water",
		title: "Container With Most Water",
		description: `### Problem Description

You are given an integer array \`height\` of length \`n\`. There are \`n\` vertical lines drawn such that the two endpoints of the $i$-th line are at \`(i, 0)\` and \`(i, height[i])\`.

Find two lines that together with the x-axis form a container, such that the container contains the **maximum amount of water**.

Return the **maximum area** of water a container can store. Notice that you may not slant the container.

#### Algorithmic Insight
Use the **Two-Pointer Greedy** approach:
- Start with \`left = 0\` and \`right = n - 1\`.
- The area between lines is \`min(height[left], height[right]) * (right - left)\`.
- To find a potentially larger area, move the pointer that points to the **shorter line** inward, since moving the taller line can only decrease the width without any chance of compensating with greater height.`,
		inputFormat: `The input consists of two lines:
1. Line 1: An integer \`N\` representing the number of vertical lines.
2. Line 2: \`N\` space-separated integers representing the \`height\` array.`,
		outputFormat: `Print a single integer representing the maximum water container capacity.`,
		constraints: [
			"2 <= N <= 10^5",
			"0 <= height[i] <= 10^4"
		],
		examples: [
			{ 
				input: "9\n1 8 6 2 5 4 8 3 7", 
				output: "49",
				explanation: "The vertical lines are at indices 1 (height 8) and 8 (height 7). Width = 8 - 1 = 7. Max Area = min(8, 7) * 7 = 49."
			},
			{ 
				input: "2\n1 1", 
				output: "1",
				explanation: "Width = 1, heights are both 1. Max Area = 1 * 1 = 1."
			}
		],
		visibleTestCases: containerWithMostWaterTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: containerWithMostWaterTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.MEDIUM,
		topics: ["Array", "Two Pointers", "Greedy"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(1)",
		starterCode: containerWithMostWaterStarters,
	},
	{
		id: "trapping-rain-water",
		title: "Trapping Rain Water",
		description: `### Problem Description

Given \`n\` non-negative integers representing an elevation map where the width of each bar is \`1\`, compute how much **water it can trap after raining**.

Each bar traps water equal to:
$$\\text{trapped}(i) = \\max(0, \\min(\\text{maxLeft}(i), \\text{maxRight}(i)) - \\text{height}[i])$$

#### Algorithmic Insight
This can be solved in $O(N)$ time and $O(1)$ space using the **Two-Pointer Technique**:
- Maintain \`left = 0\`, \`right = n - 1\`, \`leftMax = 0\`, \`rightMax = 0\`.
- While \`left < right\`: if \`height[left] <= height[right]\`, update \`leftMax\` and add trapped water; otherwise update \`rightMax\` and add trapped water from the right.`,
		inputFormat: `The input consists of two lines:
1. Line 1: An integer \`N\` representing the size of the elevation map.
2. Line 2: \`N\` space-separated integers representing the \`height\` array.`,
		outputFormat: `Print a single integer representing the total units of trapped rain water.`,
		constraints: [
			"1 <= N <= 2 * 10^4",
			"0 <= height[i] <= 10^5"
		],
		examples: [
			{ 
				input: "12\n0 1 0 2 1 0 1 3 2 1 2 1", 
				output: "6",
				explanation: "The elevation map [0,1,0,2,1,0,1,3,2,1,2,1] traps 6 units of rain water between peaks."
			},
			{ 
				input: "6\n4 2 0 3 2 5", 
				output: "9",
				explanation: "The elevation map traps 9 units of rain water."
			}
		],
		visibleTestCases: trappingRainWaterTestCases.filter(tc => !tc.isHidden),
		hiddenTestCases: trappingRainWaterTestCases.filter(tc => tc.isHidden),
		difficulty: ARENA_DIFFICULTY.HARD,
		topics: ["Array", "Two Pointers", "Dynamic Programming", "Stack"],
		expectedTimeComplexity: "O(N)",
		expectedSpaceComplexity: "O(1)",
		starterCode: trappingRainWaterStarters,
	}
]

export function getProblemById(id: string): ArenaProblem | undefined {
	return problemBank.find((p) => p.id === id)
}

export function getRandomProblem(difficulty?: ARENA_DIFFICULTY, topic?: string): ArenaProblem {
	let filtered = problemBank

	if (difficulty && difficulty !== ARENA_DIFFICULTY.MIXED) {
		const diffFiltered = filtered.filter((p) => p.difficulty === difficulty)
		if (diffFiltered.length > 0) {
			filtered = diffFiltered
		}
	}

	if (topic && topic !== "ALL" && topic !== "All Topics") {
		const targetTopic = topic.toLowerCase()
		const topicMatches = filtered.filter((p) =>
			p.topics.some((t) => t.toLowerCase().includes(targetTopic) || targetTopic.includes(t.toLowerCase()))
		)
		if (topicMatches.length > 0) {
			filtered = topicMatches
		}
	}

	const pool = filtered.length > 0 ? filtered : problemBank
	return pool[Math.floor(Math.random() * pool.length)]
}

export function getProblemsForListing() {
	return problemBank.map(({ id, title, difficulty, topics }) => ({
		id,
		title,
		difficulty,
		topics,
	}))
}
