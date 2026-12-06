import fs from "fs"
import path from "path"
import zlib from "zlib"
import { promisify } from "util"
import { runGenerator } from "./generatorRunner"
import { runReference } from "./referenceRunner"
import { Executor } from "./executor"

const gzipAsync = promisify(zlib.gzip)
const gunzipAsync = promisify(zlib.gunzip)

export interface TestCaseBundleItem {
	seed: number
	tier: string
	input: string
	expected: string
}

export interface TestBundle {
	problemId: number
	version: number
	generatedAt: number
	expiresAt: number
	tests: TestCaseBundleItem[]
}

export interface BundleGenerationAssets {
	generatorSource: string
	generatorLang?: string
	referenceSource: string
	referenceLang?: string
	seeds: number[]
	tiers: Record<number, string> | ((seed: number, index: number) => string)
}

const CACHE_DIR = path.resolve(__dirname, "../../data/cache")
const TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

// In-memory hot cache
const memoryCache = new Map<string, { bundle: TestBundle; expiresAt: number }>()

function ensureCacheDir() {
	if (!fs.existsSync(CACHE_DIR)) {
		fs.mkdirSync(CACHE_DIR, { recursive: true })
	}
}

function getCacheFilePath(problemId: number, version: number): string {
	return path.join(CACHE_DIR, `bundle_${problemId}_v${version}.json.gz`)
}

export function getTierForSeed(
	seed: number,
	index: number,
	tiers: Record<number, string> | ((seed: number, index: number) => string)
): string {
	if (typeof tiers === "function") {
		return tiers(seed, index)
	}
	if (tiers[seed]) {
		return tiers[seed]
	}
	if (tiers[index]) {
		return tiers[index]
	}
	// Default tiered partition if not specified
	if (index < 8) return "tiny"
	if (index < 20) return "small"
	if (index < 30) return "medium"
	if (index < 36) return "large"
	return "adversarial"
}

export async function getBundle(
	problemId: number,
	version: number,
	assetsResolver?: () => Promise<BundleGenerationAssets> | BundleGenerationAssets,
	customExecutor?: Executor
): Promise<TestBundle> {
	const cacheKey = `bundle:${problemId}:v${version}`
	const now = Date.now()

	// 1. Check in-memory cache
	const memEntry = memoryCache.get(cacheKey)
	if (memEntry && memEntry.expiresAt > now) {
		return memEntry.bundle
	}

	// 2. Check disk cache
	ensureCacheDir()
	const filePath = getCacheFilePath(problemId, version)

	if (fs.existsSync(filePath)) {
		try {
			const compressed = await fs.promises.readFile(filePath)
			const decompressed = await gunzipAsync(compressed)
			const bundle: TestBundle = JSON.parse(decompressed.toString("utf8"))

			if (bundle.expiresAt > now) {
				memoryCache.set(cacheKey, { bundle, expiresAt: bundle.expiresAt })
				return bundle
			} else {
				// Expired, delete disk file
				await fs.promises.unlink(filePath).catch(() => {})
			}
		} catch (err) {
			// Corrupted cache file, delete and regenerate
			await fs.promises.unlink(filePath).catch(() => {})
		}
	}

	// 3. Cache MISS: generate bundle
	if (!assetsResolver) {
		throw new Error(
			`Cache MISS for ${cacheKey}, but no assetsResolver was provided to generate the bundle.`
		)
	}

	const assets = await assetsResolver()
	const tests: TestCaseBundleItem[] = []

	for (let i = 0; i < assets.seeds.length; i++) {
		const seed = assets.seeds[i]
		const tier = getTierForSeed(seed, i, assets.tiers)

		const input = await runGenerator(
			{
				source: assets.generatorSource,
				language: assets.generatorLang || "python3",
				seed,
				tier,
				timeoutMs: 3000,
			},
			customExecutor
		)

		const expected = await runReference(
			{
				source: assets.referenceSource,
				language: assets.referenceLang || "python3",
				input,
				timeoutMs: 3000,
			},
			customExecutor
		)

		tests.push({
			seed,
			tier,
			input,
			expected,
		})
	}

	const bundle: TestBundle = {
		problemId,
		version,
		generatedAt: now,
		expiresAt: now + TTL_MS,
		tests,
	}

	// Gzip and save to disk
	const jsonStr = JSON.stringify(bundle)
	const compressed = await gzipAsync(Buffer.from(jsonStr, "utf8"))
	await fs.promises.writeFile(filePath, compressed)

	// Save to in-memory cache
	memoryCache.set(cacheKey, { bundle, expiresAt: bundle.expiresAt })

	return bundle
}

export async function invalidateBundle(problemId: number, version: number): Promise<void> {
	const cacheKey = `bundle:${problemId}:v${version}`
	memoryCache.delete(cacheKey)

	const filePath = getCacheFilePath(problemId, version)
	if (fs.existsSync(filePath)) {
		await fs.promises.unlink(filePath).catch(() => {})
	}
}

export function clearMemoryCache(): void {
	memoryCache.clear()
}
