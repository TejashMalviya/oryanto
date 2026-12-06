interface Language {
    language: string
    version: string
    aliases: string[]
}

interface RunContext {
    input: string
    setInput: (input: string) => void
    output: string
    isRunning: boolean
    supportedLanguages: Language[]
    selectedLanguage: Language | null
    setSelectedLanguage: (language: Language | null) => void
    isOutputOpen: boolean
    setIsOutputOpen: (open: boolean) => void
    runCode: () => Promise<void>
    clearOutput: () => void
}

export { Language, RunContext }
