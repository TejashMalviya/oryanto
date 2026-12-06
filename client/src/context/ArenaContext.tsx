import {
    ArenaConfig,
    ArenaPlayer,
    ArenaLeaderboardEntry,
    ArenaProblem,
    ArenaListItem,
    ArenaFinalResults,
    ArenaSubmissionResult,
    TestResult,
    IArenaContext,
    ARENA_STATUS,
    PLAYER_STATUS,
    PlayerTelemetry,
} from "@/types/arena"
import { SocketEvent } from "@/types/socket"
import {
    ReactNode,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react"
import { toast } from "react-hot-toast"
import { useSocket } from "./SocketContext"
import { useAppContext } from "./AppContext"

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"

const ArenaContext = createContext<IArenaContext | null>(null)

export const useArena = (): IArenaContext => {
    const context = useContext(ArenaContext)
    if (!context) {
        throw new Error("useArena must be used within an ArenaContextProvider")
    }
    return context
}

const ArenaContextProvider = ({ children }: { children: ReactNode }) => {
    const { socket } = useSocket()
    const { currentUser } = useAppContext()

    // Arena list
    const [arenaList, setArenaList] = useState<ArenaListItem[]>([])

    // Current arena state
    const [currentArena, setCurrentArena] = useState<{
        id: string
        config: ArenaConfig
        status: ARENA_STATUS
        creatorUsername: string
    } | null>(null)

    // Players in current arena
    const [players, setPlayers] = useState<ArenaPlayer[]>([])

    // Leaderboard
    const [leaderboard, setLeaderboard] = useState<ArenaLeaderboardEntry[]>([])

    // Problem
    const [problem, setProblem] = useState<ArenaProblem | null>(null)

    // Timer
    const [remainingTime, setRemainingTime] = useState<number>(0)
    const timerRef = useRef<NodeJS.Timeout | null>(null)

    // Player status
    const [playerStatus, setPlayerStatus] = useState<PLAYER_STATUS>(PLAYER_STATUS.NOT_STARTED)

    // Countdown
    const [countdown, setCountdown] = useState<number | null>(null)

    // Final results
    const [finalResults, setFinalResults] = useState<ArenaFinalResults | null>(null)

    // Code editor state
    const [code, setCode] = useState<string>("")
    const [selectedLanguage, setSelectedLanguage] = useState<string>("javascript")

    // Test results
    const [testResults, setTestResults] = useState<TestResult[]>([])
    const [submissionResult, setSubmissionResult] = useState<ArenaSubmissionResult | null>(null)
    const [customInput, setCustomInput] = useState<string>("")
    const [customOutput, setCustomOutput] = useState<{ stdout: string; stderr: string; executionTime: number; code: number | null } | null>(null)

    // Loading states
    const [isRunning, setIsRunning] = useState<boolean>(false)
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
    const runTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const submitTimeoutRef = useRef<NodeJS.Timeout | null>(null)

    // ========================================
    // Actions
    // ========================================

    const fetchArenaList = useCallback(async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/arena/list`)
            if (res.ok) {
                const data = await res.json()
                setArenaList(data)
            }
        } catch (error) {
            console.error("Failed to fetch arena list:", error)
        }
    }, [])

    const createArena = useCallback((config: ArenaConfig, customUsername?: string) => {
        const username = (customUsername || currentUser.username || localStorage.getItem("arena_username") || "").trim()
        if (!username) {
            toast.error("Please enter a username")
            return
        }
        socket.emit(SocketEvent.ARENA_CREATE, {
            config,
            username,
        })
    }, [socket, currentUser.username])

    const joinArena = useCallback((arenaId: string, username: string) => {
        socket.emit(SocketEvent.ARENA_JOIN, { arenaId, username })
    }, [socket])

    const reconnectArena = useCallback((arenaId: string, username: string) => {
        socket.emit(SocketEvent.ARENA_PLAYER_RECONNECT, { arenaId, username })
    }, [socket])

    const leaveArena = useCallback(() => {
        if (currentArena) {
            socket.emit(SocketEvent.ARENA_LEAVE, { arenaId: currentArena.id })
        }
        // Reset local state
        setCurrentArena(null)
        setPlayers([])
        setLeaderboard([])
        setProblem(null)
        setRemainingTime(0)
        setCountdown(null)
        setFinalResults(null)
        setCode("")
        setTestResults([])
        setSubmissionResult(null)
        setPlayerStatus(PLAYER_STATUS.NOT_STARTED)
        if (timerRef.current) {
            clearInterval(timerRef.current)
            timerRef.current = null
        }
    }, [currentArena, socket])

    const startArena = useCallback(() => {
        if (currentArena) {
            socket.emit(SocketEvent.ARENA_START, { arenaId: currentArena.id })
        }
    }, [currentArena, socket])

    const [telemetry, setTelemetry] = useState<PlayerTelemetry>({})
    const latestTelemetryRef = useRef<PlayerTelemetry>({})
    const currentArenaRef = useRef(currentArena)
    const problemRef = useRef(problem)
    const submissionResultRef = useRef(submissionResult)
    const selectedLanguageRef = useRef(selectedLanguage)

    useEffect(() => { currentArenaRef.current = currentArena }, [currentArena])
    useEffect(() => { problemRef.current = problem }, [problem])
    useEffect(() => { submissionResultRef.current = submissionResult }, [submissionResult])
    useEffect(() => { selectedLanguageRef.current = selectedLanguage }, [selectedLanguage])

    const updatePlayerStatus = useCallback((status: PLAYER_STATUS, currentCode?: string, nextTelemetry?: PlayerTelemetry) => {
        if (nextTelemetry) {
            const merged: PlayerTelemetry = {
                ...latestTelemetryRef.current,
                ...nextTelemetry,
                pasteCount: Math.max(nextTelemetry.pasteCount || 0, latestTelemetryRef.current.pasteCount || 0),
                tabSwitchCount: Math.max(nextTelemetry.tabSwitchCount || 0, latestTelemetryRef.current.tabSwitchCount || 0),
                largePasteDetected: Boolean(nextTelemetry.largePasteDetected || latestTelemetryRef.current.largePasteDetected),
                timeAwaySeconds: Math.max(nextTelemetry.timeAwaySeconds || 0, latestTelemetryRef.current.timeAwaySeconds || 0),
                wpm: Math.max(nextTelemetry.wpm || 0, latestTelemetryRef.current.wpm || 0),
            }
            latestTelemetryRef.current = merged
            setTelemetry(merged)
        }
        if (currentArena) {
            setPlayerStatus(status)
            socket.emit(SocketEvent.ARENA_PLAYER_STATUS, {
                arenaId: currentArena.id,
                status,
                code: currentCode !== undefined ? currentCode : code,
                language: selectedLanguage,
                telemetry: nextTelemetry || latestTelemetryRef.current,
            })
        }
    }, [currentArena, socket, code, selectedLanguage])

    const runTests = useCallback((customInputParam?: string) => {
        if (!currentArena) return
        if (!code || !code.trim()) {
            toast.error("Write some code before running tests.")
            return
        }
        setIsRunning(true)
        setSubmissionResult(null)
        setTestResults([])
        setCustomOutput(null)
        const inputToSend = typeof customInputParam === "string" ? customInputParam : undefined
        socket.emit(SocketEvent.ARENA_RUN_CODE, {
            arenaId: currentArena.id,
            code,
            language: selectedLanguage,
            customInput: inputToSend,
        })
        if (runTimeoutRef.current) clearTimeout(runTimeoutRef.current)
        runTimeoutRef.current = setTimeout(() => {
            setIsRunning(false)
            toast.error("Test run timed out. Please try again.")
        }, 30000)
    }, [currentArena, socket, code, selectedLanguage])

    const submitSolution = useCallback((submitTelemetry?: PlayerTelemetry) => {
        if (!currentArena) return
        if (!code || !code.trim()) {
            toast.error("Write your solution before submitting.")
            return
        }
        setIsSubmitting(true)
        setSubmissionResult(null)
        const telem = submitTelemetry ? { ...latestTelemetryRef.current, ...submitTelemetry } : latestTelemetryRef.current
        socket.emit(SocketEvent.ARENA_SUBMIT, {
            arenaId: currentArena.id,
            code,
            language: selectedLanguage,
            telemetry: telem,
        })
        if (submitTimeoutRef.current) clearTimeout(submitTimeoutRef.current)
        submitTimeoutRef.current = setTimeout(() => {
            setIsSubmitting(false)
            toast.error("Submission timed out. Please try again.")
        }, 60000)
    }, [currentArena, socket, code, selectedLanguage])

    // ========================================
    // Local countdown timer (1 second tick)
    // ========================================
    useEffect(() => {
        if (currentArena?.status === ARENA_STATUS.LIVE && remainingTime > 0) {
            timerRef.current = setInterval(() => {
                setRemainingTime(prev => {
                    if (prev <= 1) {
                        if (timerRef.current) clearInterval(timerRef.current)
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)

            return () => {
                if (timerRef.current) {
                    clearInterval(timerRef.current)
                    timerRef.current = null
                }
            }
        }
    }, [currentArena?.status, remainingTime > 0]) // eslint-disable-line react-hooks/exhaustive-deps

    // ========================================
    // Socket Event Listeners
    // ========================================
    useEffect(() => {
        // Arena list updates
        const handleListUpdate = (list: ArenaListItem[]) => {
            setArenaList(list)
        }

        // Arena created response (for the creator)
        const handleArenaCreated = ({ arenaId, arena }: { arenaId: string; arena: any }) => {
            setCurrentArena({
                id: arenaId,
                config: arena.config,
                status: arena.status,
                creatorUsername: arena.creatorUsername,
            })
            setPlayers(arena.players || [])
            toast.success("Arena created!")
        }

        // Arena join response (for the joiner)
        const handleArenaJoined = ({ arenaId, arena }: { arenaId: string; arena: any }) => {
            setCurrentArena({
                id: arenaId,
                config: arena.config,
                status: arena.status,
                creatorUsername: arena.creatorUsername,
            })
            setPlayers(arena.players || [])
            toast.success("Joined arena!")
        }

        // Player joined
        const handlePlayerJoined = ({ player, players: updatedPlayers }: { player: ArenaPlayer; players: ArenaPlayer[] }) => {
            setPlayers(updatedPlayers)
            if (player.username !== currentUser.username) {
                toast.success(`${player.username} joined the arena`)
            }
        }

        // Player left
        const handlePlayerLeft = ({ players: updatedPlayers }: { socketId: string; players: ArenaPlayer[] }) => {
            setPlayers(updatedPlayers)
        }

        // Countdown
        const handleCountdown = ({ value }: { value: number }) => {
            setCountdown(value)
            if (value === 0) {
                setTimeout(() => setCountdown(null), 1000)
            }
        }

        // Arena start
        const handleArenaStart = ({ endsAt, problem: arenaProblem, players: updatedPlayers, code: restoredCode, language: restoredLang }: {
            startedAt?: number
            endsAt: number
            problem: ArenaProblem
            players: ArenaPlayer[]
            code?: string
            language?: string
        }) => {
            setCurrentArena(prev => prev ? { ...prev, status: ARENA_STATUS.LIVE } : prev)
            setProblem(arenaProblem)
            setPlayers(updatedPlayers)
            setPlayerStatus(PLAYER_STATUS.CODING)
            const remaining = Math.max(0, Math.floor((endsAt - Date.now()) / 1000))
            setRemainingTime(remaining)

            // If code was restored, use it! Otherwise use starter code
            if (restoredCode) {
                setCode(restoredCode)
                if (restoredLang) setSelectedLanguage(restoredLang)
            } else if (arenaProblem?.starterCode?.[selectedLanguageRef.current]) {
                setCode(arenaProblem.starterCode[selectedLanguageRef.current])
            } else if (arenaProblem?.starterCode?.javascript) {
                setCode(arenaProblem.starterCode.javascript)
                setSelectedLanguage("javascript")
            }
        }

        // Player status update
        const handlePlayerStatus = ({ players: updatedPlayers }: { players: ArenaPlayer[] }) => {
            setPlayers(updatedPlayers)
        }

        // Run result
        const handleRunResult = ({ results, customOutput: cOut }: { results: TestResult[]; customOutput?: any }) => {
            if (runTimeoutRef.current) clearTimeout(runTimeoutRef.current)
            setTestResults(results)
            if (cOut) {
                setCustomOutput(cOut)
            }
            setIsRunning(false)
            if (cOut) {
                if (cOut.code === 0) {
                    toast.success(`Custom input executed (${cOut.executionTime}ms)`)
                } else {
                    toast.error(`Execution error (${cOut.executionTime}ms)`)
                }
            } else {
                const passed = results.filter(r => r.passed).length
                const total = results.length
                if (passed === total) {
                    toast.success(`All ${total} test cases passed!`)
                } else {
                    toast.error(`${passed}/${total} test cases passed`)
                }
            }
        }

        // Submission result
        const handleSubmissionResult = ({ submission, details }: { submission: ArenaSubmissionResult; details: TestResult[] }) => {
            if (submitTimeoutRef.current) clearTimeout(submitTimeoutRef.current)
            setSubmissionResult(submission)
            setTestResults(details)
            setIsSubmitting(false)

            if (submission.verdict === "ACCEPTED") {
                toast.success(`ACCEPTED — Score: ${Math.round(submission.scoring?.total || 0)}`)
                setPlayerStatus(PLAYER_STATUS.SOLVED)
            } else {
                toast.error(`${submission.verdict} — ${submission.testCasesPassed}/${submission.totalTestCases} passed`)
                setPlayerStatus(PLAYER_STATUS.CODING)
            }
        }

        // Leaderboard update
        const handleLeaderboardUpdate = ({ leaderboard: lb }: { leaderboard: ArenaLeaderboardEntry[] }) => {
            setLeaderboard(lb)
        }

        // Time sync
        const handleTimeSync = ({ remainingSeconds }: { remainingSeconds: number }) => {
            setRemainingTime(remainingSeconds)
        }

        // Arena end
        const handleArenaEnd = ({ leaderboard: lb }: { leaderboard: ArenaLeaderboardEntry[] }) => {
            setCurrentArena(prev => prev ? { ...prev, status: ARENA_STATUS.FINISHED } : prev)
            setLeaderboard(lb)

            const activeArena = currentArenaRef.current
            const activeProblem = problemRef.current
            const activeSub = submissionResultRef.current
            const myEntry = lb.find(e => e.username === currentUser.username)
            setFinalResults({
                arenaId: activeArena?.id || "",
                arenaName: activeArena?.config.name || "",
                leaderboard: lb,
                myScore: activeSub?.scoring || null,
                myRank: myEntry?.rank || null,
                myCompletionTime: myEntry?.completionTime || null,
                problem: activeProblem!,
            })

            toast.success("Arena finished")
        }

        // Error
        const handleError = ({ message }: { message: string }) => {
            if (runTimeoutRef.current) clearTimeout(runTimeoutRef.current)
            if (submitTimeoutRef.current) clearTimeout(submitTimeoutRef.current)
            toast.error(message || "Arena error")
            setIsRunning(false)
            setIsSubmitting(false)
            setPlayerStatus(PLAYER_STATUS.CODING)
        }

        socket.on(SocketEvent.ARENA_LIST_UPDATE, handleListUpdate)
        socket.on(SocketEvent.ARENA_CREATE, handleArenaCreated)
        socket.on(SocketEvent.ARENA_JOIN, handleArenaJoined)
        socket.on(SocketEvent.ARENA_PLAYER_JOINED, handlePlayerJoined)
        socket.on(SocketEvent.ARENA_PLAYER_LEFT, handlePlayerLeft)
        socket.on(SocketEvent.ARENA_COUNTDOWN, handleCountdown)
        socket.on(SocketEvent.ARENA_START, handleArenaStart)
        socket.on(SocketEvent.ARENA_PLAYER_STATUS, handlePlayerStatus)
        socket.on(SocketEvent.ARENA_RUN_RESULT, handleRunResult)
        socket.on(SocketEvent.ARENA_SUBMISSION_RESULT, handleSubmissionResult)
        socket.on(SocketEvent.ARENA_LEADERBOARD_UPDATE, handleLeaderboardUpdate)
        socket.on(SocketEvent.ARENA_TIME_SYNC, handleTimeSync)
        socket.on(SocketEvent.ARENA_END, handleArenaEnd)
        socket.on(SocketEvent.ARENA_ERROR, handleError)

        return () => {
            socket.off(SocketEvent.ARENA_LIST_UPDATE, handleListUpdate)
            socket.off(SocketEvent.ARENA_CREATE, handleArenaCreated)
            socket.off(SocketEvent.ARENA_JOIN, handleArenaJoined)
            socket.off(SocketEvent.ARENA_PLAYER_JOINED, handlePlayerJoined)
            socket.off(SocketEvent.ARENA_PLAYER_LEFT, handlePlayerLeft)
            socket.off(SocketEvent.ARENA_COUNTDOWN, handleCountdown)
            socket.off(SocketEvent.ARENA_START, handleArenaStart)
            socket.off(SocketEvent.ARENA_PLAYER_STATUS, handlePlayerStatus)
            socket.off(SocketEvent.ARENA_RUN_RESULT, handleRunResult)
            socket.off(SocketEvent.ARENA_SUBMISSION_RESULT, handleSubmissionResult)
            socket.off(SocketEvent.ARENA_LEADERBOARD_UPDATE, handleLeaderboardUpdate)
            socket.off(SocketEvent.ARENA_TIME_SYNC, handleTimeSync)
            socket.off(SocketEvent.ARENA_END, handleArenaEnd)
            socket.off(SocketEvent.ARENA_ERROR, handleError)
        }
    }, [socket, currentUser.username])

    return (
        <ArenaContext.Provider
            value={{
                arenaList,
                currentArena,
                players,
                leaderboard,
                problem,
                remainingTime,
                playerStatus,
                countdown,
                finalResults,
                code,
                selectedLanguage,
                testResults,
                submissionResult,
                isRunning,
                isSubmitting,
                customInput,
                setCustomInput,
                customOutput,
                telemetry,
                setCode,
                setSelectedLanguage,
                fetchArenaList,
                createArena,
                joinArena,
                reconnectArena,
                leaveArena,
                startArena,
                updatePlayerStatus,
                runTests,
                submitSolution,
            }}
        >
            {children}
        </ArenaContext.Provider>
    )
}

export { ArenaContextProvider }
export default ArenaContext
