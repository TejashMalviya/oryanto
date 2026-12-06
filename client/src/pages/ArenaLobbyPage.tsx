import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import { LuUsers, LuPlay, LuLogOut, LuSwords } from "react-icons/lu"
import CountdownOverlay from "@/components/arena/CountdownOverlay"
import { ARENA_STATUS } from "@/types/arena"

const ArenaLobbyPage = () => {
    const { arenaId } = useParams()
    const navigate = useNavigate()
    const { currentUser, setCurrentUser } = useAppContext()
    const { currentArena, players, joinArena, leaveArena, startArena, countdown } = useArena()
    const [nameInput, setNameInput] = useState("")

    useEffect(() => {
        const stored = localStorage.getItem("arena_username") || ""
        if (!currentUser?.username && stored) {
            setCurrentUser({ ...currentUser, username: stored })
        }
    }, [currentUser, setCurrentUser])

    useEffect(() => {
        if (!currentArena && arenaId && currentUser?.username) {
            joinArena(arenaId, currentUser.username)
        }
    }, [arenaId, currentUser?.username, currentArena, joinArena])

    useEffect(() => {
        if (currentArena?.status === ARENA_STATUS.LIVE) {
            navigate(`/arena/${currentArena.id}/compete`)
        }
    }, [currentArena?.status, currentArena?.id, navigate])

    if (!currentUser?.username && !currentArena) {
        return (
            <div className="min-h-screen bg-graph-paper flex justify-center items-center text-zinc-950 p-4">
                <div className="bg-[#FFFDF4] border-2 border-zinc-900 p-8 rounded-2xl max-w-md w-full text-center shadow-[6px_6px_0px_#18181B]">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-[#FFD426] border-2 border-zinc-900 flex items-center justify-center shadow-[3px_3px_0px_#18181B]">
                        <LuSwords size={28} className="text-[#881337]" />
                    </div>
                    <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Enter the Arena</h2>
                    <p className="text-sm font-medium text-zinc-600 mb-6">Choose a username to join this battle:</p>
                    <form onSubmit={(e) => {
                        e.preventDefault()
                        const trimmed = nameInput.trim()
                        if (trimmed.length >= 2) {
                            setCurrentUser({ ...currentUser, username: trimmed })
                            localStorage.setItem("arena_username", trimmed)
                            if (arenaId) joinArena(arenaId, trimmed)
                        }
                    }}>
                        <input
                            type="text"
                            placeholder="Your Username"
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            required
                            minLength={2}
                            autoFocus
                            className="w-full bg-white border-2 border-zinc-900 rounded-lg p-3 text-zinc-950 mb-4 outline-none text-center font-black text-base"
                        />
                        <button type="submit" className="w-full bg-[#881337] text-white border-2 border-zinc-900 font-black uppercase tracking-wide py-3 rounded-lg hover:bg-[#9F1239] transition-all shadow-[3px_3px_0px_#18181B]">
                            Join Lobby
                        </button>
                    </form>
                </div>
            </div>
        )
    }

    if (!currentArena) {
        return (
            <div className="min-h-screen bg-graph-paper flex flex-col justify-center items-center text-zinc-950 gap-4">
                <div className="w-10 h-10 border-4 border-zinc-900 border-t-[#FFD426] rounded-full animate-spin"></div>
                <p className="text-sm font-black uppercase tracking-wider text-zinc-800">Connecting to Arena...</p>
            </div>
        )
    }

    const isCreator = currentArena.creatorUsername === currentUser?.username
    const { config } = currentArena

    return (
        <div className="min-h-screen bg-graph-paper text-zinc-950 p-6 sm:p-8 flex flex-col items-center">
            {countdown !== null && <CountdownOverlay count={countdown} />}
            <div className="w-full max-w-4xl bg-[#FFFDF4] border-2 border-zinc-900 rounded-2xl overflow-hidden shadow-[8px_8px_0px_#18181B]">
                <div className="bg-[#FFD426] text-center p-8 border-b-2 border-zinc-900">
                    <h1 className="text-3xl font-black uppercase tracking-tight text-zinc-950 mb-3">{config.name}</h1>
                    <div className="flex justify-center gap-3 text-zinc-950 text-xs font-black uppercase flex-wrap">
                        <span className="bg-white border-2 border-zinc-900 px-3 py-1 rounded-full">{config.difficulty}</span>
                        {config.topic && <span className="bg-white border-2 border-zinc-900 px-3 py-1 rounded-full">Topic: {config.topic}</span>}
                        <span className="bg-white border-2 border-zinc-900 px-3 py-1 rounded-full">{config.durationMinutes} mins</span>
                        <span className="bg-white border-2 border-zinc-900 px-3 py-1 rounded-full">{config.mode}</span>
                    </div>
                </div>

                <div className="p-8">
                    <div className="mb-8">
                        <div className="flex justify-between items-end mb-3">
                            <h2 className="text-lg font-black uppercase flex items-center gap-2 text-zinc-950">
                                <LuUsers className="text-[#881337]" /> Players
                            </h2>
                            <span className="text-zinc-950 font-mono font-black text-sm">
                                {players.length} / {config.maxPlayers}
                            </span>
                        </div>
                        
                        <div className="w-full bg-zinc-200 border-2 border-zinc-900 rounded-full h-3 mb-6 overflow-hidden">
                            <div className="bg-[#10B981] h-full transition-all duration-500" style={{ width: `${(players.length / config.maxPlayers) * 100}%` }}></div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                            {players.map(p => (
                                <div key={p.username} className="bg-white border-2 border-zinc-900 p-3 rounded-lg flex items-center gap-2.5 shadow-[2px_2px_0px_#18181B]">
                                    <div className="w-3 h-3 rounded-full bg-[#10B981] border border-zinc-900 animate-pulse shrink-0"></div>
                                    <span className="font-bold text-sm text-zinc-950 truncate">
                                        {p.username}
                                    </span>
                                    {p.username === currentArena.creatorUsername && (
                                        <span className="ml-auto px-1.5 py-0.5 rounded bg-[#FFD426] border border-zinc-900 text-[9px] font-black uppercase">
                                            HOST
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-center gap-4 mt-10">
                        <button 
                            onClick={() => { leaveArena(); navigate("/arena") }}
                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-zinc-100 text-zinc-950 font-black uppercase text-xs tracking-wide transition-all border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]"
                        >
                            <LuLogOut /> Leave
                        </button>
                        {isCreator && (
                            <button 
                                onClick={startArena}
                                disabled={players.length < 1}
                                className="flex items-center gap-2 px-8 py-3 rounded-xl bg-[#881337] hover:bg-[#9F1239] text-white font-black uppercase text-xs tracking-wide transition-all disabled:opacity-50 disabled:cursor-not-allowed border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B]"
                            >
                                <LuPlay /> {players.length < 1 ? "Waiting for players..." : "Start Arena"}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ArenaLobbyPage
