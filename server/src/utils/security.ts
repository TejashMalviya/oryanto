import crypto from "crypto"
import { NextFunction, Request, Response } from "express"

const SAFE_ENV_KEYS = [
	"PATH",
	"Path",
	"PATHEXT",
	"SYSTEMROOT",
	"SystemRoot",
	"COMSPEC",
	"ComSpec",
	"WINDIR",
	"OS",
	"TEMP",
	"TMP",
	"TMPDIR",
	"HOME",
	"USERPROFILE",
	"LANG",
	"LC_ALL",
	"JAVA_HOME",
	"PYTHONIOENCODING",
]

/**
 * Returns a sanitized environment object for untrusted child-process execution
 * so secrets like GEMINI_API_KEY or ADMIN_SECRET are never exposed to user code.
 */
export function getSandboxedProcessEnv(): NodeJS.ProcessEnv {
	const env: NodeJS.ProcessEnv = {}
	for (const key of SAFE_ENV_KEYS) {
		const val = process.env[key]
		if (val !== undefined) {
			env[key] = val
		}
	}
	return env
}

/**
 * Extracts a safe Java class name identifier (no path separators or traversal).
 */
export function sanitizeJavaClassName(sourceFile: string): string {
	const classMatch = sourceFile.match(/(?:public\s+)?(?:final\s+)?class\s+([A-Za-z_][A-Za-z0-9_]*)/)
	return classMatch?.[1] || "Main"
}

export function getAllowedOrigins(): string[] {
	const raw = [process.env.FRONTEND_URL, process.env.ALLOWED_ORIGINS]
		.filter(Boolean)
		.join(",")
		.split(",")
		.map((s) => s.trim().replace(/\/+$/, ""))
		.filter(Boolean)

	if (process.env.NODE_ENV !== "production") {
		raw.push(
			"http://localhost:5173",
			"http://127.0.0.1:5173",
			"http://localhost:4173",
			"http://127.0.0.1:4173",
		)
	}

	return Array.from(new Set(raw))
}

export function isOriginAllowed(origin: string | undefined): boolean {
	// Allow requests without an Origin header (e.g. health checks, curl, same-origin)
	if (!origin) return true
	const normalized = origin.trim().replace(/\/+$/, "")
	const allowed = getAllowedOrigins()
	return allowed.includes(normalized)
}

export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
	res.setHeader("X-Content-Type-Options", "nosniff")
	res.setHeader("X-Frame-Options", "DENY")
	res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin")
	res.setHeader("X-XSS-Protection", "0")
	next()
}

export function verifyAdminSecret(provided: string | string[] | undefined): boolean {
	const expected = process.env.ADMIN_SECRET
	if (!expected || typeof provided !== "string" || !provided) {
		return false
	}
	const expectedBuf = Buffer.from(expected, "utf8")
	const providedBuf = Buffer.from(provided, "utf8")
	if (expectedBuf.length !== providedBuf.length) {
		return false
	}
	return crypto.timingSafeEqual(expectedBuf, providedBuf)
}

interface RateLimiterOptions {
	windowMs: number
	max: number
	message?: string
}

export function createRateLimiter({
	windowMs,
	max,
	message = "Too many requests, please try again shortly.",
}: RateLimiterOptions) {
	const hits = new Map<string, number[]>()

	// Periodically prune expired entries to prevent unbounded memory growth
	const cleanupInterval = setInterval(() => {
		const cutoff = Date.now() - windowMs
		for (const [ip, timestamps] of hits.entries()) {
			const recent = timestamps.filter((t) => t > cutoff)
			if (recent.length === 0) {
				hits.delete(ip)
			} else {
				hits.set(ip, recent)
			}
		}
	}, Math.max(windowMs, 60_000))
	cleanupInterval.unref()

	return (req: Request, res: Response, next: NextFunction) => {
		const ip = req.ip || req.socket.remoteAddress || "unknown"
		const now = Date.now()
		const cutoff = now - windowMs
		const recent = (hits.get(ip) || []).filter((t) => t > cutoff)

		if (recent.length >= max) {
			const oldest = recent[0] ?? now
			const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
			res.setHeader("Retry-After", String(retryAfterSec))
			return res.status(429).json({
				message,
				retryAfterSeconds: retryAfterSec,
			})
		}

		recent.push(now)
		hits.set(ip, recent)
		next()
	}
}
