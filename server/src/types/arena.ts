export enum ARENA_STATUS {
	WAITING = "WAITING",
	STARTING = "STARTING",
	LIVE = "LIVE",
	FINISHED = "FINISHED",
}

export enum ARENA_DIFFICULTY {
	EASY = "EASY",
	MEDIUM = "MEDIUM",
	HARD = "HARD",
	MIXED = "MIXED",
}

export enum ARENA_MODE {
	STANDARD = "STANDARD",
	SPEED = "SPEED",
	OPTIMIZATION = "OPTIMIZATION",
}

export enum PLAYER_STATUS {
	NOT_STARTED = "NOT_STARTED",
	CODING = "CODING",
	TESTING = "TESTING",
	SUBMITTED = "SUBMITTED",
	SOLVED = "SOLVED",
}

export enum SUBMISSION_VERDICT {
	ACCEPTED = "ACCEPTED",
	WRONG_ANSWER = "WRONG_ANSWER",
	TIME_LIMIT_EXCEEDED = "TIME_LIMIT_EXCEEDED",
	MEMORY_LIMIT_EXCEEDED = "MEMORY_LIMIT_EXCEEDED",
	COMPILATION_ERROR = "COMPILATION_ERROR",
	RUNTIME_ERROR = "RUNTIME_ERROR",
}

export interface ArenaConfig {
	name: string
	maxPlayers: number
	difficulty: ARENA_DIFFICULTY
	durationMinutes: number
	mode: ARENA_MODE
	problemSelection: "predefined" | "random"
	problemId?: string
	languages: string[]
	topic?: string
}

export interface PlayerAntiCheatMetrics {
	trustScore: number // 0-100 (100 = completely clean)
	pasteCount: number
	largePasteDetected: boolean
	tabSwitchCount: number
	timeAwaySeconds: number
	typingSpeedWpm: number
	backspaceRatio?: number
	hardcodeFlag: boolean
	aiGeneratedProbability?: number // 0-100
	originVerdict?: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED"
	originReason?: string
	lastAiCheckAt?: number
	cheatRiskLevel: "CLEAN" | "LOW_RISK" | "SUSPICIOUS" | "FLAGGED"
	flags: string[]
}

export interface ArenaPlayer {
	socketId: string
	username: string
	status: PLAYER_STATUS
	connected: boolean
	joinedAt: number
	code: string
	language: string
	firstActivityAt: number | null
	firstSubmissionAt: number | null
	acceptedAt: number | null
	score: number
	submissions: ArenaSubmission[]
	solutionProgress: number // 0-100% proximity to complete correct solution
	antiCheat: PlayerAntiCheatMetrics
}

export interface TestCase {
	id: string
	input: string
	expectedOutput: string
	isHidden: boolean
	timeLimit: number // milliseconds
}

export interface ProblemExample {
	input: string
	output: string
	explanation?: string
}

export interface ArenaProblem {
	id: string
	title: string
	description: string
	inputFormat: string
	outputFormat: string
	constraints: string[]
	examples: ProblemExample[]
	hiddenTestCases: TestCase[]
	visibleTestCases: TestCase[]
	difficulty: ARENA_DIFFICULTY
	topics: string[]
	expectedTimeComplexity: string
	expectedSpaceComplexity: string
	starterCode: Record<string, string>
}

export interface ArenaSubmission {
	id: string
	playerId: string
	username: string
	code: string
	language: string
	submittedAt: number
	verdict: SUBMISSION_VERDICT
	testCasesPassed: number
	totalTestCases: number
	executionTime: number // average ms
	scoring: ArenaScoring | null
}

export interface ArenaScoring {
	correctness: number // 0-20
	efficiency: number // 0-35
	codeQuality: number // 0-35
	runtime: number // 0-10
	speed: number // 0-10
	total: number // 0-100
	timeComplexity?: string
	spaceComplexity?: string
	approach?: string
	feedback?: string
	optimalityScore?: number
}

export interface ArenaLeaderboardEntry {
	rank: number
	username: string
	score: number
	status: PLAYER_STATUS
	testCasesPassed: number
	totalTestCases: number
	submissionCount: number
	completionTime: number | null // seconds from start
	accuracyPercentage: number
	solutionProgress: number // 0-100% real-time completion
	antiCheat: PlayerAntiCheatMetrics
	codeQuality?: number
	efficiency?: number
	timeComplexity?: string
	spaceComplexity?: string
	approach?: string
}

export interface ArenaState {
	id: string
	config: ArenaConfig
	status: ARENA_STATUS
	creatorUsername: string
	creatorSocketId: string
	players: Map<string, ArenaPlayer> // socketId -> player
	problem: ArenaProblem | null
	leaderboard: ArenaLeaderboardEntry[]
	createdAt: number
	startedAt: number | null
	endsAt: number | null
	countdownValue: number | null
}
