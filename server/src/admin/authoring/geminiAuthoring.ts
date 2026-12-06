import crypto from "crypto"
import { getDatabase, ProblemRecord } from "../../judge/db/database"
import { runGenerator } from "../../judge/generatorRunner"
import { runReference } from "../../judge/referenceRunner"
import { ComparisonMode, compareOutput } from "../../judge/comparators"
import { Executor, getDefaultExecutor } from "../../judge/executor"

const promptCache = new Map<string, string>()

function getApiKey(): string {
	const key = process.env.GEMINI_API_KEY
	if (!key) {
		throw new Error("GEMINI_API_KEY environment variable is not set")
	}
	return key
}

const FALLBACK_MODELS = [
	process.env.GEMINI_MODEL || "gemini-flash-lite-latest",
	"gemini-3.1-flash-lite",
	"gemini-2.5-flash",
]

async function callGemini(
	prompt: string,
	preferredModel?: string
): Promise<string> {
	const hash = crypto.createHash("sha256").update(prompt).digest("hex")
	if (promptCache.has(hash)) {
		console.log("    [Gemini API] Prompt cache HIT")
		return promptCache.get(hash)!
	}

	const apiKey = getApiKey()
	const modelsToTry = preferredModel
		? [preferredModel, ...FALLBACK_MODELS.filter((m) => m !== preferredModel)]
		: FALLBACK_MODELS

	for (const model of modelsToTry) {
		const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
		let attempts = 0
		const maxAttempts = 2

		while (attempts < maxAttempts) {
			const controller = new AbortController()
			const timer = setTimeout(() => controller.abort(), 40000)

			try {
				console.log(`    [Gemini API] Calling ${model} (attempt ${attempts + 1}/${maxAttempts})...`)
				const res = await fetch(url, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						contents: [{ parts: [{ text: prompt }] }],
					}),
					signal: controller.signal,
				})
				clearTimeout(timer)
				console.log(`    [Gemini API] ${model} status: ${res.status}`)

				if (!res.ok) {
					const text = await res.text().catch(() => "")
					attempts++
					if (res.status === 429) {
						console.log(`    [Gemini API] ${model} quota exhausted (429), switching to next model...`)
						break // switch to next model in FALLBACK_MODELS
					}
					await new Promise((r) => setTimeout(r, 1500))
					continue
				}

				const data: any = await res.json()
				const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ""
				if (!text) {
					throw new Error("No text returned by Gemini: " + JSON.stringify(data))
				}
				promptCache.set(hash, text)
				return text
			} catch (err: any) {
				clearTimeout(timer)
				attempts++
				console.warn(`    [Gemini API] ${model} attempt ${attempts} error: ${err.message}`)
				if (attempts >= maxAttempts) break
				await new Promise((r) => setTimeout(r, 1500))
			}
		}
	}

	throw new Error("Failed to call Gemini API across all fallback models")
}




function stripMarkdownCode(text: string): string {
	const trimmed = text.trim()
	const match = trimmed.match(/```(?:[a-zA-Z0-9_-]+)?\s*([\s\S]*?)\s*```/)
	if (match) {
		return match[1].trim()
	}
	return trimmed
}

// Step A: Extract Constraints
export async function extractConstraints(statement: string): Promise<any> {
	console.log("  [Step A] Extracting constraints via Gemini...")
	const prompt = `You are an expert competitive programming judge architect.
Analyze the following problem statement and output a strict JSON object with NO preamble or postscript:
{
  "input_format": "description of stdin format",
  "output_format": "description of stdout format",
  "bounds": { "n": [1, 100000] },
  "multiple_valid_answers": false,
  "suggested_comparison": "exact"
}

Problem Statement:
${statement}
`
	const raw = await callGemini(prompt)
	const cleaned = stripMarkdownCode(raw)
	const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
	return JSON.parse(jsonMatch ? jsonMatch[0] : cleaned)
}

// Step B: Reference Solution (Python 3)
export async function generateReferenceSolution(
	statement: string,
	constraints: any
): Promise<string> {
	console.log("  [Step B] Generating reference solution via Gemini...")
	const prompt = `You are an expert competitive programming solution author.
Write an optimal, provably correct solution in Python 3 that reads from stdin and writes to stdout.
Constraints: ${JSON.stringify(constraints)}
Requirements:
1. Must handle the maximum constraint bounds in under 2 seconds.
2. Read all input using sys.stdin.read().split() or similar fast I/O.
3. Output strictly what is requested to stdout.
4. Output ONLY valid Python 3 source code, inside \`\`\`python ... \`\`\` code block.

Problem Statement:
${statement}
`
	const raw = await callGemini(prompt)
	return stripMarkdownCode(raw)
}

// Step C: Generator (conforming to §3.2 contract)
export async function generateGenerator(
	statement: string,
	constraints: any
): Promise<string> {
	console.log("  [Step C] Generating testcase generator via Gemini...")
	const prompt = `You are an expert competitive programming test generator author.
Write a generator script in Python 3 strictly adhering to this contract:
- The script is invoked as: python3 generator.py <seed> <tier>
- sys.argv[1] is the seed (integer).
- sys.argv[2] is the tier ('tiny' | 'small' | 'medium' | 'large' | 'adversarial').
- Must initialize random.Random(seed). NEVER use unseeded random.
- No network, no subprocess, no filesystem, no clock.
- Prints one complete test input to stdout, nothing else.
- Must respect problem constraints: ${JSON.stringify(constraints)}
- Adversarial tier MUST generate hostile shapes (sorted, reverse, all-equal, min/max values).
- Output ONLY valid Python 3 source code inside \`\`\`python ... \`\`\` code block.

Problem Statement:
${statement}
`
	const raw = await callGemini(prompt)
	return stripMarkdownCode(raw)
}

// Step D: Independent Alternate Solution
export async function generateAltReferenceSolution(
	statement: string,
	constraints: any
): Promise<string> {
	console.log("  [Step D] Generating independent alternate solution via Gemini...")
	const prompt = `You are a competitive programmer writing an INDEPENDENT reference solution in Python 3.
Write a solution using a DIFFERENT algorithm or implementation style (e.g. brute force, hash table, different paradigm).
Do not try to match any other implementation. Focus on 100% mathematical correctness on small/medium inputs.
Reads from sys.stdin, prints answer to sys.stdout.
Constraints: ${JSON.stringify(constraints)}
Output ONLY valid Python 3 source code inside \`\`\`python ... \`\`\` code block.

Problem Statement:
${statement}
`
	const raw = await callGemini(prompt)
	return stripMarkdownCode(raw)
}

// Step E: Automated Stress Validation
export interface StressValidationOptions {
	generatorSource: string
	referenceSource: string
	altReferenceSource: string
	comparison?: ComparisonMode
	numSeeds?: number
	customExecutor?: Executor
}

export interface StressValidationResult {
	passed: boolean
	status: "published" | "quarantined"
	disagreementSeed?: number
	reproInput?: string
	reason?: string
}

export async function runStressValidation(
	opts: StressValidationOptions
): Promise<StressValidationResult> {
	const executor = opts.customExecutor || getDefaultExecutor()
	const numSeeds = opts.numSeeds || 50
	const comparisonMode = opts.comparison || "exact"
	console.log(`  [Step E] Running stress validation across ${numSeeds} seeds...`)

	for (let seed = 1; seed <= numSeeds; seed++) {
		const tier = seed <= Math.floor(numSeeds * 0.6) ? "tiny" : "small"
		process.stdout.write(`    Stress seed ${seed}/${numSeeds} (tier: ${tier})...\n`)


		let input: string
		try {
			input = await runGenerator(
				{
					source: opts.generatorSource,
					seed,
					tier,
					timeoutMs: 3000,
				},
				executor
			)
		} catch (err: any) {
			return {
				passed: false,
				status: "quarantined",
				disagreementSeed: seed,
				reason: `Generator error at seed ${seed}: ${err.message}`,
			}
		}

		let refOut: string
		try {
			refOut = await runReference(
				{
					source: opts.referenceSource,
					input,
					timeoutMs: 3000,
				},
				executor
			)
		} catch (err: any) {
			return {
				passed: false,
				status: "quarantined",
				disagreementSeed: seed,
				reproInput: input,
				reason: `Reference solution error at seed ${seed}: ${err.message}`,
			}
		}

		let altOut: string
		try {
			altOut = await runReference(
				{
					source: opts.altReferenceSource,
					input,
					timeoutMs: 3000,
				},
				executor
			)
		} catch (err: any) {
			return {
				passed: false,
				status: "quarantined",
				disagreementSeed: seed,
				reproInput: input,
				reason: `Alt reference solution error at seed ${seed}: ${err.message}`,
			}
		}

		const cmp = await compareOutput(refOut, altOut, {
			mode: comparisonMode,
			input,
			executor,
		})

		if (!cmp.passed) {
			return {
				passed: false,
				status: "quarantined",
				disagreementSeed: seed,
				reproInput: input,
				reason: `Disagreement at seed ${seed} (tier: ${tier}): ref='${refOut.trim()}', alt='${altOut.trim()}'`,
			}
		}
	}

	// Verify generator determinism: generator(seed, tier) == generator(seed, tier)
	for (let seed = 1; seed <= Math.min(10, numSeeds); seed++) {
		const out1 = await runGenerator(
			{ source: opts.generatorSource, seed, tier: "tiny" },
			executor
		)
		const out2 = await runGenerator(
			{ source: opts.generatorSource, seed, tier: "tiny" },
			executor
		)
		if (out1 !== out2) {
			return {
				passed: false,
				status: "quarantined",
				disagreementSeed: seed,
				reason: `Generator non-deterministic at seed ${seed}`,
			}
		}
	}

	return {
		passed: true,
		status: "published",
	}
}

// Full Authoring Pipeline
export async function authorProblem(
	statement: string,
	slug: string,
	title: string,
	difficulty: "easy" | "medium" | "hard" = "easy",
	opts?: { numStressSeeds?: number; customExecutor?: Executor }
): Promise<{ problem: ProblemRecord; validation: StressValidationResult }> {
	const db = getDatabase()

	// Step A
	const constraints = await extractConstraints(statement)

	// Step B
	const referenceSource = await generateReferenceSolution(statement, constraints)

	// Step C
	const generatorSource = await generateGenerator(statement, constraints)

	// Step D
	const altReferenceSource = await generateAltReferenceSolution(statement, constraints)

	// Step E: Stress Validation
	const validation = await runStressValidation({
		generatorSource,
		referenceSource,
		altReferenceSource,
		comparison: constraints.suggested_comparison || "exact",
		numSeeds: opts?.numStressSeeds || 25,
		customExecutor: opts?.customExecutor,
	})

	const seeds = Array.from({ length: 40 }, (_, i) => i + 1)
	const tiers: Record<string, string> = {}
	seeds.forEach((s, idx) => {
		if (idx < 8) tiers[s.toString()] = "tiny"
		else if (idx < 20) tiers[s.toString()] = "small"
		else if (idx < 30) tiers[s.toString()] = "medium"
		else if (idx < 36) tiers[s.toString()] = "large"
		else tiers[s.toString()] = "adversarial"
	})

	const problem = await db.createProblem(
		{
			slug,
			title,
			difficulty,
			statement_md: statement,
			version: 1,
			status: validation.status,
			time_limit_ms: 2000,
			memory_limit_mb: 256,
		},
		[
			{ kind: "generator", language: "python3", source: generatorSource },
			{ kind: "reference", language: "python3", source: referenceSource },
			{ kind: "alt_reference", language: "python3", source: altReferenceSource },
		],
		{
			seeds,
			tiers,
			comparison: constraints.suggested_comparison || "exact",
			float_eps: 1e-6,
		},
		[]
	)

	return { problem, validation }
}
