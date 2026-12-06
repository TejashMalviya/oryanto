import { useState } from "react"
import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import { 
    LuTrophy, 
    LuChevronRight, 
    LuChevronLeft, 
    LuShieldCheck, 
    LuShieldAlert, 
    LuAlertTriangle, 
    LuChevronDown, 
    LuChevronUp,
    LuFileCode2,
} from "react-icons/lu"
import { PLAYER_STATUS } from "@/types/arena"

const getStatusIcon = (status: PLAYER_STATUS) => {
    switch (status) {
        case PLAYER_STATUS.NOT_STARTED: return <span title="Not Started">⚪</span>
        case PLAYER_STATUS.CODING: return <span title="Coding" className="animate-pulse">🟢</span>
        case PLAYER_STATUS.TESTING: return <span title="Running Tests" className="animate-spin inline-block">⚙️</span>
        case PLAYER_STATUS.SUBMITTED: return <span title="Submitted">🔵</span>
        case PLAYER_STATUS.SOLVED: return <span title="Solved!">✅</span>
        default: return "⚪"
    }
}

const getTrustBadge = (antiCheat?: { trustScore: number; cheatRiskLevel: string; flags?: string[]; originVerdict?: string; aiGeneratedProbability?: number }) => {
    if (!antiCheat) return null
    const { trustScore, cheatRiskLevel, originVerdict, aiGeneratedProbability } = antiCheat

    if (originVerdict === "AI_GENERATED" || cheatRiskLevel === "FLAGGED" || trustScore < 40) {
        return (
            <span className="flex items-center gap-1 text-[10px] font-black text-white bg-[#881337] border border-zinc-900 px-1.5 py-0.5 rounded">
                <LuShieldAlert size={11} className="text-[#FFD426]" />
                {originVerdict === "AI_GENERATED" ? `AI Suspected (${aiGeneratedProbability ?? 80}%)` : `Flagged (${trustScore}%)`}
            </span>
        )
    }

    if (cheatRiskLevel === "CLEAN" && trustScore >= 90) {
        return (
            <span className="flex items-center gap-1 text-[10px] font-black text-emerald-950 bg-[#10B981]/35 border border-zinc-900 px-1.5 py-0.5 rounded">
                <LuShieldCheck size={11} className="text-emerald-800" />
                Self-Written ({trustScore}%)
            </span>
        )
    }
    if (cheatRiskLevel === "LOW_RISK" || trustScore >= 70) {
        return (
            <span className="flex items-center gap-1 text-[10px] font-black text-zinc-950 bg-[#FFD426] border border-zinc-900 px-1.5 py-0.5 rounded">
                <LuShieldAlert size={11} className="text-zinc-900" />
                {trustScore}% Trust
            </span>
        )
    }
    return (
        <span className="flex items-center gap-1 text-[10px] font-black text-zinc-950 bg-orange-300 border border-zinc-900 px-1.5 py-0.5 rounded">
            <LuAlertTriangle size={11} className="text-[#881337]" />
            Suspicious ({trustScore}%)
        </span>
    )
}

const LiveLeaderboard = () => {
    const { leaderboard, currentArena } = useArena()
    const { currentUser } = useAppContext()
    const [isOpen, setIsOpen] = useState(false)
    const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null)

    if (!currentArena) return null

    const myEntry = leaderboard.find(e => e.username === currentUser?.username)
    const myProgress = myEntry?.solutionProgress ?? 0

    return (
        <div 
            className={`fixed top-20 right-0 h-[calc(100vh-6rem)] bg-[#FFFDF4] border-l-2 border-y-2 border-zinc-900 rounded-l-xl shadow-[-6px_6px_0px_#18181B] transition-transform duration-300 z-40 flex text-zinc-950 ${isOpen ? 'translate-x-0' : 'translate-x-[calc(100%-2.5rem)]'}`}
        >
            {/* Toggle Button */}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="w-10 bg-[#FFD426] hover:brightness-105 flex flex-col items-center justify-center rounded-l-xl border-r-2 border-zinc-900 transition-colors text-zinc-950"
                title="Toggle Live Standings & Anti-Cheat Analysis"
            >
                {isOpen ? <LuChevronRight size={22} /> : <LuChevronLeft size={22} />}
                {!isOpen && (
                    <div className="writing-vertical-lr rotate-180 mt-8 font-black tracking-widest text-xs text-zinc-950 flex items-center gap-2">
                        <LuTrophy className="rotate-90 text-[#881337]" />
                        LEADERBOARD
                    </div>
                )}
            </button>

            {/* Content */}
            <div className="w-88 flex flex-col h-full bg-graph-paper">
                <div className="p-4 border-b-2 border-zinc-900 flex items-center justify-between bg-[#FFFDF4]">
                    <div className="flex items-center gap-2">
                        <LuTrophy className="text-[#881337]" size={20} />
                        <div>
                            <h3 className="font-black uppercase text-zinc-950 tracking-tight text-sm">Live Standings</h3>
                            <p className="text-[10px] font-bold text-zinc-600">Real-time Solution Proximity & Anti-Cheat</p>
                        </div>
                    </div>
                </div>
                
                <div className="flex-grow overflow-auto p-2.5 space-y-2.5">
                    {leaderboard.length === 0 ? (
                        <div className="text-center text-zinc-600 font-medium mt-10 p-4 text-xs">
                            Waiting for ranking updates...
                        </div>
                    ) : (
                        leaderboard.map((entry) => {
                            const isMe = entry.username === currentUser?.username
                            const playerProgress = entry.solutionProgress ?? 0
                            const deltaProgress = playerProgress - myProgress
                            const isExpanded = expandedPlayer === entry.username

                            return (
                                <div 
                                    key={entry.username}
                                    className={`
                                        flex flex-col p-3 rounded-xl border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] transition-all
                                        ${isMe ? 'bg-[#FFD426]/35' : 'bg-white'}
                                    `}
                                >
                                    {/* Top Row: Rank, Username, Score, Status */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 truncate">
                                            <div className={`
                                                w-5 h-5 rounded border border-zinc-900 flex items-center justify-center text-[11px] font-black shrink-0
                                                ${entry.rank === 1 ? 'bg-[#FFD426] text-zinc-950' : 
                                                  entry.rank === 2 ? 'bg-zinc-200 text-zinc-950' :
                                                  entry.rank === 3 ? 'bg-amber-200 text-zinc-950' : 
                                                  'bg-[#FFFDF4] text-zinc-800'}
                                            `}>
                                                {entry.rank}
                                            </div>
                                            <span className={`font-black text-xs truncate ${isMe ? 'text-[#881337]' : 'text-zinc-950'}`}>
                                                {entry.username} {isMe && "(You)"}
                                            </span>
                                        </div>
                                        
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="font-mono text-xs font-black text-zinc-950">{Math.round(entry.score)} pts</span>
                                            {getStatusIcon(entry.status)}
                                        </div>
                                    </div>

                                    {/* Real-time Solution Proximity (how close to 100% correctness) */}
                                    <div className="mt-2.5 pt-2 border-t border-zinc-900/15">
                                        <div className="flex items-center justify-between text-[11px] mb-1">
                                            <div className="flex items-center gap-1.5 text-zinc-700 font-bold">
                                                <LuFileCode2 size={12} className="text-zinc-900" />
                                                <span>Solution Progress:</span>
                                                <span className="font-black text-zinc-950 font-mono">{playerProgress}%</span>
                                            </div>

                                            {!isMe && myEntry ? (
                                                <div>
                                                    {deltaProgress > 0 ? (
                                                        <span className="text-zinc-950 bg-[#FFD426] border border-zinc-900 px-1.5 py-0.5 rounded font-black text-[10px]">
                                                            +{deltaProgress}% ahead
                                                        </span>
                                                    ) : deltaProgress < 0 ? (
                                                        <span className="text-emerald-950 bg-[#10B981]/35 border border-zinc-900 px-1.5 py-0.5 rounded font-black text-[10px]">
                                                            {Math.abs(deltaProgress)}% behind
                                                        </span>
                                                    ) : (
                                                        <span className="text-zinc-600 font-mono text-[10px] font-bold">
                                                            Tied
                                                        </span>
                                                    )}
                                                </div>
                                            ) : isMe ? (
                                                <span className="text-[#881337] text-[10px] font-black uppercase">Your Solution</span>
                                            ) : null}
                                        </div>

                                        {/* Proximity progress bar towards 100% correctness */}
                                        <div className="w-full bg-zinc-200 rounded-full h-1.5 overflow-hidden border border-zinc-900">
                                            <div 
                                                className={`h-full transition-all duration-500 ${
                                                    playerProgress >= 90 ? 'bg-[#10B981]' :
                                                    playerProgress >= 50 ? 'bg-[#FFD426]' :
                                                    'bg-zinc-700'
                                                }`}
                                                style={{ width: `${Math.max(4, playerProgress)}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Test cases passed if submitted */}
                                    {entry.submissionCount > 0 && (
                                        <div className="flex items-center justify-between text-[10px] text-zinc-700 font-bold mt-1.5">
                                            <span>Submitted Tests:</span>
                                            <span className="font-mono text-emerald-800 font-black">
                                                {entry.testCasesPassed}/{entry.totalTestCases} Passed ({entry.accuracyPercentage}%)
                                            </span>
                                        </div>
                                    )}

                                    {/* Code Quality & Algorithmic Complexity Metrics */}
                                    {entry.codeQuality !== undefined && (
                                        <div className="mt-2 pt-2 border-t border-zinc-900/15 space-y-1">
                                            <div className="flex items-center justify-between text-[10px]">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-zinc-700 font-black">Quality:</span>
                                                    <span className="font-mono font-bold text-zinc-950">{entry.codeQuality}/35</span>
                                                </div>
                                                {entry.efficiency !== undefined && (
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-zinc-700 font-black">Eff:</span>
                                                        <span className="font-mono font-bold text-zinc-950">{entry.efficiency}/35</span>
                                                    </div>
                                                )}
                                                {entry.timeComplexity && (
                                                    <span className="px-1.5 py-0.5 rounded bg-[#161618] text-[#FFD426] font-mono text-[10px] border border-zinc-900">
                                                        {entry.timeComplexity}
                                                    </span>
                                                )}
                                            </div>
                                            {entry.approach && (
                                                <div className="text-[10px] text-zinc-700 truncate">
                                                    <span className="text-[#881337] font-black">Approach: </span>
                                                    <span className="font-semibold">{entry.approach}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Anti-cheat audit badge & toggle */}
                                    <div className="mt-2 pt-1.5 border-t border-zinc-900/15 flex items-center justify-between">
                                        <div className="flex items-center gap-1.5">
                                            {getTrustBadge(entry.antiCheat)}
                                        </div>

                                        <button 
                                            onClick={() => setExpandedPlayer(isExpanded ? null : entry.username)}
                                            className="text-[10px] font-black uppercase text-zinc-900 hover:bg-[#FFD426] flex items-center gap-1 py-0.5 px-2 rounded bg-[#FFFDF4] border border-zinc-900 transition-colors"
                                        >
                                            <span>Audit</span>
                                            {isExpanded ? <LuChevronUp size={11} /> : <LuChevronDown size={11} />}
                                        </button>
                                    </div>

                                    {/* Expanded Anti-Cheat Telemetry Details */}
                                    {isExpanded && entry.antiCheat && (
                                        <div className="mt-2 p-2.5 bg-[#FFFDF4] rounded-lg border-2 border-zinc-900 text-[10px] space-y-1.5 text-zinc-800">
                                            <div className="flex items-center justify-between border-b border-zinc-900/15 pb-1">
                                                <span className="text-zinc-600 font-black uppercase tracking-wider text-[9px]">Integrity Audit Log</span>
                                                <span className={`font-black ${entry.antiCheat.trustScore >= 80 ? 'text-emerald-800' : 'text-[#881337]'}`}>
                                                    Trust Index: {entry.antiCheat.trustScore}/100
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-2 gap-1.5 pt-0.5 font-bold">
                                                <div>
                                                    <span className="text-zinc-500">Pastes: </span>
                                                    <span className={entry.antiCheat.largePasteDetected ? 'text-[#881337] font-black' : 'text-zinc-950'}>
                                                        {entry.antiCheat.pasteCount} {entry.antiCheat.largePasteDetected && '(Large)'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="text-zinc-500">Tab Switches: </span>
                                                    <span className={entry.antiCheat.tabSwitchCount > 2 ? 'text-[#881337] font-black' : 'text-zinc-950'}>
                                                        {entry.antiCheat.tabSwitchCount}
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="text-zinc-500">Away Time: </span>
                                                    <span className="text-zinc-950">{entry.antiCheat.timeAwaySeconds}s</span>
                                                </div>
                                                <div>
                                                    <span className="text-zinc-500">Typing WPM: </span>
                                                    <span className={entry.antiCheat.typingSpeedWpm > 175 ? 'text-[#881337] font-black' : 'text-zinc-950'}>
                                                        {entry.antiCheat.typingSpeedWpm} WPM
                                                    </span>
                                                </div>
                                            </div>

                                            {entry.antiCheat.flags && entry.antiCheat.flags.length > 0 && (
                                                <div className="mt-1.5 pt-1 border-t border-zinc-900/15">
                                                    <span className="text-[#881337] font-black block mb-0.5">Flags Detected:</span>
                                                    <ul className="list-disc pl-3 text-[9px] font-semibold text-zinc-700 space-y-0.5">
                                                        {entry.antiCheat.flags.map((flag, i) => (
                                                            <li key={i}>{flag}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}

export default LiveLeaderboard
