export interface ProctorEvent {
    id: string
    timestamp: number
    username: string
    type:
        | "paste"
        | "tab_switch"
        | "wpm_spike"
        | "phone_transcribe_pattern"
        | "ai_stylometry_match"
    severity: "low" | "medium" | "high" | "critical"
    title: string
    description: string
    meta?: {
        pastedChars?: number
        pastedLines?: number
        wpm?: number
        backspaceRatio?: number
        awayDurationSeconds?: number
        snippet?: string
        reasons?: string[]
    }
}

export interface ProctorTelemetry {
    pasteCount: number
    largestPasteChars: number
    largestPasteLines: number
    tabSwitchCount: number
    totalAwaySeconds: number
    currentWpm: number
    averageWpm: number
    totalKeystrokes: number
    backspaceCount: number
    backspaceRatio: number
}

export interface AICheatAnalysis {
    cheatScore: number // 0 to 100
    riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
    summary: string
    reasons: string[]
    suspiciousSnippets: string[]
    interviewerQuestions: string[]
    lastAnalyzedAt: number
}

export interface IProctorContext {
    // Room & Role State
    isInterviewMode: boolean
    isInterviewer: boolean
    isCandidate: boolean
    aiDisabled: boolean

    // Cheat Detection State (Interviewer View)
    cheatScore: number // 0 to 100
    riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
    events: ProctorEvent[]
    telemetry: ProctorTelemetry
    aiAnalysis: AICheatAnalysis | null
    isAnalyzing: boolean

    // Candidate Proctoring State
    candidateAwayTime: number
    isCandidateWindowFocused: boolean

    // Actions
    triggerAICheatScan: () => Promise<void>
    toggleAiDisabled: (disabled: boolean) => void
    clearEvents: () => void
    recordCandidateEvent: (event: Omit<ProctorEvent, "id" | "timestamp" | "username">) => void
}
