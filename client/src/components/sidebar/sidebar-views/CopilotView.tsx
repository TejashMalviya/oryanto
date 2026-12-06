import { useCopilot } from "@/context/CopilotContext"
import { useFileSystem } from "@/context/FileContext"
import { useSocket } from "@/context/SocketContext"
import useResponsive from "@/hooks/useResponsive"
import { SocketEvent } from "@/types/socket"
import toast from "react-hot-toast"
import { LuClipboardPaste, LuCopy, LuRepeat } from "react-icons/lu"
import ReactMarkdown from "react-markdown"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism"

import { useProctor } from "@/context/ProctorContext"
import { LuLock } from "react-icons/lu"

function CopilotView() {
    const { socket } = useSocket()
    const { viewHeight } = useResponsive()
    const { generateCode, output, isRunning, setInput } = useCopilot()
    const { activeFile, updateFileContent, setActiveFile } = useFileSystem()
    const { isCandidate, isInterviewMode, aiDisabled } = useProctor()

    if (isCandidate && isInterviewMode && aiDisabled) {
        return (
            <div
                className="flex max-h-full min-h-[400px] w-full flex-col items-center justify-center gap-3 p-6 text-center text-zinc-900"
                style={{ height: viewHeight }}
            >
                <div className="p-3 rounded-full bg-[#FFD426] text-zinc-950 border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                    <LuLock size={26} />
                </div>
                <h2 className="text-sm font-extrabold uppercase tracking-tight text-zinc-950">Assistant Locked</h2>
                <p className="text-xs text-zinc-600 leading-relaxed max-w-xs">
                    Code generation and hints are disabled by the interviewer for this session.
                </p>
            </div>
        )
    }

    const copyOutput = async () => {
        try {
            const content = output.replace(/```[\w]*\n?/g, "").trim()
            await navigator.clipboard.writeText(content)
            toast.success("Output copied to clipboard")
        } catch (error) {
            toast.error("Unable to copy output to clipboard")
            console.log(error)
        }
    }

    const pasteCodeInFile = () => {
        if (activeFile) {
            const fileContent = activeFile.content
                ? `${activeFile.content}\n`
                : ""
            const content = `${fileContent}${output.replace(/```[\w]*\n?/g, "").trim()}`
            updateFileContent(activeFile.id, content)
            // Update the content of the active file if it's the same file
            setActiveFile({ ...activeFile, content })
            toast.success("Code pasted successfully")
            // Emit the FILE_UPDATED event to the server
            socket.emit(SocketEvent.FILE_UPDATED, {
                fileId: activeFile.id,
                newContent: content,
            })
        }
    }

    const replaceCodeInFile = () => {
        if (activeFile) {
            const isConfirmed = confirm(
                `Are you sure you want to replace the code in the file?`,
            )
            if (!isConfirmed) return
            const content = output.replace(/```[\w]*\n?/g, "").trim()
            updateFileContent(activeFile.id, content)
            // Update the content of the active file if it's the same file
            setActiveFile({ ...activeFile, content })
            toast.success("Code replaced successfully")
            // Emit the FILE_UPDATED event to the server
            socket.emit(SocketEvent.FILE_UPDATED, {
                fileId: activeFile.id,
                newContent: content,
            })
        }
    }

    return (
        <div
            className="flex max-h-full min-h-[400px] w-full flex-col gap-3 p-4 text-zinc-900"
            style={{ height: viewHeight }}
        >
            <h1 className="view-title">Code Generator</h1>
            <textarea
                className="min-h-[120px] w-full rounded-lg border-2 border-zinc-900 bg-white p-2.5 text-xs text-zinc-950 placeholder-zinc-400 outline-none shadow-[2px_2px_0px_#18181B]"
                placeholder="Describe the code or function you want to generate..."
                onChange={(e) => setInput(e.target.value)}
            />
            <button
                className="mt-1 flex w-full justify-center rounded-lg border-2 border-zinc-900 bg-[#FFD426] hover:bg-[#f5c70f] p-2.5 text-xs font-extrabold uppercase tracking-wide text-zinc-950 shadow-[3px_3px_0px_#18181B] active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={generateCode}
                disabled={isRunning}
            >
                {isRunning ? "Generating..." : "Generate Code"}
            </button>
            {output && (
                <div className="flex justify-end gap-3 pt-1">
                    <button title="Copy Output" onClick={copyOutput} className="p-1.5 rounded border border-zinc-900 bg-white hover:bg-[#FFD426]">
                        <LuCopy size={16} className="text-zinc-950" />
                    </button>
                    <button
                        title="Replace code in file"
                        onClick={replaceCodeInFile}
                        className="p-1.5 rounded border border-zinc-900 bg-white hover:bg-[#FFD426]"
                    >
                        <LuRepeat size={16} className="text-zinc-950" />
                    </button>
                    <button
                        title="Paste code in file"
                        onClick={pasteCodeInFile}
                        className="p-1.5 rounded border border-zinc-900 bg-white hover:bg-[#FFD426]"
                    >
                        <LuClipboardPaste size={16} className="text-zinc-950" />
                    </button>
                </div>
            )}
            <div className="h-full rounded-lg w-full overflow-y-auto p-0">
                <ReactMarkdown
                    components={{
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        code({ inline, className, children, ...props }: any) {
                            const match = /language-(\w+)/.exec(className || "")
                            const language = match ? match[1] : "javascript" // Default to JS

                            return !inline ? (
                                <SyntaxHighlighter
                                    style={dracula}
                                    language={language}
                                    PreTag="pre"
                                    className="!m-0 !h-full !rounded-lg !bg-gray-900 !p-2"
                                >
                                    {String(children).replace(/\n$/, "")}
                                </SyntaxHighlighter>
                            ) : (
                                <code className={className} {...props}>
                                    {children}
                                </code>
                            )
                        },
                        pre({ children }) {
                            return <pre className="h-full">{children}</pre>
                        },
                    }}
                >
                    {output}
                </ReactMarkdown>
            </div>
        </div>
    )
}

export default CopilotView
