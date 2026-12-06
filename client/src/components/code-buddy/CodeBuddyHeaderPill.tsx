import React from "react"
import { useCodeBuddy } from "@/context/CodeBuddyContext"
import { LuTerminal, LuCheckCircle2, LuPower } from "react-icons/lu"

export const CodeBuddyHeaderPill: React.FC = () => {
    const {
        isEnabled,
        setIsEnabled,
        problemTitle,
        problemStatement,
        setIsModalOpen,
        suggestionType,
    } = useCodeBuddy()

    return (
        <div className="flex items-center gap-2 px-3 py-1 bg-[#0E121A] text-xs border-b border-white/[0.07]">
            <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#151A24] border border-white/[0.08] hover:border-white/20 text-zinc-200 transition-colors"
                title="Click to configure problem statement"
            >
                <LuTerminal size={12} className="text-zinc-400" />
                <span className="font-medium text-zinc-400">Problem:</span>
                <span className="max-w-[200px] truncate text-zinc-100">
                    {problemTitle || (problemStatement ? "Custom Problem" : "Set Context")}
                </span>
                {problemStatement && (
                    <LuCheckCircle2 size={12} className="text-emerald-400 ml-0.5" />
                )}
            </button>

            <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[11px] bg-[#151A24] text-zinc-400 border border-white/[0.06]">
                {suggestionType === "hint" ? "Hint Mode" : "Code Mode"}
            </span>

            <button
                onClick={() => setIsEnabled(!isEnabled)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] transition-colors ${
                    isEnabled
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-[#151A24] border-white/[0.07] text-zinc-500 hover:text-zinc-300"
                }`}
                title={isEnabled ? "AI Assist Active (Click to pause)" : "AI Assist Off (Click to activate)"}
            >
                <LuPower size={12} />
                <span>{isEnabled ? "AI On" : "AI Off"}</span>
            </button>
        </div>
    )
}

export default CodeBuddyHeaderPill
