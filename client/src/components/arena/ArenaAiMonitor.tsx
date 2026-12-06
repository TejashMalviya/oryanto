import { useState, useEffect, useRef } from "react"
import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import {
    LuActivity,
    LuShieldCheck,
    LuShieldAlert,
    LuChevronDown,
    LuChevronUp,
    LuCheckCircle2,
    LuAlertTriangle,
    LuTerminal,
} from "react-icons/lu"

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"

interface AiAnalysisState {
    syntaxStatus: "clean" | "warning" | "error"
    approach: string
    timeComplexity: string
    spaceComplexity: string
    healthScore: number
    solutionProgress?: number
    answerStatus?: "CORRECT_LOGIC" | "PARTIAL_LOGIC" | "WRONG_LOGIC" | "INCOMPLETE"
    answerCheck?: string
    originVerdict?: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED"
    aiProbability?: number
    originReason?: string
    advice: string
    integrity: string
}

const ArenaAiMonitor = () => {
    const { code, selectedLanguage, currentArena, telemetry } = useArena()
    const { currentUser } = useAppContext()
    const [analysis, setAnalysis] = useState<AiAnalysisState>({
        syntaxStatus: "clean",
        approach: "Drafting",
        timeComplexity: "O(1)",
        spaceComplexity: "O(1)",
        healthScore: 100,
        solutionProgress: 0,
        answerStatus: "INCOMPLETE",
        answerCheck: "Waiting for implementation.",
        originVerdict: "SELF_WRITTEN",
        aiProbability: 0,
        originReason: "Clean starter buffer.",
        advice: "Write your solution inside main.",
        integrity: "Self-Written (100% Trust)",
    })
    const [isExpanded, setIsExpanded] = useState(true)
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)
    const telemetryRef = useRef(telemetry)

    useEffect(() => {
        telemetryRef.current = telemetry
    }, [telemetry])

    useEffect(() => {
        if (!code || code.trim().length < 15) return

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current)
        }

        debounceTimerRef.current = setTimeout(async () => {
            try {
                setIsAnalyzing(true)
                const headers: Record<string, string> = { "Content-Type": "application/json" }
                const savedKey = localStorage.getItem("code_buddy_api_key")
                if (savedKey) headers["x-gemini-api-key"] = savedKey

                const username = currentUser?.username || localStorage.getItem("arena_username") || ""
                const res = await fetch(`${BACKEND_URL}/api/arena/ai-monitor`, {
                    method: "POST",
                    headers,
                    body: JSON.stringify({
                        code,
                        language: selectedLanguage,
                        arenaId: currentArena?.id,
                        username,
                        telemetry: telemetryRef.current,
                    }),
                })
                if (res.ok) {
                    const data = await res.json()
                    setAnalysis(data)
                }
            } catch (err) {
                console.error("Live AI monitor error:", err)
            } finally {
                setIsAnalyzing(false)
            }
        }, 1200)

        return () => {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
        }
    }, [code, selectedLanguage, currentArena?.id, currentUser?.username])

    const originColor =
        analysis.originVerdict === "AI_GENERATED"
            ? "text-white bg-[#881337] border-zinc-900"
            : analysis.originVerdict === "MIXED_ASSISTED"
                ? "text-zinc-950 bg-[#FFD426] border-zinc-900"
                : "text-emerald-950 bg-[#10B981]/35 border-zinc-900"

    const answerColor =
        analysis.answerStatus === "CORRECT_LOGIC"
            ? "text-emerald-800"
            : analysis.answerStatus === "WRONG_LOGIC"
                ? "text-[#881337]"
                : analysis.answerStatus === "PARTIAL_LOGIC"
                    ? "text-amber-800"
                    : "text-zinc-600"

    const answerLabel =
        analysis.answerStatus === "CORRECT_LOGIC"
            ? "Logic Correct"
            : analysis.answerStatus === "WRONG_LOGIC"
                ? "Logic Flaw"
                : analysis.answerStatus === "PARTIAL_LOGIC"
                    ? "In Progress"
                    : "Incomplete"

    return (
        <div className="bg-[#FFFDF4] border-b-2 border-zinc-900 px-4 py-2 flex flex-col transition-all duration-200 text-zinc-950">
            {/* Top telemetry bar */}
            <div className="flex items-center justify-between gap-3 text-xs flex-wrap">
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#FFD426] border border-zinc-900 text-zinc-950 font-black uppercase text-[10px] tracking-wide">
                        <LuTerminal size={12} className={isAnalyzing ? "animate-pulse text-[#881337]" : "text-zinc-950"} />
                        <span>Live Judge Monitor</span>
                    </div>

                    <span className="hidden sm:inline-block font-mono font-bold text-[11px] text-zinc-900 bg-white px-2 py-0.5 rounded border border-zinc-900/40">
                        {analysis.approach}
                    </span>

                    <span className={`flex items-center gap-1 text-[11px] font-black ${answerColor}`}>
                        {analysis.answerStatus === "CORRECT_LOGIC" ? (
                            <LuCheckCircle2 size={13} />
                        ) : (
                            <LuAlertTriangle size={13} />
                        )}
                        <span>{answerLabel}</span>
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-white px-2 py-0.5 rounded border border-zinc-900/40 text-[11px]">
                        <LuActivity size={12} className="text-zinc-700" />
                        <span className="text-zinc-600 font-bold">Progress:</span>
                        <span className="font-mono font-black text-zinc-950">
                            {analysis.solutionProgress ?? analysis.healthScore}%
                        </span>
                    </div>

                    {/* AI-Written vs Self-Written Origin Badge */}
                    <div className={`flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded border-2 font-black ${originColor}`}>
                        {analysis.originVerdict === "AI_GENERATED" ? (
                            <LuShieldAlert size={13} />
                        ) : (
                            <LuShieldCheck size={13} />
                        )}
                        <span>{analysis.integrity}</span>
                    </div>

                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="text-zinc-800 hover:text-zinc-950 p-1 rounded border border-zinc-900/20 hover:bg-[#FFD426]/40 transition-colors"
                        title="Toggle Live AI Evaluation"
                    >
                        {isExpanded ? <LuChevronUp size={14} /> : <LuChevronDown size={14} />}
                    </button>
                </div>
            </div>

            {/* Live AI Answer & Origin Breakdown */}
            {isExpanded && (
                <div className="mt-2 pt-2 border-t border-zinc-900/15 grid grid-cols-1 lg:grid-cols-3 gap-2 text-[11px]">
                    <div className="bg-white border border-zinc-900/30 rounded px-2.5 py-1.5 text-zinc-900">
                        <span className="text-zinc-500 font-mono font-black uppercase text-[10px]">AI Answer Check: </span>
                        <span className="font-medium">{analysis.answerCheck || analysis.advice}</span>
                    </div>
                    <div className="bg-white border border-zinc-900/30 rounded px-2.5 py-1.5 text-zinc-900">
                        <span className="text-zinc-500 font-mono font-black uppercase text-[10px]">Origin Audit: </span>
                        <span className="font-medium">{analysis.originReason || analysis.integrity}</span>
                    </div>
                    <div className="bg-[#161618] border border-zinc-900 rounded px-2.5 py-1.5 flex items-center justify-between font-mono text-zinc-400">
                        <span>Time: <strong className="text-[#FFD426]">{analysis.timeComplexity}</strong></span>
                        <span>Space: <strong className="text-white">{analysis.spaceComplexity}</strong></span>
                        <span>Health: <strong className="text-[#10B981]">{analysis.healthScore}%</strong></span>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ArenaAiMonitor
