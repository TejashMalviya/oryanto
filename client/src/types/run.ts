interface Language {
    language: string
    version: string
    aliases: string[]
}

interface RunContext {
    setInput: (input: string) => void
    output: string
    isRunning: boolean
    supportedLanguages: Language[]
    selectedLanguage: Language | null
    setSelectedLanguage: (language: Language | null) => void
    runCode: () => void
}

export { Language, RunContext }
