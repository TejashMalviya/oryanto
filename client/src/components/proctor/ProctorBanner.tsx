import React from "react"
import { useProctor } from "@/context/ProctorContext"
import { LuShieldAlert, LuShieldCheck, LuLock, LuExternalLink } from "react-icons/lu"

export const ProctorBanner: React.FC = () => {
    const {
        isInterviewMode,
        isInterviewer,
        isCandidate,
        cheatScore,
        riskLevel,
        events,
        setIsDashboardOpen,
        aiDisabled,
    } = useProctor()

    if (!isInterviewMode) return null

    const getScoreBadgeColor = () => {
        if (cheatScore >= 80) return "bg-[#D81B60] text-white border-zinc-900 animate-pulse"
        if (cheatScore >= 60) return "bg-orange-500 text-white border-zinc-900"
        if (cheatScore >= 30) return "bg-[#FFD426] text-zinc-950 border-zinc-900"
        return "bg-emerald-500 text-zinc-950 border-zinc-900"
    }

    if (isInterviewer) {
        return (
            <div className="flex items-center justify-between px-3 py-1 bg-[#FEF9E7] border-b-2 border-zinc-900 text-xs select-none text-zinc-900">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsDashboardOpen(true)}
                        className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border-2 text-xs font-extrabold transition-all shadow-[2px_2px_0px_#18181B] ${getScoreBadgeColor()}`}
                        title="Click to open full Anti-Cheat Proctoring Dashboard"
                    >
                        <LuShieldAlert size={13} />
                        <span>Cheat Risk: {cheatScore}% ({riskLevel})</span>
                        {events.length > 0 && (
                            <span className="ml-1 px-1.5 rounded bg-zinc-950 text-[#FFD426] text-[10px]">
                                {events.length} {events.length === 1 ? "flag" : "flags"}
                            </span>
                        )}
                        <LuExternalLink size={11} className="opacity-80 ml-0.5" />
                    </button>

                    <span className="text-zinc-600 text-[11px] font-medium hidden md:inline">
                        Live keystroke, paste & tab focus monitor
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border-2 border-zinc-900 flex items-center gap-1 ${
                            aiDisabled
                                ? "bg-white text-[#D81B60]"
                                : "bg-emerald-400 text-zinc-950"
                        }`}
                    >
                        <LuLock size={11} />
                        <span>{aiDisabled ? "Candidate Tools Locked" : "Candidate Tools Open"}</span>
                    </span>

                    <button
                        onClick={() => setIsDashboardOpen(true)}
                        className="px-2.5 py-0.5 rounded-md bg-[#FFD426] hover:bg-[#f5c70f] text-zinc-950 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] font-extrabold text-[11px] transition-colors"
                    >
                        Proctor Dashboard
                    </button>
                </div>
            </div>
        )
    }

    if (isCandidate) {
        return (
            <div className="flex items-center justify-between px-3 py-1 bg-[#FEF9E7] border-b-2 border-zinc-900 text-xs text-zinc-800 select-none">
                <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#FFD426] border-2 border-zinc-900 text-zinc-950 font-bold text-[11px]">
                        <LuShieldCheck size={13} />
                        <span>Proctored Session</span>
                    </span>
                    <span className="text-zinc-600 text-[11px] font-medium hidden sm:inline">
                        Session telemetry active
                    </span>
                </div>

                <span className="text-[11px] font-bold text-zinc-900 flex items-center gap-1">
                    <LuLock size={11} className="text-[#D81B60]" />
                    <span>{aiDisabled ? "Assist Tools Disabled" : "Assist Tools Enabled"}</span>
                </span>
            </div>
        )
    }

    return null
}

export default ProctorBanner
