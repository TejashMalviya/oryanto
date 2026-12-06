import { useArena } from "@/context/ArenaContext"
import { useNavigate } from "react-router-dom"
import { LuSwords, LuLogOut, LuUsers } from "react-icons/lu"
import { ARENA_STATUS } from "@/types/arena"

const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

const ArenaHeader = () => {
    const { currentArena, remainingTime, players, leaveArena } = useArena()
    const navigate = useNavigate()

    if (!currentArena) return null

    const isTimeLow = remainingTime > 0 && remainingTime <= 60
    const isLive = currentArena.status === ARENA_STATUS.LIVE

    return (
        <div className="h-14 bg-[#FFD426] border-b-2 border-zinc-900 flex items-center justify-between px-4 sm:px-6 shrink-0 z-10 text-zinc-950">
            <div className="flex items-center gap-3">
                <div className="p-1.5 bg-[#881337] border-2 border-zinc-900 rounded-lg text-white shadow-[2px_2px_0px_#18181B]">
                    <LuSwords size={18} />
                </div>
                <div>
                    <h2 className="font-black uppercase tracking-tight text-zinc-950 text-sm md:text-base leading-tight">
                        {currentArena.config.name}
                    </h2>
                    <div className="text-[11px] font-bold text-zinc-800 flex gap-1.5 uppercase">
                        <span>{currentArena.config.difficulty}</span>
                        <span>•</span>
                        <span>{currentArena.config.mode}</span>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-center absolute left-1/2 -translate-x-1/2">
                {isLive && (
                    <div className={`
                        font-mono text-xl md:text-2xl font-black tracking-wider px-5 py-1 rounded-lg bg-[#161618] border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]
                        ${isTimeLow ? 'text-[#FB7185] animate-pulse' : 'text-[#FFD426]'}
                    `}>
                        {formatTime(remainingTime)}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-2 text-zinc-950 bg-[#FFFDF4] px-3 py-1 rounded-full border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
                    <LuUsers size={14} className="text-[#881337]" />
                    <span className="font-black text-xs uppercase">{players.length} Players</span>
                </div>
                
                <button 
                    onClick={() => {
                        if(confirm("Are you sure you want to leave the arena? You will not be able to return.")) {
                            leaveArena()
                            navigate("/arena")
                        }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFDF4] border-2 border-zinc-900 text-zinc-950 hover:bg-[#881337] hover:text-white transition-all text-xs font-black uppercase shadow-[2px_2px_0px_#18181B]"
                >
                    <LuLogOut size={14} />
                    <span className="hidden md:inline">Leave</span>
                </button>
            </div>
        </div>
    )
}

export default ArenaHeader
