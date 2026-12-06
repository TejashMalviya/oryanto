import React from "react"
import { useProctor } from "@/context/ProctorContext"
import {
    LuShieldAlert,
    LuX,
    LuScan,
    LuLoader2,
    LuClock,
    LuClipboard,
    LuEye,
    LuActivity,
    LuHelpCircle,
    LuLock,
    LuUnlock,
    LuTrash2,
} from "react-icons/lu"

export const ProctorDashboard: React.FC = () => {
    const {
        isDashboardOpen,
        setIsDashboardOpen,
        cheatScore,
        riskLevel,
        events,
        telemetry,
        aiAnalysis,
        isAnalyzing,
        triggerAICheatScan,
        aiDisabled,
        toggleAiDisabled,
        clearEvents,
    } = useProctor()

    if (!isDashboardOpen) return null

    const getRiskColor = (level: string) => {
        switch (level) {
            case "CRITICAL":
                return "text-white bg-[#881337] border-zinc-900"
            case "HIGH":
                return "text-zinc-950 bg-orange-400 border-zinc-900"
            case "MEDIUM":
                return "text-zinc-950 bg-[#FFD426] border-zinc-900"
            default:
                return "text-zinc-950 bg-[#10B981] border-zinc-900"
        }
    }

    const getRiskBarColor = (score: number) => {
        if (score >= 80) return "bg-[#881337]"
        if (score >= 60) return "bg-orange-500"
        if (score >= 30) return "bg-[#FFD426]"
        return "bg-[#10B981]"
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 backdrop-blur-xs p-4">
            <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FFFDF4] border-2 border-zinc-900 shadow-[8px_8px_0px_#18181B] text-zinc-950 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b-2 border-zinc-900 bg-[#FFD426]">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-[#881337] text-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]">
                            <LuShieldAlert size={24} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-black uppercase tracking-tight text-zinc-950">
                                    Anti-Cheat Proctoring Dashboard
                                </h2>
                                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-white text-zinc-950 border border-zinc-900">
                                    LIVE MONITOR
                                </span>
                            </div>
                            <p className="text-xs font-medium text-zinc-800">
                                Real-time candidate behavior, paste telemetry, cadence & AI stylometry analysis
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsDashboardOpen(false)}
                        className="p-2 rounded-lg bg-white border-2 border-zinc-900 text-zinc-950 hover:bg-zinc-100 shadow-[2px_2px_0px_#18181B] transition-all"
                    >
                        <LuX size={18} />
                    </button>
                </div>

                {/* Content Body */}
                <div className="flex-1 overflow-y-auto bg-graph-paper p-6 flex flex-col gap-6">
                    {/* Top Row: Cheat Score Meter & Live Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Cheat Score Meter */}
                        <div className="md:col-span-2 p-5 rounded-xl bg-white border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] flex flex-col justify-between">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-black text-zinc-700 uppercase tracking-wider">
                                        Cheating Probability Score
                                    </span>
                                </div>
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border-2 ${getRiskColor(riskLevel)}`}>
                                    {riskLevel} RISK
                                </span>
                            </div>

                            <div className="flex items-baseline gap-3 my-2">
                                <span className="text-5xl font-black tracking-tight text-zinc-950">{cheatScore}%</span>
                                <span className="text-xs text-zinc-600 font-semibold">
                                    {cheatScore >= 70
                                        ? "High probability candidate is using AI, phone or pasting code"
                                        : cheatScore >= 30
                                        ? "Moderate anomalies detected in typing cadence or window focus"
                                        : "Normal natural human problem-solving behavior"}
                                </span>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full h-3.5 rounded-full bg-zinc-200 overflow-hidden p-0.5 border-2 border-zinc-900 mt-2">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${getRiskBarColor(cheatScore)}`}
                                    style={{ width: `${Math.max(5, Math.min(100, cheatScore))}%` }}
                                />
                            </div>
                        </div>

                        {/* Room & AI Lock Controls */}
                        <div className="p-5 rounded-xl bg-white border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] flex flex-col justify-between">
                            <div>
                                <span className="text-xs font-black text-zinc-700 uppercase tracking-wider block mb-2">
                                    Candidate AI Controls
                                </span>
                                <p className="text-xs text-zinc-600 mb-4 font-medium">
                                    Toggle whether the candidate can access Code Buddy and Copilot assistance.
                                </p>
                            </div>

                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => toggleAiDisabled(!aiDisabled)}
                                    className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-black transition-all border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] ${
                                        aiDisabled
                                            ? "bg-[#881337] text-white hover:bg-[#9F1239]"
                                            : "bg-[#10B981] text-zinc-950 hover:brightness-105"
                                    }`}
                                >
                                    {aiDisabled ? <LuLock size={15} /> : <LuUnlock size={15} />}
                                    <span>{aiDisabled ? "AI Locked for Candidate" : "AI Unlocked for Candidate"}</span>
                                </button>
                                <button
                                    onClick={clearEvents}
                                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-zinc-700 bg-[#FFFDF4] border-2 border-zinc-900 hover:bg-zinc-100 transition-colors"
                                >
                                    <LuTrash2 size={13} />
                                    <span>Reset Telemetry Flags</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Telemetry Stat Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-xl bg-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 mb-1">
                                <LuClipboard size={14} className="text-zinc-900" />
                                <span>Code Pastes</span>
                            </div>
                            <div className="text-2xl font-black text-zinc-950">{telemetry.pasteCount}</div>
                            <div className="text-[11px] font-medium text-zinc-600 mt-0.5">
                                Max: {telemetry.largestPasteChars} chars ({telemetry.largestPasteLines} lines)
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 mb-1">
                                <LuEye size={14} className="text-[#881337]" />
                                <span>Tab Switches / Blur</span>
                            </div>
                            <div className="text-2xl font-black text-zinc-950">{telemetry.tabSwitchCount}</div>
                            <div className="text-[11px] font-medium text-zinc-600 mt-0.5">
                                Away time: {telemetry.totalAwaySeconds}s total
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 mb-1">
                                <LuActivity size={14} className="text-emerald-700" />
                                <span>Typing Cadence</span>
                            </div>
                            <div className="text-2xl font-black text-zinc-950">{telemetry.currentWpm} WPM</div>
                            <div className="text-[11px] font-medium text-zinc-600 mt-0.5">
                                Avg: {telemetry.averageWpm} WPM
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 mb-1">
                                <LuHelpCircle size={14} className="text-zinc-900" />
                                <span>Revision / Backspaces</span>
                            </div>
                            <div className="text-2xl font-black text-zinc-950">
                                {(telemetry.backspaceRatio * 100).toFixed(1)}%
                            </div>
                            <div className="text-[11px] font-medium text-zinc-600 mt-0.5">
                                {telemetry.backspaceCount} corrections / {telemetry.totalKeystrokes} keys
                            </div>
                        </div>
                    </div>

                    {/* Gemini AI Anti-Cheat Stylometry Scan Card */}
                    <div className="p-5 rounded-xl bg-[#FFFDF4] border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <span className="p-2 rounded-lg bg-[#FFD426] text-zinc-950 border-2 border-zinc-900">
                                    <LuScan size={20} />
                                </span>
                                <div>
                                    <h3 className="text-sm font-black uppercase text-zinc-950">
                                        AI Code Stylometry & Anomaly Scan
                                    </h3>
                                    <p className="text-xs font-medium text-zinc-600">
                                        Analyzes ChatGPT boilerplate, textbook variable patterns & generates interviewer quiz questions
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={triggerAICheatScan}
                                disabled={isAnalyzing}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#881337] text-white border-2 border-zinc-900 font-black text-xs shadow-[3px_3px_0px_#18181B] hover:bg-[#9F1239] transition-all disabled:opacity-50"
                            >
                                {isAnalyzing ? (
                                    <>
                                        <LuLoader2 size={14} className="animate-spin" />
                                        <span>Scanning Candidate Code...</span>
                                    </>
                                ) : (
                                    <>
                                        <LuScan size={14} />
                                        <span>Scan Code with AI</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* AI Results */}
                        {aiAnalysis && (
                            <div className="flex flex-col gap-3 pt-3 border-t-2 border-zinc-900/15">
                                <div className="p-3.5 rounded-lg bg-white border-2 border-zinc-900">
                                    <span className="text-xs font-black uppercase text-zinc-700 block mb-1">
                                        AI Assessment Summary
                                    </span>
                                    <p className="text-xs font-medium text-zinc-900 leading-relaxed">{aiAnalysis.summary}</p>
                                </div>

                                {aiAnalysis.reasons?.length > 0 && (
                                    <div className="flex flex-col gap-1.5">
                                        <span className="text-xs font-black uppercase text-zinc-800">
                                            Identified Red Flags & Anomalies:
                                        </span>
                                        <ul className="flex flex-col gap-1">
                                            {aiAnalysis.reasons.map((r, i) => (
                                                <li
                                                    key={i}
                                                    className="text-xs font-semibold text-[#881337] flex items-start gap-1.5"
                                                >
                                                    <span className="font-black">[FLAG]</span>
                                                    <span>{r}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {aiAnalysis.suspiciousSnippets?.length > 0 && (
                                    <div className="flex flex-col gap-1.5">
                                        <span className="text-xs font-black uppercase text-zinc-800">
                                            Suspicious Code Artifacts:
                                        </span>
                                        <div className="flex flex-wrap gap-1.5">
                                            {aiAnalysis.suspiciousSnippets.map((s, i) => (
                                                <code
                                                    key={i}
                                                    className="px-2 py-1 rounded bg-[#161618] border border-zinc-900 text-[#FFD426] text-xs font-mono"
                                                >
                                                    {s}
                                                </code>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Interviewer Questions to test the candidate */}
                                {aiAnalysis.interviewerQuestions?.length > 0 && (
                                    <div className="p-3.5 rounded-lg bg-[#ECFDF5] border-2 border-zinc-900 flex flex-col gap-2">
                                        <div className="flex items-center gap-1.5 text-emerald-900 text-xs font-black uppercase">
                                            <LuHelpCircle size={15} />
                                            <span>Suggested Questions to Quiz Candidate (Verify Authorship)</span>
                                        </div>
                                        <ol className="list-decimal list-inside flex flex-col gap-1.5 text-xs text-zinc-900">
                                            {aiAnalysis.interviewerQuestions.map((q, i) => (
                                                <li key={i} className="leading-relaxed font-semibold">
                                                    <span>{q}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Flagged Events Timeline */}
                    <div className="p-5 rounded-xl bg-white border-2 border-zinc-900 shadow-[4px_4px_0px_#18181B] flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-black text-zinc-800 uppercase tracking-wider">
                                Live Flagged Event Stream ({events.length})
                            </h3>
                            <span className="text-[11px] font-semibold text-zinc-500">Auto-updated via WebSocket</span>
                        </div>

                        {events.length === 0 ? (
                            <div className="py-8 text-center text-xs font-medium text-zinc-500">
                                No suspicious flags detected yet. Candidate typing activity will appear here in real-time.
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                                {events.map((e) => (
                                    <div
                                        key={e.id}
                                        className="flex items-start justify-between p-3 rounded-lg bg-[#FFFDF4] border-2 border-zinc-900 text-xs"
                                    >
                                        <div className="flex items-start gap-2.5">
                                            <span className="mt-0.5 px-1.5 py-0.5 rounded bg-[#FFD426] border border-zinc-900 text-[10px] font-black uppercase text-zinc-950">
                                                {e.type === "paste"
                                                    ? "PASTE"
                                                    : e.type === "tab_switch"
                                                    ? "BLUR"
                                                    : e.type === "phone_transcribe_pattern"
                                                    ? "CADENCE"
                                                    : "FLAG"}
                                            </span>
                                            <div>
                                                <div className="font-bold text-zinc-950 flex items-center gap-2">
                                                    <span>{e.title}</span>
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-black border border-zinc-900 ${
                                                            e.severity === "high" || e.severity === "critical"
                                                                ? "bg-[#881337] text-white"
                                                                : "bg-[#FFD426] text-zinc-950"
                                                        }`}
                                                    >
                                                        {e.severity}
                                                    </span>
                                                </div>
                                                <div className="text-zinc-600 font-medium text-[11px] mt-0.5">
                                                    {e.description}
                                                </div>
                                                {e.meta?.snippet && (
                                                    <div className="mt-1.5 p-1.5 rounded bg-[#161618] text-[11px] font-mono text-zinc-100 border border-zinc-900 truncate max-w-md">
                                                        {e.meta.snippet}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-semibold text-zinc-500 flex items-center gap-1 shrink-0 ml-2">
                                            <LuClock size={11} />
                                            {new Date(e.timestamp).toLocaleTimeString()}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ProctorDashboard
