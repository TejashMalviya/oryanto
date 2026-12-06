import React, { useState, useEffect } from "react"
import { useCodeBuddy } from "@/context/CodeBuddyContext"
import { LuTerminal, LuX, LuKey, LuFileText, LuCompass, LuCode } from "react-icons/lu"
import toast from "react-hot-toast"

import { useProctor } from "@/context/ProctorContext"
import { useAppContext } from "@/context/AppContext"
import { USER_ROLE, ROOM_MODE } from "@/types/user"

export const CodeBuddyModal: React.FC = () => {
    const { isInterviewMode, isCandidate, aiDisabled } = useProctor()
    const { currentUser } = useAppContext()
    const {
        isModalOpen,
        setIsModalOpen,
        problemTitle,
        setProblemTitle,
        problemStatement,
        setProblemStatement,
        geminiApiKey,
        setGeminiApiKey,
        suggestionType,
        setSuggestionType,
        setIsEnabled,
    } = useCodeBuddy()

    const isInterviewSession =
        isInterviewMode ||
        currentUser?.roomMode === ROOM_MODE.INTERVIEW ||
        currentUser?.role === USER_ROLE.INTERVIEWER ||
        currentUser?.role === USER_ROLE.CANDIDATE

    const isUserCandidate = isCandidate || currentUser?.role === USER_ROLE.CANDIDATE

    const [tempTitle, setTempTitle] = useState(problemTitle)
    const [tempStatement, setTempStatement] = useState(problemStatement)
    const [tempKey, setTempKey] = useState(geminiApiKey)
    const [tempType, setTempType] = useState<"code" | "hint">(suggestionType)

    useEffect(() => {
        if (isModalOpen) {
            setTempTitle(problemTitle)
            setTempStatement(problemStatement)
            setTempKey(geminiApiKey)
            setTempType(suggestionType)
        }
    }, [isModalOpen, problemTitle, problemStatement, geminiApiKey, suggestionType])

    if (!isModalOpen || (isUserCandidate && isInterviewSession && aiDisabled)) return null

    const handleSave = () => {
        setProblemTitle(tempTitle.trim() || "Active Problem")
        setProblemStatement(tempStatement.trim())
        setGeminiApiKey(tempKey.trim())
        setSuggestionType(tempType)
        setIsEnabled(true)
        setIsModalOpen(false)
        toast.success("Assistant context updated")
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm p-4">
            <div className="relative w-full max-w-2xl rounded-2xl bg-[#FFFDF4] border-2 border-zinc-900 shadow-[8px_8px_0px_#18181B] p-6 flex flex-col gap-5 text-zinc-900 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between pb-3.5 border-b-2 border-zinc-900">
                    <div className="flex items-center gap-3">
                        <span className="p-2 rounded-lg bg-[#FFD426] border-2 border-zinc-900 text-zinc-950">
                            <LuTerminal size={18} />
                        </span>
                        <div>
                            <h2 className="text-base font-black uppercase tracking-tight text-zinc-950">Problem Context & Assistant Setup</h2>
                            <p className="text-xs text-zinc-600">
                                Provide the problem statement to tailor hints and code suggestions.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsModalOpen(false)}
                        className="p-1.5 rounded-lg border-2 border-zinc-900 bg-white text-zinc-900 hover:bg-[#FFD426] transition-colors"
                    >
                        <LuX size={16} />
                    </button>
                </div>

                {/* Problem Name */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
                        <LuFileText size={13} />
                        <span>Problem Title</span>
                    </label>
                    <input
                        type="text"
                        value={tempTitle}
                        onChange={(e) => setTempTitle(e.target.value)}
                        placeholder="e.g. Two Sum, Longest Substring"
                        className="w-full rounded-lg bg-white border-2 border-zinc-900 px-3.5 py-2 text-sm text-zinc-950 placeholder-zinc-400 focus:outline-none"
                    />
                </div>

                {/* Problem Statement */}
                <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                        <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700">
                            Description & Constraints
                        </label>
                        <span className="text-[11px] text-zinc-500">Statement, I/O examples, constraints</span>
                    </div>
                    <textarea
                        value={tempStatement}
                        onChange={(e) => setTempStatement(e.target.value)}
                        rows={7}
                        placeholder={"Paste problem details here...\n\nConstraints:\n1 <= nums.length <= 10^4"}
                        className="w-full rounded-lg bg-white border-2 border-zinc-900 p-3 text-xs text-zinc-950 placeholder-zinc-400 focus:outline-none font-mono resize-y leading-relaxed"
                    />
                </div>

                {/* Inline Suggestion Preference */}
                <div className="flex flex-col gap-2">
                    <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700">
                        Assistance Mode
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setTempType("code")}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border-2 border-zinc-900 text-xs transition-all ${
                                tempType === "code"
                                    ? "bg-[#FFD426] text-zinc-950 shadow-[3px_3px_0px_#18181B]"
                                    : "bg-white text-zinc-700 hover:bg-zinc-100"
                            }`}
                        >
                            <LuCode size={16} className="shrink-0" />
                            <div className="text-left">
                                <div className="font-bold">Code Lines</div>
                                <div className="text-[11px] opacity-80">Next-line inline completion</div>
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setTempType("hint")}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border-2 border-zinc-900 text-xs transition-all ${
                                tempType === "hint"
                                    ? "bg-[#FFD426] text-zinc-950 shadow-[3px_3px_0px_#18181B]"
                                    : "bg-white text-zinc-700 hover:bg-zinc-100"
                            }`}
                        >
                            <LuCompass size={16} className="shrink-0" />
                            <div className="text-left">
                                <div className="font-bold">Conceptual Hints</div>
                                <div className="text-[11px] opacity-80">Logic guidance without spoilers</div>
                            </div>
                        </button>
                    </div>
                </div>

                {/* Gemini API Key */}
                <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                        <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
                            <LuKey size={12} />
                            <span>Gemini API Key (Optional)</span>
                        </label>
                        <span className="text-[11px] text-zinc-500">Uses server default when empty</span>
                    </div>
                    <input
                        type="password"
                        value={tempKey}
                        onChange={(e) => setTempKey(e.target.value)}
                        placeholder="AIzaSy... (optional personal key)"
                        className="w-full rounded-lg bg-white border-2 border-zinc-900 px-3.5 py-2 text-xs text-zinc-950 placeholder-zinc-400 focus:outline-none"
                    />
                </div>

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t-2 border-zinc-900">
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        className="px-4 py-2 rounded-lg text-xs font-bold text-zinc-700 bg-white border-2 border-zinc-900 hover:bg-zinc-100 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        className="px-5 py-2 rounded-lg text-xs font-extrabold bg-[#881337] hover:bg-[#700e2c] text-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] transition-all"
                    >
                        Activate Assistant
                    </button>
                </div>
            </div>
        </div>
    )
}

export default CodeBuddyModal
