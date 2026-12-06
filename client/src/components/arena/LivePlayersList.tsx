import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import { PLAYER_STATUS } from "@/types/arena"
import { LuCode2, LuShieldCheck, LuShieldAlert, LuFileCode2 } from "react-icons/lu"

const getStatusColor = (status: PLAYER_STATUS) => {
    switch (status) {
        case PLAYER_STATUS.NOT_STARTED: return "bg-gray-500"
        case PLAYER_STATUS.CODING: return "bg-primary animate-pulse"
        case PLAYER_STATUS.TESTING: return "bg-yellow-400"
        case PLAYER_STATUS.SUBMITTED: return "bg-blue-400"
        case PLAYER_STATUS.SOLVED: return "bg-green-500"
        default: return "bg-gray-500"
    }
}

const LivePlayersList = () => {
    const { players, leaderboard } = useArena()
    const { currentUser } = useAppContext()

    const myEntry = leaderboard.find(e => e.username === currentUser?.username)
    const myProgress = myEntry?.solutionProgress ?? 0

    return (
        <div className="flex flex-col gap-2.5">
            {players.map(player => {
                const isMe = player.username === currentUser?.username
                const lbEntry = leaderboard.find(e => e.username === player.username)
                const playerProgress = lbEntry?.solutionProgress ?? (player.solutionProgress ?? 0)
                const deltaProgress = playerProgress - myProgress
                const antiCheat = lbEntry?.antiCheat ?? player.antiCheat

                return (
                    <div 
                        key={player.username} 
                        className={`flex flex-col p-3 rounded-xl border-2 border-zinc-900 transition-all shadow-[2px_2px_0px_#18181B] ${
                            isMe ? 'bg-[#FFD426]/40' : 'bg-white'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="relative">
                                    <div className={`w-2.5 h-2.5 rounded-full border border-zinc-900 ${getStatusColor(player.status)}`}></div>
                                </div>
                                <span className="text-xs font-black text-zinc-950 truncate">
                                    {player.username} {isMe && "(You)"}
                                </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                                {antiCheat && (
                                    <span className={`flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded border border-zinc-900 font-black ${
                                        antiCheat.originVerdict === "AI_GENERATED"
                                            ? 'text-white bg-[#881337]'
                                            : antiCheat.trustScore >= 80
                                                ? 'text-emerald-950 bg-[#10B981]/35'
                                                : 'text-zinc-950 bg-[#FFD426]'
                                    }`} title={antiCheat.originReason || `Trust: ${antiCheat.trustScore}%`}>
                                        {antiCheat.trustScore >= 80 && antiCheat.originVerdict !== "AI_GENERATED" ? <LuShieldCheck size={10} /> : <LuShieldAlert size={10} />}
                                        <span>
                                            {antiCheat.originVerdict === "AI_GENERATED"
                                                ? `AI ${antiCheat.aiGeneratedProbability ?? 80}%`
                                                : `${antiCheat.trustScore}%`}
                                        </span>
                                    </span>
                                )}
                                <div className="flex items-center gap-1 text-[9px] text-zinc-800 bg-[#FFFDF4] px-1.5 py-0.5 rounded border border-zinc-900/40">
                                    <LuCode2 size={10} className="text-zinc-900" />
                                </div>
                            </div>
                        </div>

                        {/* Real-time Solution Proximity Progress */}
                        <div className="mt-2 pt-2 border-t border-zinc-900/15">
                            <div className="flex items-center justify-between text-[10px] mb-1">
                                <span className="text-zinc-700 font-bold flex items-center gap-1">
                                    <LuFileCode2 size={10} className="text-zinc-900" />
                                    Solution: <strong className="text-zinc-950 font-mono">{playerProgress}%</strong>
                                </span>

                                {!isMe && myEntry && deltaProgress !== 0 && (
                                    <span className={`text-[9px] font-black px-1.5 rounded border border-zinc-900 ${
                                        deltaProgress > 0 ? 'text-zinc-950 bg-[#FFD426]' : 'text-emerald-950 bg-[#10B981]/35'
                                    }`}>
                                        {deltaProgress > 0 ? `+${deltaProgress}% ahead` : `${Math.abs(deltaProgress)}% behind`}
                                    </span>
                                )}
                            </div>

                            {/* Progress bar towards 100% solution */}
                            <div className="w-full bg-zinc-200 rounded-full h-1.5 overflow-hidden border border-zinc-900">
                                <div 
                                    className={`h-full transition-all duration-500 ${
                                        playerProgress >= 90 ? 'bg-[#10B981]' :
                                        playerProgress >= 50 ? 'bg-[#FFD426]' :
                                        'bg-zinc-700'
                                    }`}
                                    style={{ width: `${Math.max(3, playerProgress)}%` }}
                                ></div>
                            </div>
                        </div>

                        {/* Submissions & Status line */}
                        <div className="flex items-center justify-between mt-1.5 text-[10px] font-bold text-zinc-600">
                            <span>
                                {player.status.replace(/_/g, ' ')}
                            </span>
                            {lbEntry && lbEntry.submissionCount > 0 ? (
                                <span className="text-emerald-800 font-mono font-black">
                                    {lbEntry.testCasesPassed}/{lbEntry.totalTestCases} Tests ({lbEntry.accuracyPercentage}%)
                                </span>
                            ) : (
                                <span className="text-zinc-500 text-[9px]">Drafting code</span>
                            )}
                        </div>
                    </div>
                )
            })}
            
            {players.length === 0 && (
                <div className="text-xs text-zinc-600 font-medium italic p-2">No players connected</div>
            )}
        </div>
    )
}

export default LivePlayersList
