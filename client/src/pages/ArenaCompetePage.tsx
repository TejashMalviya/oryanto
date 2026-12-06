import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useArena } from "@/context/ArenaContext"
import { useAppContext } from "@/context/AppContext"
import Split from "react-split"
import ArenaHeader from "@/components/arena/ArenaHeader"
import ProblemPanel from "@/components/arena/ProblemPanel"
import ArenaEditor from "@/components/arena/ArenaEditor"
import ArenaActionBar from "@/components/arena/ArenaActionBar"
import ArenaTestResults from "@/components/arena/ArenaTestResults"
import LiveLeaderboard from "@/components/arena/LiveLeaderboard"
import CountdownOverlay from "@/components/arena/CountdownOverlay"
import LivePlayersList from "@/components/arena/LivePlayersList"
import ArenaAiMonitor from "@/components/arena/ArenaAiMonitor"
import { ARENA_STATUS } from "@/types/arena"

const ArenaCompetePage = () => {
    const { arenaId } = useParams()
    const navigate = useNavigate()
    const { currentUser } = useAppContext()
    const { currentArena, problem, code, setCode, selectedLanguage, setSelectedLanguage, countdown, reconnectArena } = useArena()
    const [reconnecting, setReconnecting] = useState(true)

    useEffect(() => {
        if (!currentArena && arenaId) {
            const username = currentUser?.username || localStorage.getItem("arena_username") || ""
            if (username) {
                reconnectArena(arenaId, username)
                const timeout = setTimeout(() => {
                    setReconnecting(false)
                }, 3000)
                return () => clearTimeout(timeout)
            } else {
                setReconnecting(false)
            }
        } else {
            setReconnecting(false)
        }
    }, [currentArena, arenaId, currentUser?.username, reconnectArena])

    useEffect(() => {
        if (!currentArena && !reconnecting) {
            navigate("/arena")
        } else if (currentArena?.status === ARENA_STATUS.FINISHED) {
            navigate(`/arena/${currentArena.id}/results`)
        }
    }, [currentArena, reconnecting, navigate])

    if (!currentArena) {
        return (
            <div className="h-screen w-full bg-graph-paper flex flex-col justify-center items-center text-zinc-950 gap-4">
                <div className="w-10 h-10 border-4 border-zinc-900 border-t-[#FFD426] rounded-full animate-spin"></div>
                <p className="text-sm font-black uppercase tracking-wider text-zinc-800">Reconnecting to arena...</p>
            </div>
        )
    }

    return (
        <div className="h-screen w-full bg-[#FFFDF4] text-zinc-950 flex flex-col overflow-hidden relative">
            {countdown !== null && <CountdownOverlay count={countdown} />}
            <ArenaHeader />
            
            <div className="flex-grow flex overflow-hidden">
                <Split
                    className="flex w-full"
                    sizes={[40, 60]}
                    minSize={[300, 400]}
                    gutterSize={4}
                    gutterStyle={() => ({
                        backgroundColor: '#18181B',
                        cursor: 'col-resize'
                    })}
                >
                    <div className="flex flex-col h-full overflow-hidden bg-graph-paper">
                        <div className="flex-grow overflow-auto p-6 relative custom-scrollbar">
                            <ProblemPanel />
                            <div className="mt-8 border-t-2 border-zinc-900/20 pt-6">
                                <h3 className="text-sm font-black uppercase tracking-wider text-zinc-950 mb-4">Live Players</h3>
                                <LivePlayersList />
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex flex-col h-full overflow-hidden relative bg-[#161618]">
                        <ArenaAiMonitor />
                        <div className="flex-grow overflow-hidden">
                            <ArenaEditor 
                                value={code}
                                onChange={setCode}
                                language={selectedLanguage}
                                onLanguageChange={(newLang) => {
                                    setSelectedLanguage(newLang)
                                    if (problem?.starterCode) {
                                        const isStarterOrEmpty = !code.trim() || Object.values(problem.starterCode).some(s => s.trim() === code.trim())
                                        if (isStarterOrEmpty && problem.starterCode[newLang]) {
                                            setCode(problem.starterCode[newLang])
                                        }
                                    }
                                }}
                            />
                        </div>
                        <ArenaTestResults />
                        <ArenaActionBar />
                    </div>
                </Split>
            </div>
            
            <LiveLeaderboard />
        </div>
    )
}

export default ArenaCompetePage
