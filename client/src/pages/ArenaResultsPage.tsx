import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import { LuTrophy, LuSwords, LuShieldCheck, LuShieldAlert } from "react-icons/lu"
import ArenaResultCard from "@/components/arena/ArenaResultCard"
import { ArenaFinalResults } from "@/types/arena"

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"

const ArenaResultsPage = () => {
    const { arenaId } = useParams()
    const navigate = useNavigate()
    const { finalResults, leaveArena } = useArena()
    const { currentUser } = useAppContext()
    const [fetchedResults, setFetchedResults] = useState<ArenaFinalResults | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!finalResults && arenaId) {
            setLoading(true)
            fetch(`${BACKEND_URL}/api/arena/${arenaId}/results`)
                .then(res => res.ok ? res.json() : null)
                .then(data => {
                    if (data) {
                        const myEntry = data.leaderboard?.find((e: any) => e.username === (currentUser?.username || localStorage.getItem("arena_username")))
                        setFetchedResults({
                            arenaId,
                            arenaName: data.arenaName || "Arena Battle",
                            leaderboard: data.leaderboard || [],
                            myScore: null,
                            myRank: myEntry?.rank || null,
                            myCompletionTime: myEntry?.completionTime || null,
                            problem: data.problem,
                        })
                    }
                })
                .catch(err => console.error("Error fetching results:", err))
                .finally(() => setLoading(false))
        }
    }, [finalResults, arenaId, currentUser?.username])

    const results = finalResults || fetchedResults

    if (!results) {
        return (
            <div className="min-h-screen bg-graph-paper flex flex-col justify-center items-center text-zinc-950 p-6">
                <div className="bg-[#FFFDF4] border-2 border-zinc-900 rounded-2xl p-8 shadow-[6px_6px_0px_#18181B] text-center max-w-md w-full">
                    <h2 className="text-xl font-black uppercase mb-4">{loading ? "Loading arena results..." : "No results available"}</h2>
                    {loading && <div className="w-10 h-10 border-4 border-zinc-900 border-t-[#FFD426] rounded-full animate-spin mx-auto mb-4"></div>}
                    <button 
                        onClick={() => navigate("/arena")}
                        className="mt-2 bg-[#FFD426] hover:brightness-105 text-zinc-950 px-6 py-2.5 rounded-lg font-black uppercase text-xs transition-all border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]"
                    >
                        Back to Arena
                    </button>
                </div>
            </div>
        )
    }

    const { leaderboard, myScore, myRank, myCompletionTime, arenaName } = results

    return (
        <div className="min-h-screen bg-graph-paper text-zinc-950 overflow-auto">
            <header className="bg-[#FFD426] border-b-2 border-zinc-900 py-8 px-6 text-center">
                <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tight text-zinc-950 mb-2 flex items-center justify-center gap-4">
                    <LuTrophy size={40} className="text-[#881337]" />
                    Arena Results
                    <LuTrophy size={40} className="text-[#881337]" />
                </h1>
                <p className="text-base font-bold text-zinc-800">{arenaName}</p>
            </header>

            <div className="max-w-6xl mx-auto p-6 sm:p-8 flex flex-col gap-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Podium / Leaderboard */}
                    <div className="lg:w-2/3 bg-[#FFFDF4] rounded-2xl p-6 border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B]">
                        <h2 className="text-xl font-black uppercase tracking-tight mb-5 flex items-center gap-2 border-b-2 border-zinc-900/15 pb-3 text-zinc-950">
                            <LuSwords className="text-[#881337]" /> Final Leaderboard
                        </h2>
                        
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="text-zinc-600 border-b-2 border-zinc-900 text-[11px] font-black uppercase tracking-wider">
                                        <th className="py-3 px-3">Rank</th>
                                        <th className="py-3 px-3">Player</th>
                                        <th className="py-3 px-3">Score</th>
                                        <th className="py-3 px-3">Solution Progress</th>
                                        <th className="py-3 px-3">Anti-Cheat Trust</th>
                                        <th className="py-3 px-3">Time</th>
                                        <th className="py-3 px-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaderboard.map((entry) => {
                                        const antiCheat = entry.antiCheat
                                        const isClean = !antiCheat || antiCheat.trustScore >= 85
                                        const progress = entry.solutionProgress ?? 0

                                        return (
                                            <tr key={entry.username} 
                                                className={`border-b border-zinc-900/15 hover:bg-[#FFD426]/20 transition-colors
                                                    ${entry.username === currentUser?.username ? 'bg-[#FFD426]/35' : ''}`}
                                            >
                                                <td className="py-3.5 px-3 font-mono font-black text-zinc-950">
                                                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-md border-2 border-zinc-900 text-xs ${
                                                        entry.rank === 1 ? "bg-[#FFD426]" :
                                                        entry.rank === 2 ? "bg-zinc-200" :
                                                        entry.rank === 3 ? "bg-amber-200" :
                                                        "bg-white"
                                                    }`}>
                                                        #{entry.rank}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-3 font-bold text-sm text-zinc-950">
                                                    {entry.username}
                                                    {entry.username === currentUser?.username && (
                                                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#FFD426] border border-zinc-900 text-[10px] font-black uppercase">You</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-3 font-mono text-[#881337] font-black text-sm">{Math.round(entry.score)}</td>
                                                
                                                {/* Solution Progress Bar & % */}
                                                <td className="py-3.5 px-3 min-w-[140px]">
                                                    <div className="flex items-center justify-between text-xs mb-1">
                                                        <span className="font-mono text-zinc-950 font-black">{progress}%</span>
                                                        <span className="text-[10px] font-bold text-zinc-600">
                                                            {entry.submissionCount > 0 ? `${entry.testCasesPassed}/${entry.totalTestCases} Tests` : 'Draft'}
                                                        </span>
                                                    </div>
                                                    <div className="w-full bg-zinc-200 rounded-full h-2 overflow-hidden border border-zinc-900">
                                                        <div 
                                                            className={`h-full ${
                                                                progress >= 90 ? 'bg-[#10B981]' :
                                                                progress >= 50 ? 'bg-[#FFD426]' :
                                                                'bg-zinc-700'
                                                            }`}
                                                            style={{ width: `${Math.max(5, progress)}%` }}
                                                        ></div>
                                                    </div>
                                                </td>

                                                {/* Anti-Cheat Trust Score */}
                                                <td className="py-3.5 px-3">
                                                    {antiCheat ? (
                                                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded border border-zinc-900 font-black ${
                                                            antiCheat.trustScore >= 85 
                                                                ? 'text-emerald-950 bg-[#10B981]/35' 
                                                                : antiCheat.trustScore >= 60
                                                                ? 'text-zinc-950 bg-[#FFD426]'
                                                                : 'text-white bg-[#881337]'
                                                        }`} title={antiCheat.flags?.join(", ") || "Clean submission"}>
                                                            {isClean ? <LuShieldCheck size={13} /> : <LuShieldAlert size={13} />}
                                                            <span>{antiCheat.trustScore}% Trust</span>
                                                        </span>
                                                    ) : (
                                                        <span className="text-zinc-500 text-xs font-mono">--</span>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-3 font-mono font-bold text-zinc-700 text-xs">
                                                    {entry.completionTime ? `${Math.floor(entry.completionTime / 60)}m ${entry.completionTime % 60}s` : '--'}
                                                </td>
                                                <td className="py-3.5 px-3">
                                                    <span className={`px-2 py-0.5 rounded border border-zinc-900 text-[11px] font-black uppercase
                                                        ${entry.status === 'SOLVED' ? 'bg-[#10B981] text-zinc-950' : 'bg-white text-zinc-700'}`}>
                                                        {entry.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Personal Performance */}
                    <div className="lg:w-1/3">
                        <ArenaResultCard 
                            score={myScore} 
                            rank={myRank}
                            time={myCompletionTime}
                        />
                    </div>
                </div>

                {/* Anti-Cheat & Environment Integrity Audit Cards */}
                <div className="bg-[#FFFDF4] rounded-2xl p-6 border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B]">
                    <h2 className="text-lg font-black uppercase tracking-tight mb-2 flex items-center gap-2 border-b-2 border-zinc-900/15 pb-3 text-zinc-950">
                        <LuShieldCheck className="text-[#10B981]" /> Anti-Cheat & Fair Play Audit
                    </h2>
                    <p className="text-xs font-medium text-zinc-600 mb-4">
                        Comprehensive real-time integrity verification: tab focus tracking, clipboard paste scrutiny, typing velocity (WPM), and hardcoded test pattern analysis.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {leaderboard.map((entry) => {
                            const ac = entry.antiCheat
                            if (!ac) return null
                            return (
                                <div key={entry.username} className="bg-white border-2 border-zinc-900 rounded-xl p-4 space-y-2.5 shadow-[3px_3px_0px_#18181B]">
                                    <div className="flex items-center justify-between border-b border-zinc-900/15 pb-2">
                                        <span className="font-black text-sm text-zinc-950">{entry.username}</span>
                                        <span className={`text-[11px] font-black px-2 py-0.5 rounded border border-zinc-900 ${
                                            ac.trustScore >= 85 ? 'text-emerald-950 bg-[#10B981]/35' :
                                            ac.trustScore >= 60 ? 'text-zinc-950 bg-[#FFD426]' :
                                            'text-white bg-[#881337]'
                                        }`}>
                                            {ac.trustScore}% Trust ({ac.cheatRiskLevel})
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-xs text-zinc-700">
                                        <div>
                                            <span className="text-zinc-500 font-bold block text-[10px] uppercase">Tab Switches</span>
                                            <span className={ac.tabSwitchCount > 2 ? 'text-[#881337] font-black' : 'text-zinc-950 font-bold'}>
                                                {ac.tabSwitchCount} ({ac.timeAwaySeconds}s away)
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-zinc-500 font-bold block text-[10px] uppercase">External Pastes</span>
                                            <span className={ac.largePasteDetected ? 'text-[#881337] font-black' : 'text-zinc-950 font-bold'}>
                                                {ac.pasteCount} {ac.largePasteDetected && '(Large)'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-zinc-500 font-bold block text-[10px] uppercase">Typing Speed</span>
                                            <span className={ac.typingSpeedWpm > 180 ? 'text-[#881337] font-black' : 'text-zinc-950 font-bold'}>
                                                {ac.typingSpeedWpm} WPM
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-zinc-500 font-bold block text-[10px] uppercase">Hardcoded Test Spoof</span>
                                            <span className={ac.hardcodeFlag ? 'text-[#881337] font-black' : 'text-emerald-700 font-black'}>
                                                {ac.hardcodeFlag ? 'Detected' : 'None'}
                                            </span>
                                        </div>
                                    </div>

                                    {ac.flags && ac.flags.length > 0 && (
                                        <div className="pt-2 border-t border-zinc-900/15">
                                            <span className="text-[10px] text-[#881337] font-black uppercase block mb-1">Integrity Flags:</span>
                                            <ul className="list-disc pl-4 text-[11px] font-semibold text-zinc-700 space-y-0.5">
                                                {ac.flags.map((flag, idx) => (
                                                    <li key={idx}>{flag}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div className="flex justify-center mt-2">
                    <button 
                        onClick={() => { leaveArena(); navigate("/arena") }}
                        className="bg-[#FFD426] hover:brightness-105 text-zinc-950 px-8 py-3 rounded-xl font-black uppercase text-xs tracking-wide transition-all shadow-[4px_4px_0px_#18181B] border-2 border-zinc-900"
                    >
                        Back to Arena Home
                    </button>
                </div>
            </div>
        </div>
    )
}

export default ArenaResultsPage
