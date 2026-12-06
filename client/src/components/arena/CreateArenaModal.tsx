import { useState } from "react"
import { ARENA_DIFFICULTY, ARENA_MODE, ArenaConfig } from "@/types/arena"
import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import { LuX } from "react-icons/lu"

interface CreateArenaModalProps {
    onClose: () => void
}

const CreateArenaModal = ({ onClose }: CreateArenaModalProps) => {
    const { createArena } = useArena()
    const { currentUser, setCurrentUser } = useAppContext()
    
    const [name, setName] = useState("Competitive Arena")
    const [username, setUsername] = useState(currentUser?.username || localStorage.getItem("arena_username") || "")
    const [maxPlayers, setMaxPlayers] = useState<number>(4)
    const [difficulty, setDifficulty] = useState<ARENA_DIFFICULTY>(ARENA_DIFFICULTY.MIXED)
    const [topic, setTopic] = useState<string>("ALL")
    const [duration, setDuration] = useState<number>(30)
    const [selection, setSelection] = useState<"random" | "predefined">("random")
    const [problemId, setProblemId] = useState("")

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        const trimmedUser = username.trim()
        if (trimmedUser) {
            setCurrentUser({ ...currentUser, username: trimmedUser })
            localStorage.setItem("arena_username", trimmedUser)
        }
        const config: ArenaConfig = {
            name,
            maxPlayers,
            difficulty,
            durationMinutes: duration,
            mode: ARENA_MODE.STANDARD,
            problemSelection: selection,
            problemId: selection === "predefined" ? problemId : undefined,
            languages: ["javascript", "typescript", "python", "java"],
            topic: topic !== "ALL" ? topic : undefined,
        }
        createArena(config, trimmedUser)
        onClose()
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4">
            <div className="bg-[#FFFDF4] border-2 border-zinc-900 rounded-2xl w-full max-w-md shadow-[8px_8px_0px_#18181B] overflow-hidden text-zinc-950">
                <div className="flex justify-between items-center px-5 py-4 border-b-2 border-zinc-900 bg-[#FFD426]">
                    <h2 className="text-lg font-black uppercase tracking-tight text-zinc-950">Create New Arena</h2>
                    <button onClick={onClose} className="p-1.5 rounded-lg bg-white border-2 border-zinc-900 text-zinc-950 hover:bg-zinc-100 shadow-[2px_2px_0px_#18181B] transition-all">
                        <LuX size={18} />
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3.5 max-h-[82vh] overflow-y-auto">
                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1">Your Username</label>
                        <input 
                            type="text" 
                            required
                            minLength={2}
                            placeholder="Enter your username..."
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-white border-2 border-zinc-900 rounded-lg p-2 text-sm font-bold text-zinc-950 outline-none focus:bg-[#FFFDF4] transition-colors"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1">Arena Name</label>
                        <input 
                            type="text" 
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-white border-2 border-zinc-900 rounded-lg p-2 text-sm font-bold text-zinc-950 outline-none focus:bg-[#FFFDF4] transition-colors"
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1">Max Players</label>
                            <select 
                                value={maxPlayers}
                                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                                className="w-full bg-white border-2 border-zinc-900 rounded-lg p-2 text-sm font-bold text-zinc-950 outline-none"
                            >
                                <option value={2}>2 Players</option>
                                <option value={4}>4 Players</option>
                                <option value={8}>8 Players</option>
                                <option value={16}>16 Players</option>
                                <option value={32}>32 Players</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1">Duration (mins)</label>
                            <select 
                                value={duration}
                                onChange={(e) => setDuration(Number(e.target.value))}
                                className="w-full bg-white border-2 border-zinc-900 rounded-lg p-2 text-sm font-bold text-zinc-950 outline-none"
                            >
                                <option value={5}>5 Minutes</option>
                                <option value={10}>10 Minutes</option>
                                <option value={20}>20 Minutes</option>
                                <option value={30}>30 Minutes</option>
                                <option value={60}>60 Minutes</option>
                            </select>
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1">Difficulty</label>
                        <select 
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value as ARENA_DIFFICULTY)}
                            className="w-full bg-white border-2 border-zinc-900 rounded-lg p-2 text-sm font-bold text-zinc-950 outline-none"
                        >
                            <option value={ARENA_DIFFICULTY.EASY}>Easy</option>
                            <option value={ARENA_DIFFICULTY.MEDIUM}>Medium</option>
                            <option value={ARENA_DIFFICULTY.HARD}>Hard</option>
                            <option value={ARENA_DIFFICULTY.MIXED}>Mixed</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1">Battle Topic</label>
                        <select 
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="w-full bg-white border-2 border-zinc-900 rounded-lg p-2 text-sm font-bold text-zinc-950 outline-none"
                        >
                            <option value="ALL">All Topics (Mixed)</option>
                            <option value="Array">Arrays & Hashing</option>
                            <option value="String">Strings</option>
                            <option value="Two Pointers">Two Pointers & Sliding Window</option>
                            <option value="Stack">Stack & Parsing</option>
                            <option value="Binary Search">Binary Search</option>
                            <option value="Dynamic Programming">Dynamic Programming</option>
                            <option value="Greedy">Greedy Algorithms</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-2">Problem Selection</label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input 
                                    type="radio" 
                                    checked={selection === "random"} 
                                    onChange={() => setSelection("random")}
                                    className="accent-[#881337]"
                                />
                                <span className="text-zinc-900 text-sm font-bold">Random</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input 
                                    type="radio" 
                                    checked={selection === "predefined"} 
                                    onChange={() => setSelection("predefined")}
                                    className="accent-[#881337]"
                                />
                                <span className="text-zinc-900 text-sm font-bold">Predefined ID</span>
                            </label>
                        </div>
                    </div>

                    {selection === "predefined" && (
                        <div>
                            <input 
                                type="text" 
                                placeholder="Enter Problem ID..."
                                required
                                value={problemId}
                                onChange={(e) => setProblemId(e.target.value)}
                                className="w-full bg-white border-2 border-zinc-900 rounded-lg p-2 text-sm font-bold text-zinc-950 outline-none"
                            />
                        </div>
                    )}

                    <div className="mt-4 flex justify-end gap-3 border-t-2 border-zinc-900/15 pt-4">
                        <button 
                            type="button" 
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg bg-white border-2 border-zinc-900 text-zinc-800 hover:bg-zinc-100 transition-colors text-xs font-black uppercase"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            className="bg-[#881337] text-white px-6 py-2 rounded-lg border-2 border-zinc-900 text-xs font-black uppercase tracking-wide hover:bg-[#9F1239] transition-all shadow-[3px_3px_0px_#18181B]"
                        >
                            Create Arena
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default CreateArenaModal
