import { useCodeBuddy } from "@/context/CodeBuddyContext"
import useResponsive from "@/hooks/useResponsive"
import ReactMarkdown from "react-markdown"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism"
import { LuTerminal, LuCompass, LuCode, LuBug } from "react-icons/lu"

function CodeBuddyView() {
    const { viewHeight } = useResponsive()
    const {
        isEnabled,
        setIsEnabled,
        problemStatement,
        setProblemStatement,
        autoCompleteEnabled,
        setAutoCompleteEnabled,
        hintMode,
        setHintMode,
        helpHistory,
        requestHelp,
        explainCodeError,
        isLoading,
        isExplaining,
    } = useCodeBuddy()

    return (
        <div
            className="flex max-h-full w-full flex-col gap-4 p-4 overflow-y-auto text-zinc-900"
            style={{ height: viewHeight }}
        >
            <div className="flex flex-col gap-1">
                <h1 className="view-title flex items-center gap-2">
                    <LuTerminal size={18} />
                    <span>Code Assistant</span>
                </h1>
                <p className="text-xs text-zinc-600 font-medium">Opt-in guidance, inline lines, and debugging</p>
            </div>

            {/* Master Opt-In Toggle */}
            <div className="flex items-center justify-between bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] p-3 rounded-lg">
                <span className="text-sm font-bold text-zinc-950">Activate Assist Mode</span>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={isEnabled}
                        onChange={(e) => setIsEnabled(e.target.checked)}
                    />
                    <div className="w-10 h-5 bg-zinc-200 border-2 border-zinc-900 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-zinc-900 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FFD426]"></div>
                </label>
            </div>

            {/* Problem Statement Area */}
            <div className="flex flex-col gap-1.5">
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-700">Problem Context</label>
                <textarea
                    className="bg-white border-2 border-zinc-900 p-2.5 text-xs text-zinc-950 placeholder-zinc-400 outline-none rounded-lg w-full min-h-[100px] resize-y"
                    placeholder="Paste problem details here..."
                    value={problemStatement}
                    onChange={(e) => setProblemStatement(e.target.value)}
                    disabled={!isEnabled}
                />
            </div>

            {/* Settings Section */}
            <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between bg-white border-2 border-zinc-900 p-3 rounded-lg">
                    <span className="text-xs font-bold text-zinc-900">Inline Ghost Text</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={autoCompleteEnabled}
                            onChange={(e) => setAutoCompleteEnabled(e.target.checked)}
                            disabled={!isEnabled}
                        />
                        <div className="w-9 h-5 bg-zinc-200 border-2 border-zinc-900 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-4 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-zinc-900 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FFD426]"></div>
                    </label>
                </div>

                <div className="flex gap-2">
                    <button
                        className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg p-2 text-xs font-bold border-2 border-zinc-900 transition-colors ${
                            hintMode === "code"
                                ? "bg-[#FFD426] text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                : "bg-white text-zinc-700 hover:bg-zinc-100"
                        }`}
                        onClick={() => setHintMode("code")}
                        disabled={!isEnabled}
                    >
                        <LuCode size={14} />
                        <span>Code</span>
                    </button>
                    <button
                        className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg p-2 text-xs font-bold border-2 border-zinc-900 transition-colors ${
                            hintMode === "hint"
                                ? "bg-[#FFD426] text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                : "bg-white text-zinc-700 hover:bg-zinc-100"
                        }`}
                        onClick={() => setHintMode("hint")}
                        disabled={!isEnabled}
                    >
                        <LuCompass size={14} />
                        <span>Hint</span>
                    </button>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col gap-2">
                <button
                    className="bg-[#881337] hover:bg-[#700e2c] border-2 border-zinc-900 p-2 text-xs font-bold text-white rounded-lg shadow-[2px_2px_0px_#18181B] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    onClick={() => requestHelp()}
                    disabled={!isEnabled || isLoading}
                >
                    {isLoading ? "Analyzing..." : "Suggest Next Step"}
                </button>
                <button
                    className="flex items-center justify-center gap-1.5 bg-white hover:bg-[#FFD426] border-2 border-zinc-900 p-2 text-xs font-bold text-zinc-950 rounded-lg shadow-[2px_2px_0px_#18181B] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    onClick={() => explainCodeError()}
                    disabled={!isEnabled || isExplaining}
                >
                    <LuBug size={13} />
                    <span>{isExplaining ? "Checking..." : "Check Current Code"}</span>
                </button>
            </div>

            {/* History */}
            <div className="flex flex-col gap-2 flex-grow min-h-[180px]">
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-700">Session Log</label>
                <div className="bg-white border-2 border-zinc-900 rounded-lg p-3 flex-grow overflow-y-auto min-h-[140px]">
                    {!helpHistory || helpHistory.length === 0 ? (
                        <p className="text-zinc-500 text-xs text-center mt-4">
                            Activate Assist Mode above and request help when needed.
                        </p>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {helpHistory.map((msg) => (
                                <div key={msg.id} className="flex flex-col gap-1 border-b border-zinc-200 pb-2.5 last:border-none">
                                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
                                        <span>{msg.type === "buddy" ? "Assistant" : "User"}</span>
                                        <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                                    </div>
                                    <div className="text-zinc-900 text-xs">
                                        <ReactMarkdown
                                            components={{
                                                code({ inline, className, children, ...props }: any) {
                                                    const match = /language-(\w+)/.exec(className || "")
                                                    return !inline && match ? (
                                                        <SyntaxHighlighter
                                                            style={dracula}
                                                            language={match[1]}
                                                            PreTag="div"
                                                            {...props}
                                                        >
                                                            {String(children).replace(/\n$/, "")}
                                                        </SyntaxHighlighter>
                                                    ) : (
                                                        <code className={className} {...props}>
                                                            {children}
                                                        </code>
                                                    )
                                                },
                                            }}
                                        >
                                            {msg.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default CodeBuddyView
