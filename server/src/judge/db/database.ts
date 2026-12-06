import { Pool } from "pg"
import { ComparisonMode } from "../comparators"
import { Verdict } from "../judgePipeline"

export interface ProblemRecord {
	id: number
	slug: string
	title: string
	difficulty: "easy" | "medium" | "hard"
	statement_md: string
	version: number
	status: "draft" | "validating" | "published" | "quarantined"
	time_limit_ms: number
	memory_limit_mb: number
	created_at: Date
}

export interface ProblemAssetRecord {
	problem_id: number
	kind: "generator" | "reference" | "checker" | "validator" | "alt_reference"
	language: string
	source: string
}

export interface ProblemConfigRecord {
	problem_id: number
	seeds: number[]
	tiers: Record<string, string>
	comparison: ComparisonMode
	float_eps: number
}

export interface SampleTestRecord {
	id: number
	problem_id: number
	input: string
	output: string
	explanation?: string
}

export interface SubmissionRecord {
	id: number
	user_id: number
	problem_id: number
	problem_ver: number
	language: string
	source: string
	verdict: Verdict | null
	failed_seed: number | null
	runtime_ms: number | null
	memory_kb: number | null
	message: string | null
	created_at: Date
}

export interface IDatabase {
	init(): Promise<void>
	createProblem(
		problem: Omit<ProblemRecord, "id" | "created_at">,
		assets: Omit<ProblemAssetRecord, "problem_id">[],
		config: Omit<ProblemConfigRecord, "problem_id">,
		samples: Omit<SampleTestRecord, "id" | "problem_id">[]
	): Promise<ProblemRecord>
	getProblemById(id: number): Promise<ProblemRecord | null>
	getProblemBySlug(slug: string): Promise<ProblemRecord | null>
	listProblems(status?: string): Promise<ProblemRecord[]>
	updateProblemStatus(id: number, status: ProblemRecord["status"]): Promise<void>
	bumpProblemVersion(id: number): Promise<number>
	getProblemAssets(problemId: number): Promise<ProblemAssetRecord[]>
	getProblemConfig(problemId: number): Promise<ProblemConfigRecord | null>
	getSampleTests(problemId: number): Promise<SampleTestRecord[]>
	createSubmission(
		userId: number,
		problemId: number,
		problemVer: number,
		language: string,
		source: string
	): Promise<SubmissionRecord>
	getSubmissionById(id: number): Promise<SubmissionRecord | null>
	listSubmissions(problemId?: number, userId?: number): Promise<SubmissionRecord[]>
	claimNextSubmission(): Promise<SubmissionRecord | null>
	updateSubmissionVerdict(
		id: number,
		verdict: Verdict,
		failedSeed: number | null,
		runtimeMs: number | null,
		memoryKb: number | null,
		message?: string | null
	): Promise<void>
}

// In-memory fallback database for local environments when PostgreSQL is not configured
class MemoryDatabase implements IDatabase {
	private problems: ProblemRecord[] = []
	private assets: ProblemAssetRecord[] = []
	private configs: ProblemConfigRecord[] = []
	private samples: SampleTestRecord[] = []
	private submissions: SubmissionRecord[] = []
	private nextProblemId = 1
	private nextSampleId = 1
	private nextSubmissionId = 1
	private claimedSubmissionIds = new Set<number>()

	public async init(): Promise<void> {
		// No initialization needed for in-memory
	}

	public async createProblem(
		problem: Omit<ProblemRecord, "id" | "created_at">,
		assets: Omit<ProblemAssetRecord, "problem_id">[],
		config: Omit<ProblemConfigRecord, "problem_id">,
		samples: Omit<SampleTestRecord, "id" | "problem_id">[]
	): Promise<ProblemRecord> {
		const newProblem: ProblemRecord = {
			...problem,
			id: this.nextProblemId++,
			created_at: new Date(),
		}
		this.problems.push(newProblem)

		for (const asset of assets) {
			this.assets.push({
				...asset,
				problem_id: newProblem.id,
			})
		}

		this.configs.push({
			...config,
			problem_id: newProblem.id,
		})

		for (const sample of samples) {
			this.samples.push({
				...sample,
				id: this.nextSampleId++,
				problem_id: newProblem.id,
			})
		}

		return newProblem
	}

	public async getProblemById(id: number): Promise<ProblemRecord | null> {
		return this.problems.find((p) => p.id === id) || null
	}

	public async getProblemBySlug(slug: string): Promise<ProblemRecord | null> {
		return this.problems.find((p) => p.slug === slug) || null
	}

	public async listProblems(status?: string): Promise<ProblemRecord[]> {
		if (status) {
			return this.problems.filter((p) => p.status === status)
		}
		return [...this.problems]
	}

	public async updateProblemStatus(id: number, status: ProblemRecord["status"]): Promise<void> {
		const problem = this.problems.find((p) => p.id === id)
		if (problem) {
			problem.status = status
		}
	}

	public async bumpProblemVersion(id: number): Promise<number> {
		const problem = this.problems.find((p) => p.id === id)
		if (problem) {
			problem.version += 1
			return problem.version
		}
		return 1
	}

	public async getProblemAssets(problemId: number): Promise<ProblemAssetRecord[]> {
		return this.assets.filter((a) => a.problem_id === problemId)
	}

	public async getProblemConfig(problemId: number): Promise<ProblemConfigRecord | null> {
		return this.configs.find((c) => c.problem_id === problemId) || null
	}

	public async getSampleTests(problemId: number): Promise<SampleTestRecord[]> {
		return this.samples.filter((s) => s.problem_id === problemId)
	}

	public async createSubmission(
		userId: number,
		problemId: number,
		problemVer: number,
		language: string,
		source: string
	): Promise<SubmissionRecord> {
		const newSubmission: SubmissionRecord = {
			id: this.nextSubmissionId++,
			user_id: userId,
			problem_id: problemId,
			problem_ver: problemVer,
			language,
			source,
			verdict: null,
			failed_seed: null,
			runtime_ms: null,
			memory_kb: null,
			message: null,
			created_at: new Date(),
		}
		this.submissions.push(newSubmission)
		return newSubmission
	}

	public async getSubmissionById(id: number): Promise<SubmissionRecord | null> {
		return this.submissions.find((s) => s.id === id) || null
	}

	public async listSubmissions(problemId?: number, userId?: number): Promise<SubmissionRecord[]> {
		return this.submissions.filter((s) => {
			if (problemId && s.problem_id !== problemId) return false
			if (userId && s.user_id !== userId) return false
			return true
		})
	}

	public async claimNextSubmission(): Promise<SubmissionRecord | null> {
		for (const sub of this.submissions) {
			if (sub.verdict === null && !this.claimedSubmissionIds.has(sub.id)) {
				this.claimedSubmissionIds.add(sub.id)
				return sub
			}
		}
		return null
	}

	public async updateSubmissionVerdict(
		id: number,
		verdict: Verdict,
		failedSeed: number | null,
		runtimeMs: number | null,
		memoryKb: number | null,
		message?: string | null
	): Promise<void> {
		const sub = this.submissions.find((s) => s.id === id)
		if (sub) {
			sub.verdict = verdict
			sub.failed_seed = failedSeed
			sub.runtime_ms = runtimeMs
			sub.memory_kb = memoryKb
			sub.message = message || null
		}
		this.claimedSubmissionIds.delete(id)
	}
}

// PostgreSQL implementation
class PostgresDatabase implements IDatabase {
	private pool: Pool

	constructor(connectionString: string) {
		this.pool = new Pool({ connectionString })
	}

	public async init(): Promise<void> {
		const schema = `
			CREATE TABLE IF NOT EXISTS problems (
				id SERIAL PRIMARY KEY,
				slug TEXT UNIQUE NOT NULL,
				title TEXT NOT NULL,
				difficulty TEXT CHECK (difficulty IN ('easy','medium','hard')),
				statement_md TEXT NOT NULL,
				version INT NOT NULL DEFAULT 1,
				status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','validating','published','quarantined')),
				time_limit_ms INT NOT NULL DEFAULT 2000,
				memory_limit_mb INT NOT NULL DEFAULT 256,
				created_at TIMESTAMPTZ DEFAULT now()
			);

			CREATE TABLE IF NOT EXISTS problem_assets (
				problem_id INT REFERENCES problems(id) ON DELETE CASCADE,
				kind TEXT CHECK (kind IN ('generator','reference','checker','validator','alt_reference')),
				language TEXT NOT NULL,
				source TEXT NOT NULL,
				PRIMARY KEY (problem_id, kind)
			);

			CREATE TABLE IF NOT EXISTS problem_config (
				problem_id INT PRIMARY KEY REFERENCES problems(id) ON DELETE CASCADE,
				seeds INT[] NOT NULL,
				tiers JSONB NOT NULL,
				comparison TEXT NOT NULL DEFAULT 'exact' CHECK (comparison IN ('exact','trimmed','float_eps','unordered','checker')),
				float_eps NUMERIC DEFAULT 1e-6
			);

			CREATE TABLE IF NOT EXISTS sample_tests (
				id SERIAL PRIMARY KEY,
				problem_id INT REFERENCES problems(id) ON DELETE CASCADE,
				input TEXT NOT NULL,
				output TEXT NOT NULL,
				explanation TEXT
			);

			CREATE TABLE IF NOT EXISTS submissions (
				id SERIAL PRIMARY KEY,
				user_id INT NOT NULL,
				problem_id INT NOT NULL REFERENCES problems(id),
				problem_ver INT NOT NULL,
				language TEXT NOT NULL,
				source TEXT NOT NULL,
				verdict TEXT,
				failed_seed INT,
				runtime_ms INT,
				memory_kb INT,
				message TEXT,
				created_at TIMESTAMPTZ DEFAULT now()
			);
		`
		await this.pool.query(schema)
	}

	public async createProblem(
		problem: Omit<ProblemRecord, "id" | "created_at">,
		assets: Omit<ProblemAssetRecord, "problem_id">[],
		config: Omit<ProblemConfigRecord, "problem_id">,
		samples: Omit<SampleTestRecord, "id" | "problem_id">[]
	): Promise<ProblemRecord> {
		const client = await this.pool.connect()
		try {
			await client.query("BEGIN")
			const res = await client.query(
				`INSERT INTO problems (slug, title, difficulty, statement_md, version, status, time_limit_ms, memory_limit_mb)
				 VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
				[
					problem.slug,
					problem.title,
					problem.difficulty,
					problem.statement_md,
					problem.version || 1,
					problem.status || "draft",
					problem.time_limit_ms || 2000,
					problem.memory_limit_mb || 256,
				]
			)
			const createdProblem = res.rows[0]

			for (const asset of assets) {
				await client.query(
					`INSERT INTO problem_assets (problem_id, kind, language, source) VALUES ($1, $2, $3, $4)`,
					[createdProblem.id, asset.kind, asset.language, asset.source]
				)
			}

			await client.query(
				`INSERT INTO problem_config (problem_id, seeds, tiers, comparison, float_eps) VALUES ($1, $2, $3, $4, $5)`,
				[
					createdProblem.id,
					config.seeds,
					JSON.stringify(config.tiers),
					config.comparison || "exact",
					config.float_eps || 1e-6,
				]
			)

			for (const sample of samples) {
				await client.query(
					`INSERT INTO sample_tests (problem_id, input, output, explanation) VALUES ($1, $2, $3, $4)`,
					[createdProblem.id, sample.input, sample.output, sample.explanation || null]
				)
			}

			await client.query("COMMIT")
			return createdProblem
		} catch (e) {
			await client.query("ROLLBACK")
			throw e
		} finally {
			client.release()
		}
	}

	public async getProblemById(id: number): Promise<ProblemRecord | null> {
		const res = await this.pool.query("SELECT * FROM problems WHERE id = $1", [id])
		return res.rows[0] || null
	}

	public async getProblemBySlug(slug: string): Promise<ProblemRecord | null> {
		const res = await this.pool.query("SELECT * FROM problems WHERE slug = $1", [slug])
		return res.rows[0] || null
	}

	public async listProblems(status?: string): Promise<ProblemRecord[]> {
		if (status) {
			const res = await this.pool.query("SELECT * FROM problems WHERE status = $1 ORDER BY id", [
				status,
			])
			return res.rows
		}
		const res = await this.pool.query("SELECT * FROM problems ORDER BY id")
		return res.rows
	}

	public async updateProblemStatus(id: number, status: ProblemRecord["status"]): Promise<void> {
		await this.pool.query("UPDATE problems SET status = $1 WHERE id = $2", [status, id])
	}

	public async bumpProblemVersion(id: number): Promise<number> {
		const res = await this.pool.query(
			"UPDATE problems SET version = version + 1 WHERE id = $1 RETURNING version",
			[id]
		)
		return res.rows[0]?.version || 1
	}

	public async getProblemAssets(problemId: number): Promise<ProblemAssetRecord[]> {
		const res = await this.pool.query("SELECT * FROM problem_assets WHERE problem_id = $1", [
			problemId,
		])
		return res.rows
	}

	public async getProblemConfig(problemId: number): Promise<ProblemConfigRecord | null> {
		const res = await this.pool.query("SELECT * FROM problem_config WHERE problem_id = $1", [
			problemId,
		])
		return res.rows[0] || null
	}

	public async getSampleTests(problemId: number): Promise<SampleTestRecord[]> {
		const res = await this.pool.query("SELECT * FROM sample_tests WHERE problem_id = $1 ORDER BY id", [
			problemId,
		])
		return res.rows
	}

	public async createSubmission(
		userId: number,
		problemId: number,
		problemVer: number,
		language: string,
		source: string
	): Promise<SubmissionRecord> {
		const res = await this.pool.query(
			`INSERT INTO submissions (user_id, problem_id, problem_ver, language, source)
			 VALUES ($1, $2, $3, $4, $5) RETURNING *`,
			[userId, problemId, problemVer, language, source]
		)
		return res.rows[0]
	}

	public async getSubmissionById(id: number): Promise<SubmissionRecord | null> {
		const res = await this.pool.query("SELECT * FROM submissions WHERE id = $1", [id])
		return res.rows[0] || null
	}

	public async listSubmissions(problemId?: number, userId?: number): Promise<SubmissionRecord[]> {
		let query = "SELECT * FROM submissions WHERE 1=1"
		const params: any[] = []
		if (problemId) {
			params.push(problemId)
			query += ` AND problem_id = $${params.length}`
		}
		if (userId) {
			params.push(userId)
			query += ` AND user_id = $${params.length}`
		}
		query += " ORDER BY id DESC"
		const res = await this.pool.query(query, params)
		return res.rows
	}

	public async claimNextSubmission(): Promise<SubmissionRecord | null> {
		// Postgres SKIP LOCKED queue
		const res = await this.pool.query(`
			SELECT * FROM submissions WHERE verdict IS NULL
			ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1
		`)
		return res.rows[0] || null
	}

	public async updateSubmissionVerdict(
		id: number,
		verdict: Verdict,
		failedSeed: number | null,
		runtimeMs: number | null,
		memoryKb: number | null,
		message?: string | null
	): Promise<void> {
		await this.pool.query(
			`UPDATE submissions
			 SET verdict = $1, failed_seed = $2, runtime_ms = $3, memory_kb = $4, message = $5
			 WHERE id = $6`,
			[verdict, failedSeed, runtimeMs, memoryKb, message || null, id]
		)
	}
}

let dbInstance: IDatabase | null = null

export function getDatabase(): IDatabase {
	if (!dbInstance) {
		if (process.env.DATABASE_URL) {
			dbInstance = new PostgresDatabase(process.env.DATABASE_URL)
		} else {
			dbInstance = new MemoryDatabase()
		}
	}
	return dbInstance
}

export function setDatabase(db: IDatabase): void {
	dbInstance = db
}
