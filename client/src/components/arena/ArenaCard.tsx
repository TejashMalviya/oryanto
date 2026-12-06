import { ArenaListItem, ARENA_STATUS, ARENA_DIFFICULTY } from "@/types/arena"
import { useNavigate } from "react-router-dom"
import { LuUsers, LuClock, LuSwords } from "react-icons/lu"

interface ArenaCardProps {
    arena: ArenaListItem
}

const getDifficultyColor = (diff: ARENA_DIFFICULTY) => {
    switch (diff) {
        case ARENA_DIFFICULTY.EASY: return "text-emerald-950 bg-[#10B981]/30 border-zinc-900"
        case ARENA_DIFFICULTY.MEDIUM: return "text-zinc-950 bg-[#FFD426]/60 border-zinc-900"
        case ARENA_DIFFICULTY.HARD: return "text-white bg-[#881337] border-zinc-900"
        case ARENA_DIFFICULTY.MIXED: return "text-zinc-950 bg-[#FDE68A] border-zinc-900"
        default: return "text-zinc-800 bg-zinc-200 border-zinc-900"
    }
}

const getStatusColor = (status: ARENA_STATUS) => {
    switch (status) {
        case ARENA_STATUS.WAITING: return "bg-[#10B981]"
        case ARENA_STATUS.STARTING: return "bg-[#FFD426]"
        case ARENA_STATUS.LIVE: return "bg-[#D81B60]"
        case ARENA_STATUS.FINISHED: return "bg-zinc-500"
        default: return "bg-zinc-500"
    }
}

const ArenaCard = ({ arena }: ArenaCardProps) => {
    const navigate = useNavigate()
    
    const isFull = arena.playerCount >= arena.maxPlayers
    const canJoin = arena.status === ARENA_STATUS.WAITING && !isFull

    return (
        <div className="bg-[#FFFDF4] border-2 border-zinc-900 rounded-xl p-5 shadow-[5px_5px_0px_#18181B] hover:translate-y-[-2px] hover:shadow-[7px_7px_0px_#18181B] transition-all duration-200 flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
                <h3 className="font-black text-lg text-zinc-950 truncate pr-2">{arena.name}</h3>
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white border-2 border-zinc-900 rounded text-[11px] font-black uppercase text-zinc-950 whitespace-nowrap">
                    <div className={`w-2 h-2 rounded-full border border-zinc-900 ${getStatusColor(arena.status)}`}></div>
                    {arena.status}
                </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
                <span className={`text-xs px-2.5 py-0.5 rounded border-2 ${getDifficultyColor(arena.difficulty)} font-black uppercase`}>
                    {arena.difficulty}
                </span>
                {arena.topic && (
                    <span className="text-xs px-2.5 py-0.5 rounded border-2 border-zinc-900 bg-white text-zinc-900 font-bold">
                        {arena.topic}
                    </span>
                )}
                <span className="text-xs px-2.5 py-0.5 rounded border-2 border-zinc-900 bg-white text-zinc-900 font-bold flex items-center gap-1">
                    <LuClock size={12} /> {arena.durationMinutes}m
                </span>
            </div>

            <div className="mt-auto mb-5">
                <div className="flex justify-between text-xs font-bold text-zinc-700 mb-1.5 uppercase tracking-wide">
                    <span className="flex items-center gap-1"><LuUsers size={14} /> Players</span>
                    <span className="font-mono font-black text-zinc-950">{arena.playerCount} / {arena.maxPlayers}</span>
                </div>
                <div className="w-full bg-zinc-200 border-2 border-zinc-900 rounded-full h-2.5 overflow-hidden">
                    <div 
                        className={`h-full ${isFull ? 'bg-[#881337]' : 'bg-[#10B981]'}`} 
                        style={{ width: `${(arena.playerCount / arena.maxPlayers) * 100}%` }}
                    ></div>
                </div>
            </div>

            <button 
                onClick={() => navigate(`/arena/${arena.id}/lobby`)}
                disabled={!canJoin}
                className={`w-full py-2.5 rounded-lg font-black text-sm uppercase tracking-wide flex justify-center items-center gap-2 transition-all border-2 border-zinc-900
                    ${canJoin 
                        ? 'bg-[#881337] text-white shadow-[3px_3px_0px_#18181B] hover:bg-[#9F1239]' 
                        : 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                    }`}
            >
                {isFull && arena.status === ARENA_STATUS.WAITING ? "Arena Full" : 
                 arena.status === ARENA_STATUS.LIVE ? "In Progress" : 
                 <><LuSwords /> Join Arena</>}
            </button>
        </div>
    )
}

export default ArenaCard
