import React, { useEffect } from "react"
import { useRunCode } from "@/context/RunCodeContext"
import { useFileSystem } from "@/context/FileContext"
import { useCodeBuddy } from "@/context/CodeBuddyContext"
import { useAppContext } from "@/context/AppContext"
import { USER_ROLE } from "@/types/user"
import { LuPlay, LuLoader2, LuTerminal, LuSliders } from "react-icons/lu"
import { PiCoffeeFill, PiFileJsFill, PiFileTsFill, PiFilePyFill } from "react-icons/pi"

export const EditorRunBar: React.FC = () => {
    const { runCode, isRunning, isOutputOpen, setIsOutputOpen, selectedLanguage } = useRunCode()
    const { activeFile } = useFileSystem()
    const { isEnabled, setIsEnabled, isAiBlocked } = useCodeBuddy()
    const { currentUser } = useAppContext()
    const isInterviewer = currentUser?.role === USER_ROLE.INTERVIEWER

    // Keyboard shortcut: Ctrl+Enter / Cmd+Enter to run code
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault()
                if (!isRunning) {
                    runCode()
                }
            }
        }
        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [runCode, isRunning])

    if (!activeFile) return null

    const ext = activeFile.name.split(".").pop()?.toLowerCase() || ""

    const getLangIcon = () => {
        if (ext === "java" || selectedLanguage?.language === "java") return <PiCoffeeFill size={15} className="text-amber-500" />
        if (ext === "py" || selectedLanguage?.language === "python") return <PiFilePyFill size={15} className="text-blue-400" />
        if (ext === "ts" || ext === "tsx" || selectedLanguage?.language === "typescript") return <PiFileTsFill size={15} className="text-sky-400" />
        return <PiFileJsFill size={15} className="text-yellow-400" />
    }

    const langName = selectedLanguage?.language ? selectedLanguage.language.toUpperCase() : ext.toUpperCase()

    return (
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#FFFDF4] border-b-2 border-zinc-900 text-xs select-none text-zinc-900">
            {/* Left: Language auto-detected badge */}
            <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border-2 border-zinc-900 text-zinc-950 font-bold shadow-[2px_2px_0px_#18181B]">
                    {getLangIcon()}
                    <span>{langName}</span>
                </span>
                <span className="text-zinc-600 font-mono text-[11px] hidden sm:inline">
                    {activeFile.name}
                </span>
            </div>

            {/* Right: Assist opt-in toggle, Terminal toggle, Run Code button */}
            <div className="flex items-center gap-2">
                {!isAiBlocked && !isInterviewer && (
                    <button
                        onClick={() => setIsEnabled(!isEnabled)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border-2 border-zinc-900 text-xs font-bold transition-all ${
                            isEnabled
                                ? "bg-[#FFD426] text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                : "bg-white text-zinc-600 hover:bg-zinc-100"
                        }`}
                        title={isEnabled ? "Code assistance active (inline completion & help)" : "Code assistance off (click to enable)"}
                    >
                        <LuSliders size={13} />
                        <span>Assist: {isEnabled ? "On" : "Off"}</span>
                    </button>
                )}

                <button
                    onClick={() => setIsOutputOpen(!isOutputOpen)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md border-2 border-zinc-900 text-xs font-bold transition-all ${
                        isOutputOpen
                            ? "bg-zinc-950 text-[#FFD426]"
                            : "bg-white text-zinc-900 hover:bg-zinc-100 shadow-[2px_2px_0px_#18181B]"
                    }`}
                    title="Toggle Terminal Output"
                >
                    <LuTerminal size={13} />
                    <span>Terminal</span>
                </button>

                <button
                    onClick={() => runCode()}
                    disabled={isRunning}
                    className="flex items-center gap-1.5 px-3.5 py-1 rounded-md bg-[#881337] hover:bg-[#700e2c] text-white font-bold text-xs border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Run Code (Ctrl + Enter)"
                >
                    {isRunning ? (
                        <LuLoader2 size={13} className="animate-spin" />
                    ) : (
                        <LuPlay size={13} className="fill-current" />
                    )}
                    <span>Run</span>
                    <span className="text-[10px] text-white/75 hidden md:inline ml-0.5">^Enter</span>
                </button>
            </div>
        </div>
    )
}

export default EditorRunBar
