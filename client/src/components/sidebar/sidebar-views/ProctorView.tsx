import React from "react"
import { useProctor } from "@/context/ProctorContext"
import useResponsive from "@/hooks/useResponsive"
import {
    LuShieldAlert,
    LuScan,
    LuLoader2,
    LuLock,
    LuUnlock,
    LuClipboard,
    LuEye,
    LuActivity,
    LuExternalLink,
} from "react-icons/lu"

export const ProctorView: React.FC = () => {
    const { viewHeight } = useResponsive()
    const {
        cheatScore,
        riskLevel,
        events,
        telemetry,
        aiAnalysis,
        isAnalyzing,
        triggerAICheatScan,
        aiDisabled,
        toggleAiDisabled,
        setIsDashboardOpen,
        isInterviewMode,
        isInterviewer,
    } = useProctor()

    const getRiskColor = (level: string) => {
        switch (level) {
            case "CRITICAL":
                return "text-red-400 bg-red-500/10 border-red-500/40"
            case "HIGH":
                return "text-orange-400 bg-orange-500/10 border-orange-500/40"
            case "MEDIUM":
                return "text-amber-300 bg-amber-400/10 border-amber-400/40"
            default:
                return "text-emerald-400 bg-emerald-400/10 border-emerald-400/40"
        }
    }

    if (!isInterviewMode || !isInterviewer) {
        return (
            <div
                className="flex max-h-full min-h-[400px] w-full flex-col gap-4 p-4 text-zinc-900"
                style={{ height: viewHeight }}
            >
                <h1 className="view-title flex items-center gap-2">
                    <LuShieldAlert className="text-[#D81B60]" />
                    <span>Proctor Audit</span>
                </h1>
                <div className="p-4 rounded-xl bg-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] text-xs text-zinc-700 text-center font-medium">
                    Active exclusively for <strong>Interviewers</strong> during a Technical Interview room.
                </div>
            </div>
        )
    }

    return (
        <div
            className="flex max-h-full min-h-[400px] w-full flex-col gap-3 p-4 overflow-y-auto text-zinc-900 select-none"
            style={{ height: viewHeight }}
        >
            <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-2">
                <h1 className="flex items-center gap-2 font-black uppercase tracking-tight text-sm text-zinc-950">
                    <LuShieldAlert className="text-[#D81B60]" size={18} />
                    <span>Proctor Audit</span>
                </h1>
                <button
                    onClick={() => setIsDashboardOpen(true)}
                    className="p-1.5 rounded border-2 border-zinc-900 bg-white text-zinc-900 hover:bg-[#FFD426]"
                    title="Open Full Dashboard Modal"
                >
                    <LuExternalLink size={14} />
                </button>
            </div>

            {/* Score Card */}
            <div className="p-4 rounded-xl bg-[#161618] border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] flex flex-col gap-2 text-white">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase text-zinc-400">Cheat Probability</span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${getRiskColor(riskLevel)}`}>
                        {riskLevel}
                    </span>
                </div>
                <div className="text-4xl font-extrabold text-[#FFD426] font-mono">{cheatScore}%</div>
                <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                        className={`h-full transition-all duration-300 ${
                            cheatScore >= 70
                                ? "bg-[#D81B60]"
                                : cheatScore >= 35
                                ? "bg-[#FFD426]"
                                : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.max(5, cheatScore)}%` }}
                    />
                </div>
            </div>

            {/* Telemetry Summary */}
            <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
                    <div className="flex items-center gap-1 text-zinc-600 font-bold">
                        <LuClipboard size={12} className="text-amber-600" />
                        <span>Pastes</span>
                    </div>
                    <div className="text-lg font-extrabold font-mono text-zinc-950 mt-1">{telemetry.pasteCount}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
                    <div className="flex items-center gap-1 text-zinc-600 font-bold">
                        <LuEye size={12} className="text-indigo-600" />
                        <span>Tab Switches</span>
                    </div>
                    <div className="text-lg font-extrabold font-mono text-zinc-950 mt-1">{telemetry.tabSwitchCount}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
                    <div className="flex items-center gap-1 text-zinc-600 font-bold">
                        <LuActivity size={12} className="text-emerald-600" />
                        <span>Cadence</span>
                    </div>
                    <div className="text-lg font-extrabold font-mono text-zinc-950 mt-1">{telemetry.currentWpm} WPM</div>
                </div>

                <div className="p-2.5 rounded-lg bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
                    <div className="flex items-center gap-1 text-zinc-600 font-bold">
                        <span>Corrections</span>
                    </div>
                    <div className="text-lg font-extrabold font-mono text-zinc-950 mt-1">
                        {(telemetry.backspaceRatio * 100).toFixed(0)}%
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="flex flex-col gap-2 pt-1">
                <button
                    onClick={() => toggleAiDisabled(!aiDisabled)}
                    className={`flex items-center justify-center gap-2 p-2 rounded-lg text-xs font-extrabold border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] transition-colors ${
                        aiDisabled
                            ? "bg-[#D81B60] text-white"
                            : "bg-emerald-500 text-zinc-950"
                    }`}
                >
                    {aiDisabled ? <LuLock size={13} /> : <LuUnlock size={13} />}
                    <span>{aiDisabled ? "Unlock Candidate Tools" : "Lock Candidate Tools"}</span>
                </button>

                <button
                    onClick={triggerAICheatScan}
                    disabled={isAnalyzing}
                    className="flex items-center justify-center gap-2 p-2 rounded-lg bg-[#FFD426] hover:bg-[#f5c70f] text-zinc-950 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] font-extrabold text-xs disabled:opacity-50"
                >
                    {isAnalyzing ? (
                        <>
                            <LuLoader2 size={13} className="animate-spin" />
                            <span>Scanning Code...</span>
                        </>
                    ) : (
                        <>
                            <LuScan size={13} />
                            <span>Run AI Deep Scan</span>
                        </>
                    )}
                </button>

                <button
                    onClick={() => setIsDashboardOpen(true)}
                    className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] text-xs font-bold text-zinc-950 hover:bg-zinc-100 transition-colors"
                >
                    <LuExternalLink size={13} />
                    <span>Open Full Proctor Dashboard</span>
                </button>
            </div>

            {/* Recent Flags */}
            <div className="flex flex-col gap-1.5 pt-2 border-t-2 border-zinc-900">
                <span className="text-xs font-mono font-bold text-zinc-700 uppercase tracking-wider">
                    Recent Flags ({events.length})
                </span>
                {events.length === 0 ? (
                    <div className="text-xs text-zinc-500 py-3 text-center">No flags recorded</div>
                ) : (
                    <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
                        {events.slice(0, 5).map((e) => (
                            <div
                                key={e.id}
                                className="p-2 rounded-lg bg-white border-2 border-zinc-900 text-[11px]"
                            >
                                <div className="font-bold text-zinc-950">{e.title}</div>
                                <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                                    {new Date(e.timestamp).toLocaleTimeString()}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* AI Summary if scanned */}
            {aiAnalysis && (
                <div className="p-3 rounded-lg bg-[#161618] border-2 border-zinc-900 text-xs flex flex-col gap-1.5 mt-1 text-white">
                    <span className="font-bold text-[#FFD426]">Stylometry Result:</span>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">{aiAnalysis.summary}</p>
                </div>
            )}
        </div>
    )
}

export default ProctorView
