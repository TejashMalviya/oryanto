import { ArenaScoring } from "@/types/arena"
import { LuTarget, LuZap, LuCode, LuClock, LuActivity, LuTrophy } from "react-icons/lu"

interface ArenaResultCardProps {
    score: ArenaScoring | null
    rank: number | null
    time: number | null
}

const StatBar = ({ label, icon, value, max = 100 }: { label: string, icon: React.ReactNode, value: number, max?: number }) => (
    <div className="mb-4">
        <div className="flex justify-between items-center mb-1 text-xs font-black uppercase tracking-wide">
            <span className="flex items-center gap-2 text-zinc-700">{icon} {label}</span>
            <span className="text-zinc-950 font-mono">{Math.round(value)}<span className="text-zinc-500 text-[11px]">/{max}</span></span>
        </div>
        <div className="w-full bg-zinc-200 border border-zinc-900 rounded-full h-2.5 overflow-hidden">
            <div 
                className="bg-[#10B981] h-full transition-all duration-1000 ease-out" 
                style={{ width: `${Math.min(100, Math.max(0, (value / max) * 100))}%` }}
            ></div>
        </div>
    </div>
)

const ArenaResultCard = ({ score, rank, time }: ArenaResultCardProps) => {
    if (!score) {
        return (
            <div className="bg-[#FFFDF4] border-2 border-zinc-900 rounded-2xl p-8 shadow-[5px_5px_0px_#18181B] text-center flex flex-col items-center justify-center h-full min-h-[400px]">
                <div className="w-16 h-16 rounded-2xl bg-[#FFD426] border-2 border-zinc-900 flex items-center justify-center mb-4 shadow-[3px_3px_0px_#18181B]">
                    <LuClock size={30} className="text-zinc-950" />
                </div>
                <h3 className="text-xl font-black uppercase text-zinc-950 mb-2">No Submission</h3>
                <p className="text-sm font-medium text-zinc-600">You didn't complete the problem in time.</p>
            </div>
        )
    }

    const formatTime = (secs: number | null) => {
        if (secs === null) return "--:--"
        const m = Math.floor(secs / 60)
        const s = secs % 60
        return `${m}m ${s}s`
    }

    return (
        <div className="bg-[#FFFDF4] border-2 border-zinc-900 rounded-2xl p-6 shadow-[6px_6px_0px_#18181B] relative overflow-hidden h-full text-zinc-950">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none text-zinc-900">
                <LuTrophy size={130} />
            </div>

            <h2 className="text-lg font-black uppercase tracking-tight mb-5 text-zinc-950 border-b-2 border-zinc-900/15 pb-3 relative z-10">
                Your Performance
            </h2>

            <div className="flex justify-between items-center mb-7 relative z-10 bg-[#FFD426] p-4 rounded-xl border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                <div className="text-center">
                    <p className="text-[10px] text-zinc-800 uppercase tracking-wider font-black mb-1">Total Score</p>
                    <p className="text-3xl font-mono font-black text-zinc-950">
                        {Math.round(score.total)}
                    </p>
                </div>
                <div className="w-0.5 h-10 bg-zinc-900/30"></div>
                <div className="text-center">
                    <p className="text-[10px] text-zinc-800 uppercase tracking-wider font-black mb-1">Rank</p>
                    <p className="text-3xl font-mono font-black text-[#881337]">
                        {rank ? `#${rank}` : '-'}
                    </p>
                </div>
                <div className="w-0.5 h-10 bg-zinc-900/30"></div>
                <div className="text-center">
                    <p className="text-[10px] text-zinc-800 uppercase tracking-wider font-black mb-1">Time</p>
                    <p className="text-lg font-mono font-black text-zinc-950 mt-1">
                        {formatTime(time)}
                    </p>
                </div>
            </div>

            <div className="space-y-2 relative z-10">
                <StatBar label="Correctness" icon={<LuTarget />} value={score.correctness} max={40} />
                <StatBar label="Efficiency" icon={<LuActivity />} value={score.efficiency} max={25} />
                <StatBar label="Code Quality" icon={<LuCode />} value={score.codeQuality} max={15} />
                <StatBar label="Runtime" icon={<LuClock />} value={score.runtime} max={10} />
                <StatBar label="Speed" icon={<LuZap />} value={score.speed} max={10} />
            </div>
            
            {(score.timeComplexity || score.spaceComplexity) && (
                <div className="mt-6 grid grid-cols-2 gap-3 relative z-10">
                    {score.timeComplexity && (
                        <div className="bg-white p-3 rounded-lg border-2 border-zinc-900">
                            <p className="text-[10px] font-black uppercase text-zinc-500 mb-1">Time Complexity</p>
                            <p className="font-mono text-sm text-zinc-950 font-black">{score.timeComplexity}</p>
                        </div>
                    )}
                    {score.spaceComplexity && (
                        <div className="bg-white p-3 rounded-lg border-2 border-zinc-900">
                            <p className="text-[10px] font-black uppercase text-zinc-500 mb-1">Space Complexity</p>
                            <p className="font-mono text-sm text-[#881337] font-black">{score.spaceComplexity}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default ArenaResultCard
