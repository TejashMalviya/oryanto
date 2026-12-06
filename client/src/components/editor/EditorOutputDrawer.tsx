import React, { useState, useEffect } from "react"
import { useRunCode } from "@/context/RunCodeContext"
import { useCodeBuddy } from "@/context/CodeBuddyContext"
import { useProctor } from "@/context/ProctorContext"
import { useAppContext } from "@/context/AppContext"
import { USER_ROLE, ROOM_MODE } from "@/types/user"
import { LuX, LuCopy, LuTrash2, LuCheck, LuTerminal, LuBug, LuLoader2, LuRefreshCw } from "react-icons/lu"
import ReactMarkdown from "react-markdown"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism"
import toast from "react-hot-toast"

export const EditorOutputDrawer: React.FC = () => {
    const { isOutputOpen, setIsOutputOpen, output, isRunning, input, setInput, clearOutput } = useRunCode()
    const { errorExplanation, isExplaining, explainCodeError } = useCodeBuddy()
    const { isInterviewMode, isCandidate, aiDisabled } = useProctor()
    const { currentUser } = useAppContext()
    const [activeTab, setActiveTab] = useState<"output" | "stdin" | "diagnosis">("output")
    const [copied, setCopied] = useState(false)

    const isInterviewSession =
        isInterviewMode ||
        currentUser?.roomMode === ROOM_MODE.INTERVIEW ||
        currentUser?.role === USER_ROLE.INTERVIEWER ||
        currentUser?.role === USER_ROLE.CANDIDATE

    const isUserCandidate = isCandidate || currentUser?.role === USER_ROLE.CANDIDATE
    const hideAiDiagnosis = isUserCandidate && isInterviewSession && aiDisabled

    useEffect(() => {
        if (hideAiDiagnosis && activeTab === "diagnosis") {
            setActiveTab("output")
        }
    }, [hideAiDiagnosis, activeTab])

    if (!isOutputOpen) return null

    const handleCopy = () => {
        if (!output) return
        navigator.clipboard.writeText(output)
        setCopied(true)
        toast.success("Output copied!")
        setTimeout(() => setCopied(false), 2000)
    }

    const handleExplain = async () => {
        setActiveTab("diagnosis")
        await explainCodeError(output)
    }

    const hasError = output.toLowerCase().includes("error") || output.toLowerCase().includes("exception") || output.toLowerCase().includes("failed")

    return (
        <div className="w-full bg-[#161618] border-t-2 border-zinc-900 flex flex-col shrink-0 transition-all z-20 shadow-2xl h-64 min-h-[180px] max-h-[50vh] select-none">
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#FFFDF4] border-b-2 border-zinc-900 text-xs text-zinc-900">
                {/* Tabs */}
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 font-extrabold text-zinc-950 mr-2 uppercase tracking-tight">
                        <LuTerminal size={14} />
                        <span>Terminal</span>
                    </div>

                    <button
                        onClick={() => setActiveTab("output")}
                        className={`px-2.5 py-1 rounded-md font-bold border-2 transition-colors ${
                            activeTab === "output"
                                ? "bg-[#FFD426] text-zinc-950 border-zinc-900"
                                : "border-transparent text-zinc-600 hover:text-zinc-950"
                        }`}
                    >
                        Output
                        {isRunning && <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />}
                    </button>

                    <button
                        onClick={() => setActiveTab("stdin")}
                        className={`px-2.5 py-1 rounded-md font-bold border-2 transition-colors ${
                            activeTab === "stdin"
                                ? "bg-[#FFD426] text-zinc-950 border-zinc-900"
                                : "border-transparent text-zinc-600 hover:text-zinc-950"
                        }`}
                    >
                        Input (stdin)
                        {input.length > 0 && <span className="ml-1 text-[10px] text-[#D81B60]">●</span>}
                    </button>

                    {!hideAiDiagnosis && (
                        <button
                            onClick={() => setActiveTab("diagnosis")}
                            className={`px-2.5 py-1 rounded-md font-bold border-2 flex items-center gap-1 transition-colors ${
                                activeTab === "diagnosis"
                                    ? "bg-[#D81B60] text-white border-zinc-900"
                                    : "border-transparent text-zinc-600 hover:text-[#D81B60]"
                            }`}
                        >
                            <LuBug size={13} />
                            <span>Check Code</span>
                            {errorExplanation && <span className="w-1.5 h-1.5 rounded-full bg-[#FFD426]" />}
                        </button>
                    )}
                </div>

                {/* Right controls */}
                <div className="flex items-center gap-1.5">
                    {!hideAiDiagnosis && hasError && activeTab !== "diagnosis" && (
                        <button
                            onClick={handleExplain}
                            disabled={isExplaining}
                            className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#D81B60] text-white border-2 border-zinc-900 text-[11px] font-bold"
                        >
                            {isExplaining ? <LuLoader2 size={12} className="animate-spin" /> : <LuBug size={12} />}
                            Explain Error
                        </button>
                    )}
                    {activeTab === "output" && (
                        <>
                            <button
                                onClick={handleCopy}
                                className="p-1 rounded border border-zinc-900/20 text-zinc-700 hover:text-zinc-950 hover:bg-[#FFD426] transition-colors"
                                title="Copy output"
                            >
                                {copied ? <LuCheck size={14} className="text-emerald-700" /> : <LuCopy size={14} />}
                            </button>
                            <button
                                onClick={clearOutput}
                                className="p-1 rounded border border-zinc-900/20 text-zinc-700 hover:text-zinc-950 hover:bg-[#FFD426] transition-colors"
                                title="Clear output"
                            >
                                <LuTrash2 size={14} />
                            </button>
                        </>
                    )}
                    <button
                        onClick={() => setIsOutputOpen(false)}
                        className="p-1 rounded border border-zinc-900/20 text-zinc-700 hover:text-zinc-950 hover:bg-[#FFD426] transition-colors"
                        title="Close console"
                    >
                        <LuX size={15} />
                    </button>
                </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-auto p-3 font-mono text-xs select-text">
                {activeTab === "output" ? (
                    output ? (
                        <pre className="whitespace-pre-wrap text-gray-200 leading-relaxed font-mono">{output}</pre>
                    ) : (
                        <div className="text-gray-500 italic py-2">
                            {isRunning ? "Executing program..." : "No output yet. Click 'Run' to execute code."}
                        </div>
                    )
                ) : activeTab === "stdin" ? (
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Provide standard input (stdin) for your program here..."
                        className="w-full h-full bg-transparent text-gray-200 placeholder-gray-600 outline-none resize-none font-mono"
                    />
                ) : (
                    /* Diagnosis Tab */
                    <div className="h-full flex flex-col">
                        {isExplaining ? (
                            <div className="flex items-center justify-center h-full gap-2 text-amber-300 py-6">
                                <LuLoader2 size={18} className="animate-spin" />
                                <span className="text-xs font-medium font-sans">
                                    Code Buddy is diagnosing your code & error...
                                </span>
                            </div>
                        ) : errorExplanation ? (
                            <div className="space-y-3 font-sans text-xs">
                                <div className="flex items-center justify-between pb-1.5 border-b border-amber-500/20">
                                    <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                                        <LuBug size={14} />
                                        <span>Code Buddy Error Diagnosis</span>
                                    </div>
                                    <button
                                        onClick={handleExplain}
                                        className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-amber-300 transition-colors"
                                    >
                                        <LuRefreshCw size={11} />
                                        <span>Re-analyze</span>
                                    </button>
                                </div>
                                <div className="text-gray-200 leading-relaxed">
                                    <ReactMarkdown
                                        components={{
                                            code({ inline, className, children, ...props }: any) {
                                                const match = /language-(\w+)/.exec(className || "")
                                                const language = match ? match[1] : "javascript"
                                                return !inline ? (
                                                    <SyntaxHighlighter
                                                        style={dracula}
                                                        language={language}
                                                        PreTag="pre"
                                                        className="!m-0 !mt-1.5 !mb-1.5 !rounded-lg !bg-gray-900 !p-2 !text-xs font-mono"
                                                    >
                                                        {String(children).replace(/\n$/, "")}
                                                    </SyntaxHighlighter>
                                                ) : (
                                                    <code className="bg-gray-800 text-amber-300 px-1 py-0.5 rounded text-[11px] font-mono" {...props}>
                                                        {children}
                                                    </code>
                                                )
                                            },
                                            p({ children }) {
                                                return <p className="mb-2 last:mb-0">{children}</p>
                                            },
                                        }}
                                    >
                                        {errorExplanation}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-center py-4 font-sans text-gray-400 gap-2">
                                <LuBug size={24} className="text-amber-400/60" />
                                <p className="text-xs">
                                    Stuck or writing code wrongly? Let Code Buddy inspect your code and explain what is wrong.
                                </p>
                                <button
                                    onClick={handleExplain}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold transition-colors mt-1"
                                >
                                    <LuBug size={13} />
                                    <span>Explain What's Wrong</span>
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default EditorOutputDrawer
