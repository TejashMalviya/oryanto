import { useArena } from "@/context/ArenaContext"
import { LuPlay, LuSend } from "react-icons/lu"
import { ARENA_STATUS } from "@/types/arena"

const ArenaActionBar = () => {
    const { runTests, submitSolution, isRunning, isSubmitting, currentArena } = useArena()

    const isLive = currentArena?.status === ARENA_STATUS.LIVE
    const isBusy = isRunning || isSubmitting

    return (
        <div className="h-16 bg-[#FFFDF4] border-t-2 border-zinc-900 flex items-center justify-end px-6 shrink-0 gap-3 z-20">
            
            <button
                onClick={() => runTests()}
                disabled={!isLive || isBusy}
                className={`
                    flex items-center gap-2 px-5 py-2 rounded-lg font-black uppercase text-xs tracking-wide transition-all border-2 border-zinc-900
                    ${isLive && !isBusy 
                        ? 'text-zinc-950 bg-white hover:bg-[#FFD426] shadow-[3px_3px_0px_#18181B]' 
                        : 'text-zinc-400 bg-zinc-200 cursor-not-allowed'}
                `}
            >
                {isRunning ? (
                    <div className="w-4 h-4 border-2 border-zinc-900 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                    <LuPlay />
                )}
                Run Tests
            </button>

            <button
                onClick={submitSolution}
                disabled={!isLive || isBusy}
                className={`
                    flex items-center gap-2 px-7 py-2 rounded-lg font-black uppercase text-xs tracking-wide transition-all border-2 border-zinc-900
                    ${isLive && !isBusy 
                        ? 'bg-[#881337] text-white hover:bg-[#9F1239] shadow-[3px_3px_0px_#18181B]' 
                        : 'bg-zinc-200 text-zinc-400 cursor-not-allowed shadow-none'}
                `}
            >
                {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                    <LuSend />
                )}
                Submit
            </button>
            
        </div>
    )
}

export default ArenaActionBar
