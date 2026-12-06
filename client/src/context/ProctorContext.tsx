import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from "react"
import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { useFileSystem } from "@/context/FileContext"
import { useCodeBuddy } from "@/context/CodeBuddyContext"
import { SocketEvent } from "@/types/socket"
import { USER_ROLE, ROOM_MODE } from "@/types/user"
import { ProctorEvent, ProctorTelemetry, AICheatAnalysis, IProctorContext } from "@/types/proctor"
import axios from "axios"
import toast from "react-hot-toast"

const initialTelemetry: ProctorTelemetry = {
    pasteCount: 0,
    largestPasteChars: 0,
    largestPasteLines: 0,
    tabSwitchCount: 0,
    totalAwaySeconds: 0,
    currentWpm: 0,
    averageWpm: 0,
    totalKeystrokes: 0,
    backspaceCount: 0,
    backspaceRatio: 0,
}

interface ExtendedProctorContext extends IProctorContext {
    isDashboardOpen: boolean
    setIsDashboardOpen: (open: boolean) => void
}

const ProctorContext = createContext<ExtendedProctorContext | null>(null)

export const useProctor = () => {
    const context = useContext(ProctorContext)
    if (!context) {
        throw new Error("useProctor must be used within a ProctorContextProvider")
    }
    return context
}

export const ProctorContextProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { currentUser } = useAppContext()
    const { socket } = useSocket()
    const { activeFile } = useFileSystem()
    const { setIsEnabled: setCodeBuddyEnabled, problemStatement } = useCodeBuddy()

    const isInterviewMode =
        currentUser?.roomMode === ROOM_MODE.INTERVIEW ||
        currentUser?.role === USER_ROLE.INTERVIEWER ||
        currentUser?.role === USER_ROLE.CANDIDATE

    const isInterviewer = currentUser?.role === USER_ROLE.INTERVIEWER
    const isCandidate = currentUser?.role === USER_ROLE.CANDIDATE

    const [aiDisabled, setAiDisabled] = useState(isInterviewMode)
    const [cheatScore, setCheatScore] = useState<number>(0)
    const [riskLevel, setRiskLevel] = useState<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">("LOW")
    const [events, setEvents] = useState<ProctorEvent[]>([])
    const [telemetry, setTelemetry] = useState<ProctorTelemetry>(initialTelemetry)
    const [aiAnalysis, setAiAnalysis] = useState<AICheatAnalysis | null>(null)
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const [isDashboardOpen, setIsDashboardOpen] = useState(false)

    const [isCandidateWindowFocused, setIsCandidateWindowFocused] = useState(true)
    const [candidateAwayTime, setCandidateAwayTime] = useState(0)

    // Keystroke sliding window trackers
    const blurStartTimeRef = useRef<number | null>(null)
    const keystrokesWindowRef = useRef<{ time: number; isBackspace: boolean }[]>([])
    const consecutiveCharsWithoutCorrectionRef = useRef<number>(0)
    const lastFlaggedWpmTimeRef = useRef<number>(0)

    // 1. Lock down AI features if user is a candidate in interview mode
    useEffect(() => {
        if (isCandidate || (isInterviewMode && aiDisabled)) {
            setCodeBuddyEnabled(false)
        }
    }, [isCandidate, isInterviewMode, aiDisabled, setCodeBuddyEnabled])

    // 2. Candidate Telemetry Sensors (Active only when user is Candidate in Interview Mode)
    useEffect(() => {
        if (!isCandidate) return

        // Paste Event Listener
        const handlePaste = (e: ClipboardEvent) => {
            const pastedText = e.clipboardData?.getData("text") || ""
            if (pastedText.length < 20) return

            const lines = pastedText.split(/\r\n|\r|\n/).length
            const chars = pastedText.length
            const isHighRisk = lines >= 5 || chars >= 120

            const newEvent: Omit<ProctorEvent, "id" | "timestamp" | "username"> = {
                type: "paste",
                severity: isHighRisk ? "high" : "medium",
                title: `Pasted ${lines} line${lines > 1 ? "s" : ""} (${chars} characters)`,
                description: `Candidate pasted an external block into ${activeFile?.name || "the code editor"}.`,
                meta: {
                    pastedChars: chars,
                    pastedLines: lines,
                    snippet: pastedText.slice(0, 120),
                },
            }

            setTelemetry((prev) => ({
                ...prev,
                pasteCount: prev.pasteCount + 1,
                largestPasteChars: Math.max(prev.largestPasteChars, chars),
                largestPasteLines: Math.max(prev.largestPasteLines, lines),
            }))

            socket.emit(SocketEvent.PROCTOR_EVENT, newEvent)
        }

        // Window Focus & Tab Switch Listeners
        const handleWindowBlur = () => {
            setIsCandidateWindowFocused(false)
            blurStartTimeRef.current = Date.now()
        }

        const handleWindowFocus = () => {
            setIsCandidateWindowFocused(true)
            if (blurStartTimeRef.current) {
                const awayDurationMs = Date.now() - blurStartTimeRef.current
                const awaySeconds = Math.round(awayDurationMs / 1000)
                blurStartTimeRef.current = null

                if (awaySeconds >= 3) {
                    setCandidateAwayTime((prev) => prev + awaySeconds)
                    setTelemetry((prev) => ({
                        ...prev,
                        tabSwitchCount: prev.tabSwitchCount + 1,
                        totalAwaySeconds: prev.totalAwaySeconds + awaySeconds,
                    }))

                    socket.emit(SocketEvent.PROCTOR_EVENT, {
                        type: "tab_switch",
                        severity: awaySeconds >= 15 ? "high" : "medium",
                        title: `Switched away from browser tab (${awaySeconds}s)`,
                        description: `Candidate lost focus of the interview window for ${awaySeconds}s (possible phone/external screen use).`,
                        meta: { awayDurationSeconds: awaySeconds },
                    })
                }
            }
        }

        const handleVisibilityChange = () => {
            if (document.hidden) {
                handleWindowBlur()
            } else {
                handleWindowFocus()
            }
        }

        // Keystroke Cadence / Phone Transcription Listener
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore control shortcuts
            if (e.ctrlKey || e.metaKey || e.altKey) return

            const now = Date.now()
            const isBackspace = e.key === "Backspace" || e.key === "Delete"

            keystrokesWindowRef.current.push({ time: now, isBackspace })
            // Keep past 15 seconds
            keystrokesWindowRef.current = keystrokesWindowRef.current.filter(
                (k) => now - k.time < 15000
            )

            if (isBackspace) {
                consecutiveCharsWithoutCorrectionRef.current = 0
            } else if (e.key.length === 1) {
                consecutiveCharsWithoutCorrectionRef.current += 1
            }

            // Calculate metrics
            const totalKeys = keystrokesWindowRef.current.length
            const backspaces = keystrokesWindowRef.current.filter((k) => k.isBackspace).length
            const ratio = totalKeys > 0 ? backspaces / totalKeys : 0
            const wpm = Math.round((totalKeys / 5) * 4) // approx WPM over 15s

            setTelemetry((prev) => ({
                ...prev,
                totalKeystrokes: prev.totalKeystrokes + 1,
                backspaceCount: isBackspace ? prev.backspaceCount + 1 : prev.backspaceCount,
                backspaceRatio: ratio,
                currentWpm: wpm,
                averageWpm: prev.averageWpm === 0 ? wpm : Math.round((prev.averageWpm + wpm) / 2),
            }))

            // Flag unnatural typing (reading off phone without typos: 75+ chars with 0 backspaces at high WPM)
            if (
                consecutiveCharsWithoutCorrectionRef.current >= 80 &&
                ratio === 0 &&
                wpm >= 65 &&
                now - lastFlaggedWpmTimeRef.current > 30000
            ) {
                lastFlaggedWpmTimeRef.current = now
                socket.emit(SocketEvent.PROCTOR_EVENT, {
                    type: "phone_transcribe_pattern",
                    severity: "medium",
                    title: `Unnatural continuous typing (${wpm} WPM, 0 backspaces)`,
                    description:
                        "Candidate typed 80+ consecutive code characters with zero corrections, typical of reading code from a phone screen.",
                    meta: { wpm, backspaceRatio: 0 },
                })
            }
        }

        window.addEventListener("paste", handlePaste)
        window.addEventListener("blur", handleWindowBlur)
        window.addEventListener("focus", handleWindowFocus)
        document.addEventListener("visibilitychange", handleVisibilityChange)
        window.addEventListener("keydown", handleKeyDown)

        return () => {
            window.removeEventListener("paste", handlePaste)
            window.removeEventListener("blur", handleWindowBlur)
            window.removeEventListener("focus", handleWindowFocus)
            document.removeEventListener("visibilitychange", handleVisibilityChange)
            window.removeEventListener("keydown", handleKeyDown)
        }
    }, [isCandidate, activeFile?.name, socket])

    // 3. Socket Event Listeners for Proctoring & Room Settings
    useEffect(() => {
        if (!socket) return

        const handleScoreUpdate = (data: {
            events: ProctorEvent[]
            cheatScore: number
            riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
            candidateUsername?: string
        }) => {
            setEvents(data.events || [])
            setCheatScore(data.cheatScore || 0)
            setRiskLevel(data.riskLevel || "LOW")

            if (isInterviewer && data.riskLevel === "CRITICAL") {
                toast.error(`⚠️ High Cheating Risk Detected for ${data.candidateUsername || "Candidate"}!`, {
                    duration: 5000,
                })
            }
        }

        const handleRoomSettingsUpdate = (settings: { aiDisabled?: boolean; isInterviewMode?: boolean }) => {
            if (typeof settings.aiDisabled === "boolean") {
                setAiDisabled(settings.aiDisabled)
                if (settings.aiDisabled && isCandidate) {
                    setCodeBuddyEnabled(false)
                    toast("🔒 AI assistance has been locked by the interviewer.", { icon: "🛡️" })
                } else if (!settings.aiDisabled && isCandidate) {
                    toast.success("🔓 Interviewer enabled AI assistance.")
                }
            }
        }

        socket.on(SocketEvent.PROCTOR_SCORE_UPDATE, handleScoreUpdate)
        socket.on(SocketEvent.ROOM_SETTINGS_UPDATE, handleRoomSettingsUpdate)

        return () => {
            socket.off(SocketEvent.PROCTOR_SCORE_UPDATE, handleScoreUpdate)
            socket.off(SocketEvent.ROOM_SETTINGS_UPDATE, handleRoomSettingsUpdate)
        }
    }, [socket, isInterviewer, isCandidate, setCodeBuddyEnabled])

    // 4. Action: Trigger Gemini AI Deep Anti-Cheat Scan (Interviewer only)
    const triggerAICheatScan = useCallback(async () => {
        if (!isInterviewer) return
        setIsAnalyzing(true)
        const toastId = toast.loading("Analyzing candidate code with AI Anti-Cheat...")

        try {
            const ext = activeFile?.name.split(".").pop()?.toLowerCase() || "javascript"
            const response = await axios.post("http://localhost:3000/api/interview/analyze-cheat", {
                code: activeFile?.content || "",
                language: ext,
                telemetry,
                events,
                problemStatement,
            })

            const result: AICheatAnalysis = {
                ...response.data,
                lastAnalyzedAt: Date.now(),
            }

            setAiAnalysis(result)
            if (typeof result.cheatScore === "number") {
                setCheatScore(result.cheatScore)
                setRiskLevel(result.riskLevel || (result.cheatScore >= 60 ? "HIGH" : "LOW"))
            }

            toast.success(`Scan Complete: ${result.riskLevel} Risk (${result.cheatScore}% Chance of Cheat)`, {
                id: toastId,
            })
        } catch (error: any) {
            console.error("AI cheat scan error:", error)
            toast.error(error?.response?.data?.message || "Failed to complete AI anti-cheat scan", {
                id: toastId,
            })
        } finally {
            setIsAnalyzing(false)
        }
    }, [isInterviewer, activeFile?.content, activeFile?.name, telemetry, events, problemStatement])

    // 5. Action: Toggle AI Disabled for Room
    const toggleAiDisabled = useCallback(
        (disabled: boolean) => {
            setAiDisabled(disabled)
            socket.emit(SocketEvent.ROOM_SETTINGS_UPDATE, { aiDisabled: disabled })
            toast.success(disabled ? "AI features locked for candidate" : "AI features unlocked for candidate")
        },
        [socket]
    )

    // 6. Action: Clear Events
    const clearEvents = useCallback(() => {
        setEvents([])
        setCheatScore(0)
        setRiskLevel("LOW")
    }, [])

    const recordCandidateEvent = useCallback(
        (event: Omit<ProctorEvent, "id" | "timestamp" | "username">) => {
            socket.emit(SocketEvent.PROCTOR_EVENT, event)
        },
        [socket]
    )

    return (
        <ProctorContext.Provider
            value={{
                isInterviewMode,
                isInterviewer,
                isCandidate,
                aiDisabled,
                cheatScore,
                riskLevel,
                events,
                telemetry,
                aiAnalysis,
                isAnalyzing,
                candidateAwayTime,
                isCandidateWindowFocused,
                isDashboardOpen,
                setIsDashboardOpen,
                triggerAICheatScan,
                toggleAiDisabled,
                clearEvents,
                recordCandidateEvent,
            }}
        >
            {children}
        </ProctorContext.Provider>
    )
}

export default ProctorContext
