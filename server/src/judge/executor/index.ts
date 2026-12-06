import { Executor } from "./types"
import { Judge0Executor } from "./Judge0Executor"
import { PistonExecutor } from "./PistonExecutor"

export * from "./types"
export * from "./staticChecker"
export * from "./Judge0Executor"
export * from "./PistonExecutor"

let defaultExecutorInstance: Executor | null = null

export function getDefaultExecutor(): Executor {
	if (!defaultExecutorInstance) {
		if (process.env.USE_PISTON === "true" && process.env.PISTON_API_URL) {
			defaultExecutorInstance = new PistonExecutor(process.env.PISTON_API_URL)
		} else {
			defaultExecutorInstance = new Judge0Executor()
		}
	}
	return defaultExecutorInstance
}
