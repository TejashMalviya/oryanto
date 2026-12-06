export interface StaticCheckResult {
	valid: boolean
	reason?: string
}

const MAX_SOURCE_BYTES = 64 * 1024 // 64 KB

const BANNED_PATTERNS_PYTHON = [
	/\bimport\s+socket\b/,
	/\bfrom\s+socket\s+import\b/,
	/\bimport\s+subprocess\b/,
	/\bfrom\s+subprocess\s+import\b/,
	/\bos\.system\b/,
	/\bos\.popen\b/,
	/\bos\.exec/,
	/\bimport\s+pty\b/,
	/\bimport\s+urllib\b/,
	/\bimport\s+requests\b/,
	/\bimport\s+http\b/,
]

const BANNED_PATTERNS_JS = [
	/\bchild_process\b/,
	/\brequire\s*\(\s*['"]fs['"]\s*\)/,
	/\bimport\s+.*from\s+['"]fs['"]/,
	/\brequire\s*\(\s*['"]net['"]\s*\)/,
	/\brequire\s*\(\s*['"]http['"]\s*\)/,
	/\brequire\s*\(\s*['"]https['"]\s*\)/,
	/\beval\s*\(/,
]

export function checkStaticRejection(
	source: string,
	language: string = "python3"
): StaticCheckResult {
	const byteLength = Buffer.byteLength(source, "utf8")
	if (byteLength > MAX_SOURCE_BYTES) {
		return {
			valid: false,
			reason: `Source code exceeds maximum allowed size of 64 KB (got ${(byteLength / 1024).toFixed(1)} KB)`,
		}
	}

	const normalizedLang = language.toLowerCase()

	if (
		normalizedLang.includes("python") ||
		normalizedLang === "py" ||
		normalizedLang === "python3"
	) {
		for (const pattern of BANNED_PATTERNS_PYTHON) {
			if (pattern.test(source)) {
				return {
					valid: false,
					reason: `Security violation: banned module or system call detected (${pattern.toString()})`,
				}
			}
		}
	}

	if (
		normalizedLang.includes("javascript") ||
		normalizedLang.includes("typescript") ||
		normalizedLang === "js" ||
		normalizedLang === "ts"
	) {
		for (const pattern of BANNED_PATTERNS_JS) {
			if (pattern.test(source)) {
				return {
					valid: false,
					reason: `Security violation: banned module or unsafe execution detected (${pattern.toString()})`,
				}
			}
		}
	}

	return { valid: true }
}
