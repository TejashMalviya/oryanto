import { ICodeBuddyContext, CodeBuddyMessage } from "@/types/codeBuddy"
import { createContext, ReactNode, useContext, useState, useEffect, useRef, useCallback } from "react"
import toast from "react-hot-toast"
import axiosInstance from "../api/codeBuddyApi"
import { useFileSystem } from "@/context/FileContext"
import { useSettings } from "@/context/SettingContext"
import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { SocketEvent } from "@/types/socket"
import { USER_ROLE, ROOM_MODE } from "@/types/user"

const CodeBuddyContext = createContext<ICodeBuddyContext | null>(null)

export const useCodeBuddy = () => {
    const context = useContext(CodeBuddyContext)
    if (context === null) {
        throw new Error("useCodeBuddy must be used within a CodeBuddyContextProvider")
    }
    return context
}

export const CodeBuddyContextProvider = ({ children }: { children: ReactNode }) => {
    const { currentUser } = useAppContext()
    const { socket } = useSocket()
    const { activeFile, updateFileContent, setActiveFile } = useFileSystem()
    const { language } = useSettings()

    const [aiDisabled, setAiDisabled] = useState<boolean>(true)

    // Listen for room settings changes to dynamically unlock or lock AI
    useEffect(() => {
        const handleSettings = (settings: { aiDisabled?: boolean }) => {
            if (typeof settings.aiDisabled === "boolean") {
                setAiDisabled(settings.aiDisabled)
                if (settings.aiDisabled) {
                    setIsStuck(false)
                    setBuddyMessage(null)
                }
            }
        }
        const handleJoin = ({ roomMeta }: { roomMeta?: any }) => {
            if (roomMeta && typeof roomMeta.aiDisabled === "boolean") {
                setAiDisabled(roomMeta.aiDisabled)
            }
        }
        socket.on(SocketEvent.ROOM_SETTINGS_UPDATE, handleSettings)
        socket.on(SocketEvent.JOIN_ACCEPTED, handleJoin)
        return () => {
            socket.off(SocketEvent.ROOM_SETTINGS_UPDATE, handleSettings)
            socket.off(SocketEvent.JOIN_ACCEPTED, handleJoin)
        }
    }, [socket])

    const isInterviewer = currentUser?.role === USER_ROLE.INTERVIEWER
    const isCandidate = currentUser?.role === USER_ROLE.CANDIDATE
    const isInterview = currentUser?.roomMode === ROOM_MODE.INTERVIEW || isInterviewer || isCandidate

    // Candidate has AI blocked ONLY when in interview AND aiDisabled is true
    const isAiBlocked = isCandidate ? (isInterview && aiDisabled) : false
    // Interviewer never gets spontaneous idle prompts while conducting an interview
    const suppressIdleAlerts = isInterviewer || isAiBlocked

    const [isEnabled, setIsEnabledState] = useState<boolean>(() => {
        const saved = localStorage.getItem("code_buddy_ai_mode")
        return saved !== null ? JSON.parse(saved) : false
    })

    const setIsEnabled = useCallback((enabled: boolean) => {
        setIsEnabledState(enabled)
        localStorage.setItem("code_buddy_ai_mode", JSON.stringify(enabled))
        if (!enabled) {
            setIsStuck(false)
            setBuddyMessage(null)
            setApproachHint(null)
            setNextCodeLine(null)
        }
    }, [])
    const [geminiApiKey, setGeminiApiKeyState] = useState<string>(() => {
        return localStorage.getItem("code_buddy_api_key") || ""
    })
    const [problemTitle, setProblemTitleState] = useState<string>(() => {
        return localStorage.getItem("code_buddy_problem_title") || ""
    })
    const [problemStatement, setProblemStatementState] = useState<string>(() => {
        return localStorage.getItem("code_buddy_problem") || ""
    })
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false)

    const [isStuck, setIsStuck] = useState<boolean>(false)
    const [buddyMessage, setBuddyMessage] = useState<string | null>(null)
    const [approachHint, setApproachHint] = useState<string | null>(null)
    const [nextCodeLine, setNextCodeLine] = useState<string | null>(null)

    const [autoCompleteEnabled, setAutoCompleteEnabled] = useState<boolean>(true)
    const [suggestionType, setSuggestionType] = useState<"code" | "hint">("code")
    const [hintMode, setHintMode] = useState<"code" | "hint">("code")
    const [helpHistory, setHelpHistory] = useState<CodeBuddyMessage[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(false)

    const timerRef = useRef<NodeJS.Timeout | null>(null)
    const lastContentRef = useRef<string>("")
    const typedCharsRef = useRef<number>(0)
    const suggestionCache = useRef<Map<string, string>>(new Map())

    const [errorExplanation, setErrorExplanation] = useState<string | null>(null)
    const [isExplaining, setIsExplaining] = useState<boolean>(false)

    const setGeminiApiKey = useCallback((key: string) => {
        setGeminiApiKeyState(key)
        localStorage.setItem("code_buddy_api_key", key)
    }, [])

    const setProblemTitle = useCallback((title: string) => {
        setProblemTitleState(title)
        localStorage.setItem("code_buddy_problem_title", title)
    }, [])

    const setProblemStatement = useCallback((problem: string) => {
        setProblemStatementState(problem)
        localStorage.setItem("code_buddy_problem", problem)
    }, [])

    const submitQuestion = useCallback((title: string, explanation: string) => {
        setProblemTitleState(title)
        setProblemStatementState(explanation)
        localStorage.setItem("code_buddy_problem_title", title)
        localStorage.setItem("code_buddy_problem", explanation)
        setIsModalOpen(false)
        toast.success("Problem context saved")
    }, [])

    const resetQuestion = useCallback(() => {
        setProblemTitleState("")
        setProblemStatementState("")
        localStorage.removeItem("code_buddy_problem_title")
        localStorage.removeItem("code_buddy_problem")
        toast("Question cleared")
    }, [])

    // 1. Idle Detection: Prompts user when stuck for 7 seconds after typing (Standalone/Group Study & Unlocked Candidate)
    useEffect(() => {
        if (suppressIdleAlerts || !isEnabled || !activeFile) {
            if (timerRef.current) {
                clearTimeout(timerRef.current)
            }
            setIsStuck(false)
            return
        }

        const currentContent = activeFile.content ?? ""

        if (currentContent !== lastContentRef.current) {
            const diff = Math.abs(currentContent.length - lastContentRef.current.length)
            typedCharsRef.current += diff
            lastContentRef.current = currentContent

            if (timerRef.current) {
                clearTimeout(timerRef.current)
            }

            timerRef.current = setTimeout(() => {
                // Only prompt when AI Mode was explicitly activated by the user
                if (typedCharsRef.current >= 6) {
                    setIsStuck(true)
                    setBuddyMessage("Paused on this section. Request an approach hint, next lines, or bug check below.")
                    typedCharsRef.current = 0
                }
            }, 7000)
        }

        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current)
            }
        }
    }, [activeFile?.content, isEnabled, suppressIdleAlerts])

    // Immediately clear all stuck alerts and buddy prompts when suppressed
    useEffect(() => {
        if (suppressIdleAlerts) {
            if (timerRef.current) {
                clearTimeout(timerRef.current)
            }
            setIsStuck(false)
            setBuddyMessage(null)
            setApproachHint(null)
            setNextCodeLine(null)
        }
    }, [suppressIdleAlerts])

    const requestHelp = useCallback(
        async (forcedMode?: "code" | "hint") => {
            if (isAiBlocked || !activeFile) return

            const mode = forcedMode || hintMode
            setIsLoading(true)

            try {
                const headers: Record<string, string> = {}
                if (geminiApiKey) {
                    headers["x-gemini-api-key"] = geminiApiKey
                }

                const response = await axiosInstance.post(
                    "/help",
                    {
                        code: activeFile.content ?? "",
                        language,
                        problemStatement,
                        apiKey: geminiApiKey,
                    },
                    { headers }
                )

                const data = response.data
                const message = data.message || "Here is a suggestion for your next step:"
                const hint = data.approachHint || ""
                const codeLine = data.nextCodeLine || ""

                setBuddyMessage(message)
                setApproachHint(hint)
                setNextCodeLine(codeLine)

                const contentToShow = mode === "code" && codeLine ? `${message}\n\n\`\`\`${language}\n${codeLine}\n\`\`\`` : `${message}\n\n${hint}`

                const newMessage: CodeBuddyMessage = {
                    id: Date.now().toString(36) + Math.random().toString(36).substr(2),
                    type: "buddy",
                    content: contentToShow,
                    timestamp: Date.now(),
                }
                setHelpHistory((prev) => [...prev, newMessage])
                toast.success("Code Buddy suggestion ready!")
            } catch (error: any) {
                console.error("Code Buddy help error:", error)
                const msg = error.response?.data?.message || "Failed to connect to Code Buddy"
                toast.error(msg)
            } finally {
                setIsLoading(false)
            }
        },
        [activeFile, language, problemStatement, hintMode, geminiApiKey, isAiBlocked]
    )

    const applyNextCodeLine = useCallback(() => {
        if (!activeFile || !nextCodeLine) return
        const current = activeFile.content ?? ""
        const updated = current ? `${current}\n${nextCodeLine}` : nextCodeLine
        updateFileContent(activeFile.id, updated)
        setActiveFile({ ...activeFile, content: updated })
        setNextCodeLine(null)
        setIsStuck(false)
        toast.success("Next code line applied!")
    }, [activeFile, nextCodeLine, updateFileContent, setActiveFile])

    const getNextLineSuggestion = useCallback(
        async (code: string, cursorPos: number, lang: string): Promise<string> => {
            if (isAiBlocked || !autoCompleteEnabled || !isEnabled) return ""

            const cacheKey = `${lang}:${cursorPos}:${suggestionType}:${code.substring(Math.max(0, cursorPos - 80), cursorPos)}`
            if (suggestionCache.current.has(cacheKey)) {
                return suggestionCache.current.get(cacheKey)!
            }

            try {
                const headers: Record<string, string> = {}
                if (geminiApiKey) {
                    headers["x-gemini-api-key"] = geminiApiKey
                }

                const response = await axiosInstance.post(
                    "/suggest",
                    {
                        code,
                        cursorPosition: cursorPos,
                        language: lang,
                        problemStatement,
                        suggestionType,
                        apiKey: geminiApiKey,
                    },
                    { headers }
                )

                const suggestion = response.data?.suggestion ?? ""
                suggestionCache.current.set(cacheKey, suggestion)
                return suggestion
            } catch (error) {
                console.warn("Code Buddy inline suggestion skipped:", error)
                return ""
            }
        },
        [autoCompleteEnabled, isEnabled, problemStatement, suggestionType, geminiApiKey, isAiBlocked]
    )

    const dismissBuddyMessage = useCallback(() => {
        setIsStuck(false)
        setBuddyMessage(null)
        setApproachHint(null)
        setNextCodeLine(null)
    }, [])

    const explainCodeError = useCallback(
        async (customError?: string) => {
            if (isAiBlocked || !activeFile) return
            setIsExplaining(true)
            try {
                const headers: Record<string, string> = {}
                if (geminiApiKey) {
                    headers["x-gemini-api-key"] = geminiApiKey
                }

                const response = await axiosInstance.post(
                    "/explain-error",
                    {
                        code: activeFile.content ?? "",
                        errorOutput: customError || "",
                        language,
                        problemStatement,
                        apiKey: geminiApiKey,
                    },
                    { headers }
                )

                const explanation = response.data?.explanation || "No specific bug explanation available."
                setErrorExplanation(explanation)
                toast.success("Code Buddy analyzed your code!")
            } catch (error: any) {
                console.error("Explain error failed:", error)
                toast.error("Failed to analyze code error")
            } finally {
                setIsExplaining(false)
            }
        },
        [activeFile, language, problemStatement, geminiApiKey, isAiBlocked]
    )

    const dismissErrorExplanation = useCallback(() => {
        setErrorExplanation(null)
    }, [])

    return (
        <CodeBuddyContext.Provider
            value={{
                isEnabled,
                setIsEnabled,
                isAiBlocked,
                aiDisabled,
                geminiApiKey,
                setGeminiApiKey,
                problemTitle,
                setProblemTitle,
                problemStatement,
                setProblemStatement,
                isModalOpen,
                setIsModalOpen,
                isStuck,
                buddyMessage,
                approachHint,
                nextCodeLine,
                dismissBuddyMessage,
                errorExplanation,
                isExplaining,
                explainCodeError,
                dismissErrorExplanation,
                autoCompleteEnabled,
                setAutoCompleteEnabled,
                suggestionType,
                setSuggestionType,
                hintMode,
                setHintMode,
                helpHistory,
                requestHelp,
                getNextLineSuggestion,
                applyNextCodeLine,
                submitQuestion,
                resetQuestion,
                isLoading,
            }}
        >
            {children}
        </CodeBuddyContext.Provider>
    )
}
