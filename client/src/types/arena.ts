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
    trustScore: number
    pasteCount: number
    largePasteDetected: boolean
    tabSwitchCount: number
    timeAwaySeconds: number
    typingSpeedWpm: number
    backspaceRatio?: number
    hardcodeFlag: boolean
    aiGeneratedProbability?: number
    originVerdict?: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED"
    originReason?: string
    lastAiCheckAt?: number
    cheatRiskLevel: "CLEAN" | "LOW_RISK" | "SUSPICIOUS" | "FLAGGED"
    flags: string[]
}

export interface ArenaPlayer {
    username: string
    status: PLAYER_STATUS
    connected: boolean
    score: number
    submissionCount: number
    acceptedAt: number | null
    solutionProgress?: number
    antiCheat?: PlayerAntiCheatMetrics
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
    difficulty: ARENA_DIFFICULTY
    topics: string[]
    starterCode: Record<string, string>
}

export interface TestResult {
    id?: string
    testCaseId?: string
    passed: boolean
    input?: string
    expectedOutput: string
    actualOutput: string
    executionTime: number
    error?: string
}

export interface ArenaScoring {
    correctness: number
    efficiency: number
    codeQuality: number
    runtime: number
    speed: number
    total: number
    timeComplexity?: string
    spaceComplexity?: string
    approach?: string
    feedback?: string
    optimalityScore?: number
}

export interface ArenaSubmissionResult {
    id: string
    verdict: SUBMISSION_VERDICT
    testCasesPassed: number
    totalTestCases: number
    executionTime: number
    scoring: ArenaScoring | null
}

export interface ArenaLeaderboardEntry {
    rank: number
    username: string
    score: number
    status: PLAYER_STATUS
    testCasesPassed: number
    totalTestCases: number
    submissionCount: number
    completionTime: number | null
    accuracyPercentage: number
    solutionProgress: number // 0-100% proximity to complete solution
    antiCheat: PlayerAntiCheatMetrics
    codeQuality?: number
    efficiency?: number
    timeComplexity?: string
    spaceComplexity?: string
    approach?: string
}

export interface ArenaListItem {
    id: string
    name: string
    playerCount: number
    maxPlayers: number
    difficulty: ARENA_DIFFICULTY
    durationMinutes: number
    mode: ARENA_MODE
    status: ARENA_STATUS
    creatorUsername: string
    topic?: string
}

export interface ArenaFinalResults {
    arenaId: string
    arenaName: string
    leaderboard: ArenaLeaderboardEntry[]
    myScore: ArenaScoring | null
    myRank: number | null
    myCompletionTime: number | null
    problem: ArenaProblem
}

export interface PlayerTelemetry {
    pasteCount?: number
    largePasteDetected?: boolean
    pastedChars?: number
    tabSwitchCount?: number
    timeAwaySeconds?: number
    wpm?: number
    backspaceCount?: number
    totalKeystrokes?: number
    backspaceRatio?: number
}

export interface IArenaContext {
    // State
    arenaList: ArenaListItem[]
    currentArena: {
        id: string
        config: ArenaConfig
        status: ARENA_STATUS
        creatorUsername: string
    } | null
    players: ArenaPlayer[]
    leaderboard: ArenaLeaderboardEntry[]
    problem: ArenaProblem | null
    remainingTime: number
    playerStatus: PLAYER_STATUS
    countdown: number | null
    finalResults: ArenaFinalResults | null
    code: string
    selectedLanguage: string
    testResults: TestResult[]
    submissionResult: ArenaSubmissionResult | null
    isRunning: boolean
    isSubmitting: boolean
    customInput: string
    customOutput: { stdout: string; stderr: string; executionTime: number; code: number | null } | null
    telemetry: PlayerTelemetry

    // Actions
    setCode: (code: string) => void
    setSelectedLanguage: (lang: string) => void
    setCustomInput: (input: string) => void
    fetchArenaList: () => void
    createArena: (config: ArenaConfig, username?: string) => void
    joinArena: (arenaId: string, username: string) => void
    reconnectArena: (arenaId: string, username: string) => void
    leaveArena: () => void
    startArena: () => void
    updatePlayerStatus: (status: PLAYER_STATUS, currentCode?: string, telemetry?: PlayerTelemetry) => void
    runTests: (customInput?: string) => void
    submitSolution: () => void
}
