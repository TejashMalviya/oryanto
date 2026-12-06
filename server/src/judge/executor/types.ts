export interface RunOptions {
	language: string
	source: string
	stdin?: string
	timeoutMs?: number
	memoryMb?: number
}

export interface RunResult {
	stdout: string
	stderr: string
	exitCode: number | null
	wallMs: number
	memoryKb: number
	timedOut: boolean
}

export interface Executor {
	run(opts: RunOptions): Promise<RunResult>
}
