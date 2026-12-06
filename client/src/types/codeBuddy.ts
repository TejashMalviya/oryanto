export interface ICodeBuddyContext {
    // State
    isEnabled: boolean
    setIsEnabled: (enabled: boolean) => void
    isAiBlocked: boolean
    aiDisabled: boolean
    geminiApiKey: string
    setGeminiApiKey: (key: string) => void
    problemTitle: string
    setProblemTitle: (title: string) => void
    problemStatement: string
    setProblemStatement: (problem: string) => void
    isModalOpen: boolean
    setIsModalOpen: (open: boolean) => void
    
    // Stuck & Proactive guidance
    isStuck: boolean
    buddyMessage: string | null
    approachHint: string | null
    nextCodeLine: string | null
    dismissBuddyMessage: () => void
    
    // Inline suggestions (ghost text)
    autoCompleteEnabled: boolean
    setAutoCompleteEnabled: (enabled: boolean) => void
    suggestionType: "code" | "hint"
    setSuggestionType: (type: "code" | "hint") => void
    
    // Mode for help (code or text hint)
    hintMode: "code" | "hint"
    setHintMode: (mode: "code" | "hint") => void
    
    // Help history
    helpHistory: CodeBuddyMessage[]
    
    // Error explanation ("what you wrong in the code")
    errorExplanation: string | null
    isExplaining: boolean
    explainCodeError: (customError?: string) => Promise<void>
    dismissErrorExplanation: () => void
    
    // Actions
    requestHelp: (forcedMode?: "code" | "hint") => Promise<void>
    getNextLineSuggestion: (code: string, cursorPos: number, language: string) => Promise<string>
    applyNextCodeLine: () => void
    submitQuestion: (title: string, explanation: string) => void
    resetQuestion: () => void
    isLoading: boolean
}

export interface CodeBuddyMessage {
    id: string
    type: "buddy" | "user"
    content: string
    timestamp: number
}
