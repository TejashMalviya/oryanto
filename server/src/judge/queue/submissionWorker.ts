import { getDatabase } from "../db/database"
import { judgeSubmission } from "../judgePipeline"
import { Executor } from "../executor"

export class SubmissionWorker {
	private isRunning: boolean = false
	private pollIntervalMs: number
	private concurrency: number
	private activeJobs: number = 0
	private customExecutor?: Executor

	constructor(opts?: { pollIntervalMs?: number; concurrency?: number; executor?: Executor }) {
		this.pollIntervalMs = opts?.pollIntervalMs || 200
		this.concurrency = opts?.concurrency || 4
		this.customExecutor = opts?.executor
	}

	public start(): void {
		if (this.isRunning) return
		this.isRunning = true
		this.scheduleLoop()
	}

	public stop(): void {
		this.isRunning = false
	}

	private scheduleLoop(): void {
		if (!this.isRunning) return
		setTimeout(async () => {
			await this.processNextBatch()
			this.scheduleLoop()
		}, this.pollIntervalMs)
	}

	public async processNextBatch(): Promise<void> {
		while (this.isRunning && this.activeJobs < this.concurrency) {
			const db = getDatabase()
			const submission = await db.claimNextSubmission()
			if (!submission) {
				break
			}

			this.activeJobs++
			this.processJob(submission).finally(() => {
				this.activeJobs--
			})
		}
	}

	private async processJob(submission: any): Promise<void> {
		const db = getDatabase()
		try {
			const problem = await db.getProblemById(submission.problem_id)
			if (!problem) {
				await db.updateSubmissionVerdict(
					submission.id,
					"IE",
					null,
					0,
					0,
					`Problem ${submission.problem_id} not found`
				)
				return
			}

			const assets = await db.getProblemAssets(submission.problem_id)
			const config = await db.getProblemConfig(submission.problem_id)

			const generatorAsset = assets.find((a) => a.kind === "generator")
			const referenceAsset = assets.find((a) => a.kind === "reference")
			const checkerAsset = assets.find((a) => a.kind === "checker")

			if (!generatorAsset || !referenceAsset || !config) {
				await db.updateSubmissionVerdict(
					submission.id,
					"IE",
					null,
					0,
					0,
					"Problem configuration or assets missing"
				)
				return
			}

			const assetsResolver = () => ({
				generatorSource: generatorAsset.source,
				generatorLang: generatorAsset.language,
				referenceSource: referenceAsset.source,
				referenceLang: referenceAsset.language,
				seeds: config.seeds,
				tiers: config.tiers,
			})

			const judgeRes = await judgeSubmission(
				{
					problemId: problem.id,
					version: submission.problem_ver,
					language: submission.language,
					source: submission.source,
					timeLimitMs: problem.time_limit_ms,
					memoryLimitMb: problem.memory_limit_mb,
					comparison: config.comparison,
					floatEps: config.float_eps,
					checkerSource: checkerAsset?.source,
					assetsResolver,
				},
				this.customExecutor
			)

			await db.updateSubmissionVerdict(
				submission.id,
				judgeRes.verdict,
				judgeRes.failedSeed ?? null,
				judgeRes.runtimeMs,
				judgeRes.memoryKb,
				judgeRes.message ?? null
			)
		} catch (err: any) {
			console.error(`Error processing submission ${submission.id}:`, err)
			await db.updateSubmissionVerdict(
				submission.id,
				"IE",
				null,
				0,
				0,
				`Internal Error: ${err.message}`
			)
		}
	}
}

let globalWorker: SubmissionWorker | null = null

export function getSubmissionWorker(executor?: Executor): SubmissionWorker {
	if (!globalWorker) {
		globalWorker = new SubmissionWorker({ executor })
	}
	return globalWorker
}
