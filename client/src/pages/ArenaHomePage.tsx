import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import { LuSwords, LuPlus, LuArrowLeft, LuUser } from "react-icons/lu"
import ArenaCard from "@/components/arena/ArenaCard"
import CreateArenaModal from "@/components/arena/CreateArenaModal"
import { ARENA_STATUS } from "@/types/arena"

const ArenaHomePage = () => {
    const navigate = useNavigate()
    const { arenaList, fetchArenaList, currentArena } = useArena()
    const { currentUser, setCurrentUser } = useAppContext()
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [isEditingUser, setIsEditingUser] = useState(false)
    const [usernameInput, setUsernameInput] = useState(currentUser?.username || localStorage.getItem("arena_username") || "")

    useEffect(() => {
        fetchArenaList()
        const stored = localStorage.getItem("arena_username")
        if (!currentUser?.username && stored) {
            setCurrentUser({ ...currentUser, username: stored })
            setUsernameInput(stored)
        }
    }, [fetchArenaList, currentUser, setCurrentUser])

    useEffect(() => {
        if (currentArena?.id && (currentArena.status === ARENA_STATUS.WAITING || currentArena.status === ARENA_STATUS.STARTING)) {
            navigate(`/arena/${currentArena.id}/lobby`)
        }
    }, [currentArena, navigate])

    const handleSaveUsername = (e: React.FormEvent) => {
        e.preventDefault()
        const trimmed = usernameInput.trim()
        if (trimmed) {
            setCurrentUser({ ...currentUser, username: trimmed })
            localStorage.setItem("arena_username", trimmed)
            setIsEditingUser(false)
        }
    }

    const liveArenas = arenaList.filter(a => a.status !== ARENA_STATUS.FINISHED)

    return (
        <div className="min-h-screen bg-graph-paper text-zinc-950 flex flex-col">
            {/* Marigold Hero Header Band */}
            <header className="bg-[#FFD426] border-b-2 border-zinc-900 px-6 py-5">
                <div className="w-full max-w-6xl mx-auto">
                    <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
                        <button
                            onClick={() => navigate("/")}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFFDF4] border-2 border-zinc-900 text-xs font-black uppercase tracking-wide text-zinc-950 shadow-[2px_2px_0px_#18181B] hover:translate-y-[-1px] transition-all"
                        >
                            <LuArrowLeft size={14} /> Back to Home
                        </button>

                        {/* User profile pill */}
                        <div className="flex items-center gap-2 bg-[#FFFDF4] px-4 py-1.5 rounded-full border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
                            <LuUser className="text-[#881337]" size={15} />
                            {isEditingUser ? (
                                <form onSubmit={handleSaveUsername} className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        value={usernameInput}
                                        onChange={(e) => setUsernameInput(e.target.value)}
                                        placeholder="Username"
                                        className="bg-white border-2 border-zinc-900 rounded px-2 py-0.5 text-xs font-bold text-zinc-950 outline-none w-28"
                                        autoFocus
                                    />
                                    <button type="submit" className="text-xs text-[#881337] font-black uppercase hover:underline">Save</button>
                                </form>
                            ) : (
                                <div className="flex items-center gap-2 text-xs font-bold">
                                    <span className="text-zinc-600 uppercase">Player:</span>
                                    <span className="font-black text-zinc-950">{currentUser?.username || "Guest"}</span>
                                    <button onClick={() => setIsEditingUser(true)} className="text-xs text-[#881337] font-black hover:underline ml-1">
                                        Change
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-between items-center gap-4">
                        <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight flex items-center gap-3 text-zinc-950">
                            <span className="p-2.5 rounded-xl bg-[#881337] text-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                                <LuSwords size={30} />
                            </span>
                            CODING ARENA
                        </h1>
                        <button 
                            onClick={() => setIsCreateModalOpen(true)}
                            className="bg-[#881337] text-white font-black uppercase tracking-wide text-sm py-3 px-5 rounded-xl border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] hover:bg-[#9F1239] hover:translate-y-[-1px] flex items-center gap-2 transition-all"
                        >
                            <LuPlus size={18} /> Create Arena
                        </button>
                    </div>
                </div>
            </header>

            <main className="w-full max-w-6xl mx-auto p-6 sm:p-8 flex-1">
                <div className="mb-8">
                    <h2 className="text-lg font-black uppercase tracking-wider mb-5 flex items-center gap-2.5 text-zinc-950">
                        <span className="w-3 h-3 rounded-full bg-[#D81B60] border border-zinc-900 animate-pulse" />
                        Live Arenas
                    </h2>
                    
                    {liveArenas.length === 0 ? (
                        <div className="bg-[#FFFDF4] rounded-2xl p-12 text-center text-zinc-700 border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B]">
                            <LuSwords size={48} className="mx-auto mb-4 text-zinc-900 opacity-75" />
                            <p className="text-lg font-black text-zinc-950">No active arenas right now.</p>
                            <p className="text-sm font-medium text-zinc-600 mt-1">Create one to challenge others in real time!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {liveArenas.map(arena => (
                                <ArenaCard key={arena.id} arena={arena} />
                            ))}
                        </div>
                    )}
                </div>
            </main>
            {isCreateModalOpen && <CreateArenaModal onClose={() => setIsCreateModalOpen(false)} />}
        </div>
    )
}

export default ArenaHomePage
