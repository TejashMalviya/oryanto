import React from "react"
import { useCodeBuddy } from "@/context/CodeBuddyContext"
import ReactMarkdown from "react-markdown"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism"
import { LuX, LuCompass, LuCode, LuLoader2, LuTerminal, LuCheck, LuBug } from "react-icons/lu"

import { useProctor } from "@/context/ProctorContext"
import { useAppContext } from "@/context/AppContext"
import { USER_ROLE, ROOM_MODE } from "@/types/user"

export const CodeBuddyNotification: React.FC = () => {
    const { isInterviewMode, isCandidate, isInterviewer, aiDisabled } = useProctor()
    const { currentUser } = useAppContext()
    const {
        isEnabled,
        isStuck,
        buddyMessage,
        approachHint,
        nextCodeLine,
        dismissBuddyMessage,
        requestHelp,
        applyNextCodeLine,
        setIsModalOpen,
        isLoading,
        errorExplanation,
        isExplaining,
        explainCodeError,
    } = useCodeBuddy()

    const isInterviewSession =
        isInterviewMode ||
        currentUser?.roomMode === ROOM_MODE.INTERVIEW ||
        currentUser?.role === USER_ROLE.INTERVIEWER ||
        currentUser?.role === USER_ROLE.CANDIDATE

    const isInterviewerUser = isInterviewer || currentUser?.role === USER_ROLE.INTERVIEWER
    const isUserCandidate = isCandidate || currentUser?.role === USER_ROLE.CANDIDATE

    if (!isEnabled || !isStuck || isInterviewerUser || (isUserCandidate && isInterviewSession && aiDisabled)) {
        return null
    }

    const handleRequestCode = async () => {
        await requestHelp("code")
    }

    const handleRequestHint = async () => {
        await requestHelp("hint")
    }

    const handleExplainWrong = async () => {
        await explainCodeError()
    }

    return (
        <div
            className="fixed bottom-14 right-5 z-50 w-96 max-w-[calc(100vw-2.5rem)] rounded-xl bg-[#FFFDF4] border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B] p-4 flex flex-col gap-3 transition-all duration-200 select-none text-zinc-900"
            style={{ animation: "slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
        >
            <style>{`
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>

            {/* Header */}
            <div className="flex justify-between items-center pb-2.5 border-b-2 border-zinc-900">
                <div className="flex items-center gap-2 font-extrabold text-zinc-950">
                    <span className="p-1.5 rounded-md bg-[#FFD426] border-2 border-zinc-900 text-zinc-950">
                        <LuTerminal size={13} />
                    </span>
                    <span className="text-xs uppercase tracking-tight">Code Assistant</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="text-[11px] font-mono font-bold text-zinc-900 px-2 py-0.5 rounded bg-white hover:bg-[#FFD426] border-2 border-zinc-900 transition-colors"
                        title="Problem Context"
                    >
                        Context
                    </button>
                    <button
                        onClick={dismissBuddyMessage}
                        className="p-1 rounded-md text-zinc-700 hover:text-zinc-950 hover:bg-[#FFD426] transition-colors"
                        title="Dismiss"
                    >
                        <LuX size={14} />
                    </button>
                </div>
            </div>

            {/* Body */}
            <div className="text-xs text-zinc-800 max-h-56 overflow-y-auto custom-scrollbar flex flex-col gap-2.5 select-text">
                {buddyMessage && (
                    <div className="leading-relaxed font-medium text-zinc-800">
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
                                            className="!m-0 !mt-1.5 !mb-1.5 !rounded-lg !bg-[#161618] !p-2.5 !text-xs border-2 border-zinc-900"
                                        >
                                            {String(children).replace(/\n$/, "")}
                                        </SyntaxHighlighter>
                                    ) : (
                                        <code className={`${className} bg-[#FFD426]/40 px-1 py-0.5 rounded text-zinc-950 font-mono`} {...props}>
                                            {children}
                                        </code>
                                    )
                                },
                                p({ children }) {
                                    return <p className="mb-1.5 last:mb-0">{children}</p>
                                },
                            }}
                        >
                            {buddyMessage}
                        </ReactMarkdown>
                    </div>
                )}

                {approachHint && approachHint !== buddyMessage && (
                    <div className="p-2.5 rounded-lg bg-[#FFD426]/25 border-2 border-zinc-900 text-zinc-900">
                        <div className="font-bold flex items-center gap-1.5 mb-1 text-[11px] text-zinc-950 uppercase">
                            <LuCompass size={13} />
                            <span>Approach Hint</span>
                        </div>
                        <p className="text-xs leading-relaxed text-zinc-800">{approachHint}</p>
                    </div>
                )}

                {nextCodeLine && (
                    <div className="p-2.5 rounded-lg bg-[#161618] border-2 border-zinc-900 flex flex-col gap-2 text-white">
                        <div className="font-bold flex items-center justify-between text-[11px] text-zinc-300">
                            <span className="flex items-center gap-1.5">
                                <LuCode size={13} className="text-[#FFD426]" />
                                <span>Suggested Snippet</span>
                            </span>
                            <button
                                onClick={applyNextCodeLine}
                                className="flex items-center gap-1 text-[#FFD426] hover:underline font-bold text-[11px]"
                            >
                                <LuCheck size={12} />
                                <span>Insert</span>
                            </button>
                        </div>
                        <pre className="font-mono text-xs bg-black/50 p-2 rounded text-emerald-300 overflow-x-auto border border-zinc-800">
                            {nextCodeLine}
                        </pre>
                    </div>
                )}

                {errorExplanation && (
                    <div className="p-2.5 rounded-lg bg-[#D81B60]/10 border-2 border-zinc-900 text-zinc-900">
                        <div className="font-bold flex items-center gap-1.5 mb-1 text-[11px] text-[#D81B60] uppercase">
                            <LuBug size={13} />
                            <span>Diagnosis</span>
                        </div>
                        <div className="text-xs leading-relaxed">
                            <ReactMarkdown>{errorExplanation}</ReactMarkdown>
                        </div>
                    </div>
                )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-2.5 border-t-2 border-zinc-900">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={handleRequestHint}
                        disabled={isLoading || isExplaining}
                        className="flex items-center justify-center gap-1.5 bg-white hover:bg-[#FFD426] text-zinc-950 py-1.5 px-3 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]"
                    >
                        {isLoading ? <LuLoader2 size={13} className="animate-spin" /> : <LuCompass size={13} />}
                        <span>Hint</span>
                    </button>
                    <button
                        onClick={handleRequestCode}
                        disabled={isLoading || isExplaining}
                        className="flex items-center justify-center gap-1.5 bg-[#FFD426] hover:bg-[#f5c70f] text-zinc-950 py-1.5 px-3 rounded-lg text-xs font-extrabold transition-colors disabled:opacity-50 border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B]"
                    >
                        {isLoading ? <LuLoader2 size={13} className="animate-spin" /> : <LuCode size={13} />}
                        <span>Next Lines</span>
                    </button>
                </div>

                <button
                    onClick={handleExplainWrong}
                    disabled={isLoading || isExplaining}
                    className="w-full flex items-center justify-center gap-1.5 bg-[#881337] hover:bg-[#700e2c] text-white py-1.5 px-3 rounded-lg text-xs font-bold border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] transition-colors disabled:opacity-50"
                >
                    {isExplaining ? <LuLoader2 size={13} className="animate-spin" /> : <LuBug size={13} />}
                    <span>Diagnose Bug</span>
                </button>
            </div>
        </div>
    )
}

export default CodeBuddyNotification
