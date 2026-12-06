import { useEffect, useMemo, useState } from "react"
import { LuPlay, LuTerminal, LuUsers } from "react-icons/lu"

interface CodeToken {
    text: string
    className: string
}

interface TerminalSnippet {
    id: string
    filename: string
    language: string
    peerName: string
    peerColor: string
    peerLine: number
    command: string
    execTime: string
    lines: CodeToken[][]
    outputs: { text: string; className: string }[]
}

const SNIPPETS: TerminalSnippet[] = [
    {
        id: "java",
        filename: "Main.java",
        language: "JAVA 17",
        peerName: "Maya",
        peerColor: "#D81B60",
        peerLine: 2,
        command: "javac Main.java && java Main",
        execTime: "8ms",
        lines: [
            [
                { text: "public class ", className: "text-emerald-400" },
                { text: "Main", className: "text-amber-300 font-semibold" },
                { text: " {", className: "text-zinc-200" },
            ],
            [
                { text: "  public static void ", className: "text-emerald-400" },
                { text: "main", className: "text-sky-300" },
                { text: "(String[] args) {", className: "text-zinc-200" },
            ],
            [
                { text: "    System.out.", className: "text-zinc-200" },
                { text: "println", className: "text-sky-300" },
                { text: "(", className: "text-zinc-200" },
                { text: '"Synced with 2 peers!"', className: "text-[#FFD426]" },
                { text: ");", className: "text-zinc-200" },
            ],
            [{ text: "  }", className: "text-zinc-200" }],
            [{ text: "}", className: "text-zinc-200" }],
        ],
        outputs: [
            { text: "✓ Compiled Main.java -> Main.class", className: "text-emerald-400" },
            { text: "> Synced with 2 peers!", className: "text-zinc-100 font-semibold" },
        ],
    },
    {
        id: "python",
        filename: "sync.py",
        language: "PYTHON 3",
        peerName: "Alex",
        peerColor: "#10B981",
        peerLine: 1,
        command: "python3 sync.py",
        execTime: "4ms",
        lines: [
            [
                { text: "def ", className: "text-pink-400" },
                { text: "broadcast_patch", className: "text-sky-300" },
                { text: "(room, delta):", className: "text-zinc-200" },
            ],
            [
                { text: "  peers = ", className: "text-zinc-200" },
                { text: "room.active_sockets", className: "text-amber-300" },
                { text: "()", className: "text-zinc-200" },
            ],
            [
                { text: "  ", className: "text-zinc-200" },
                { text: "print", className: "text-emerald-400" },
                { text: "(", className: "text-zinc-200" },
                { text: 'f"Patched {len(peers)} editors"', className: "text-[#FFD426]" },
                { text: ")", className: "text-zinc-200" },
            ],
            [
                { text: "", className: "text-zinc-200" },
            ],
            [
                { text: "broadcast_patch", className: "text-sky-300" },
                { text: "(", className: "text-zinc-200" },
                { text: '"room-7x"', className: "text-[#FFD426]" },
                { text: ", ", className: "text-zinc-200" },
                { text: "42", className: "text-purple-300" },
                { text: ")", className: "text-zinc-200" },
            ],
        ],
        outputs: [
            { text: "⚡ Socket stream connected (3ms RTT)", className: "text-sky-300" },
            { text: "> Patched 3 editors", className: "text-zinc-100 font-semibold" },
        ],
    },
    {
        id: "typescript",
        filename: "collab.ts",
        language: "TS + NODE 24",
        peerName: "Riya",
        peerColor: "#4F46E5",
        peerLine: 2,
        command: "ts-node collab.ts",
        execTime: "6ms",
        lines: [
            [
                { text: "type ", className: "text-pink-400" },
                { text: "Cursor", className: "text-amber-300" },
                { text: " = { line: ", className: "text-zinc-200" },
                { text: "number", className: "text-emerald-400" },
                { text: "; user: ", className: "text-zinc-200" },
                { text: "string", className: "text-emerald-400" },
                { text: " }", className: "text-zinc-200" },
            ],
            [
                { text: "const ", className: "text-pink-400" },
                { text: "cursor", className: "text-sky-300" },
                { text: ": Cursor = { line: ", className: "text-zinc-200" },
                { text: "14", className: "text-purple-300" },
                { text: ", user: ", className: "text-zinc-200" },
                { text: '"Riya"', className: "text-[#FFD426]" },
                { text: " }", className: "text-zinc-200" },
            ],
            [
                { text: "console.", className: "text-zinc-200" },
                { text: "log", className: "text-sky-300" },
                { text: "(", className: "text-zinc-200" },
                { text: "`[SYNC] ${cursor.user}@L${cursor.line}`", className: "text-[#FFD426]" },
                { text: ")", className: "text-zinc-200" },
            ],
            [{ text: "// Verified zero-conflict merge", className: "text-zinc-500 italic" }],
            [{ text: "", className: "text-zinc-200" }],
        ],
        outputs: [
            { text: "✓ Typecheck passed (0 errors)", className: "text-emerald-400" },
            { text: "> [SYNC] Riya@L14", className: "text-zinc-100 font-semibold" },
        ],
    },
]

type Phase = "typing-code" | "typing-cmd" | "running" | "output"

export default function LiveTerminalPreview() {
    const [activeIdx, setActiveIdx] = useState(0)
    const [phase, setPhase] = useState<Phase>("typing-code")
    const [typedCodeChars, setTypedCodeChars] = useState(0)
    const [typedCmdChars, setTypedCmdChars] = useState(0)
    const [visibleOutputs, setVisibleOutputs] = useState(0)
    const [spinnerTick, setSpinnerTick] = useState(0)
    const [runNonce, setRunNonce] = useState(0)

    const snippet = SNIPPETS[activeIdx]

    const lineLengths = useMemo(
        () => snippet.lines.map((line) => line.reduce((sum, tok) => sum + tok.text.length, 0)),
        [snippet],
    )
    const totalCodeChars = useMemo(
        () => lineLengths.reduce((sum, len) => sum + len, 0),
        [lineLengths],
    )

    const selectSnippet = (idx: number) => {
        setActiveIdx(idx)
        setPhase("typing-code")
        setTypedCodeChars(0)
        setTypedCmdChars(0)
        setVisibleOutputs(0)
        setRunNonce((n) => n + 1)
    }

    const replayRun = () => {
        setPhase("typing-cmd")
        setTypedCodeChars(totalCodeChars)
        setTypedCmdChars(0)
        setVisibleOutputs(0)
        setRunNonce((n) => n + 1)
    }

    // Main animation state machine
    useEffect(() => {
        if (phase === "typing-code") {
            if (typedCodeChars < totalCodeChars) {
                const delay = typedCodeChars % 7 === 0 ? 34 : 20
                const timer = setTimeout(() => {
                    setTypedCodeChars((c) => Math.min(totalCodeChars, c + 1))
                }, delay)
                return () => clearTimeout(timer)
            }
            const timer = setTimeout(() => setPhase("typing-cmd"), 260)
            return () => clearTimeout(timer)
        }

        if (phase === "typing-cmd") {
            if (typedCmdChars < snippet.command.length) {
                const timer = setTimeout(() => {
                    setTypedCmdChars((c) => c + 1)
                }, 28)
                return () => clearTimeout(timer)
            }
            const timer = setTimeout(() => setPhase("running"), 180)
            return () => clearTimeout(timer)
        }

        if (phase === "running") {
            const spinInterval = setInterval(() => {
                setSpinnerTick((s) => (s + 1) % 4)
            }, 95)
            const doneTimer = setTimeout(() => {
                clearInterval(spinInterval)
                setPhase("output")
                setVisibleOutputs(1)
            }, 620)
            return () => {
                clearInterval(spinInterval)
                clearTimeout(doneTimer)
            }
        }

        if (phase === "output") {
            if (visibleOutputs < snippet.outputs.length) {
                const timer = setTimeout(() => {
                    setVisibleOutputs((v) => v + 1)
                }, 240)
                return () => clearTimeout(timer)
            }
            const nextTimer = setTimeout(() => {
                const next = (activeIdx + 1) % SNIPPETS.length
                setActiveIdx(next)
                setPhase("typing-code")
                setTypedCodeChars(0)
                setTypedCmdChars(0)
                setVisibleOutputs(0)
            }, 2600)
            return () => clearTimeout(nextTimer)
        }
    }, [
        activeIdx,
        phase,
        runNonce,
        snippet.command.length,
        snippet.outputs.length,
        totalCodeChars,
        typedCmdChars,
        typedCodeChars,
        visibleOutputs,
    ])

    const spinnerFrames = ["⠋", "⠙", "⠹", "⠸"]

    // Compute how much of each line is visible given typedCodeChars
    let remaining = typedCodeChars
    let activeCursorLine = snippet.lines.length - 1
    const renderedLines = snippet.lines.map((tokens, lineIndex) => {
        const lineLen = lineLengths[lineIndex]
        const showCount = Math.max(0, Math.min(lineLen, remaining))
        const isLineBeingTyped = remaining >= 0 && remaining <= lineLen && phase === "typing-code"
        if (isLineBeingTyped) {
            activeCursorLine = lineIndex
        }
        remaining -= lineLen

        let tokenRemaining = showCount
        const visibleTokens: CodeToken[] = []
        for (const tok of tokens) {
            if (tokenRemaining <= 0) break
            const slice = tok.text.slice(0, tokenRemaining)
            if (slice.length > 0) {
                visibleTokens.push({ text: slice, className: tok.className })
            }
            tokenRemaining -= tok.text.length
        }

        return {
            lineIndex,
            visibleTokens,
            hasStarted: showCount > 0 || lineIndex === 0 || (remaining + lineLen >= 0 && phase === "typing-code"),
            showCaret: isLineBeingTyped,
        }
    })

    return (
        <div className="rounded-xl bg-[var(--lp-term-bg,#161618)] border-2 border-[var(--lp-border,#18181B)] font-mono text-xs text-zinc-200 shadow-[5px_5px_0px_var(--lp-shadow,#18181B)] overflow-hidden transition-colors duration-300">
            {/* Window Title & File Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--lp-term-header,#1D1D21)] border-b border-zinc-800 px-3.5 py-2 text-[11px] transition-colors duration-300">
                <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#D81B60]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#FFD426]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                    </span>

                    <div className="flex items-center gap-1 ml-1">
                        {SNIPPETS.map((item, idx) => {
                            const isActive = idx === activeIdx
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => selectSnippet(idx)}
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                                        isActive
                                            ? "bg-zinc-800 text-white border border-zinc-700"
                                            : "text-zinc-500 hover:text-zinc-300"
                                    }`}
                                >
                                    {item.filename}
                                </button>
                            )
                        })}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] text-[var(--lp-term-accent,#FFD426)] font-bold">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                        </span>
                        <LuUsers size={11} className="text-emerald-400" />
                        <span>synced · 2 peers</span>
                    </span>
                    <button
                        type="button"
                        onClick={replayRun}
                        title="Run snippet again"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold transition-colors"
                    >
                        <LuPlay size={9} />
                        <span>Run</span>
                    </button>
                </div>
            </div>

            {/* Live Editor Code Area */}
            <div className="px-3.5 py-2.5 space-y-0.5 text-[11px] leading-5 min-h-[118px]">
                {renderedLines.map(({ lineIndex, visibleTokens, showCaret }) => {
                    const showPeerHere =
                        lineIndex === snippet.peerLine &&
                        (phase !== "typing-code" || activeCursorLine >= snippet.peerLine)
                    return (
                        <div
                            key={`${snippet.id}-${lineIndex}`}
                            className="flex items-center justify-between gap-2 min-h-[20px]"
                        >
                            <div className="flex items-center whitespace-pre overflow-hidden">
                                <span className="text-zinc-600 w-5 shrink-0 select-none">
                                    {lineIndex + 1}
                                </span>
                                <span>
                                    {visibleTokens.map((tok, tIdx) => (
                                        <span key={tIdx} className={tok.className}>
                                            {tok.text}
                                        </span>
                                    ))}
                                    {showCaret && (
                                        <span className="inline-block w-[6px] h-[13px] align-middle bg-[var(--lp-term-accent,#FFD426)] ml-0.5 animate-caret" />
                                    )}
                                </span>
                            </div>

                            {showPeerHere && (
                                <span
                                    className="hidden sm:inline-flex items-center gap-1 px-1.5 py-[1px] rounded text-[9px] font-bold text-white shrink-0 animate-fade-in"
                                    style={{ backgroundColor: snippet.peerColor }}
                                >
                                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                                    {snippet.peerName}
                                </span>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* Live Terminal Execution Drawer */}
            <div className="bg-[var(--lp-term-drawer,#101012)] border-t border-zinc-800 px-3.5 py-2.5 text-[11px] min-h-[78px] flex flex-col justify-between transition-colors duration-300">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-zinc-300 truncate">
                        <LuTerminal size={11} className="text-emerald-400 shrink-0" />
                        <span className="text-emerald-400 font-bold">$</span>
                        <span className="truncate">
                            {phase === "typing-code" ? (
                                <span className="text-zinc-500 italic">waiting for edits...</span>
                            ) : (
                                <>
                                    <span>{snippet.command.slice(0, typedCmdChars)}</span>
                                    {phase === "typing-cmd" && (
                                        <span className="inline-block w-[6px] h-[12px] align-middle bg-emerald-400 ml-0.5 animate-caret" />
                                    )}
                                </>
                            )}
                        </span>
                    </div>

                    <span className="text-[10px] font-bold shrink-0">
                        {phase === "running" && (
                            <span className="text-[var(--lp-term-accent,#FFD426)]">
                                {spinnerFrames[spinnerTick]} running
                            </span>
                        )}
                        {phase === "output" && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                exit 0 · {snippet.execTime}
                            </span>
                        )}
                        {(phase === "typing-code" || phase === "typing-cmd") && (
                            <span className="text-zinc-500">{snippet.language}</span>
                        )}
                    </span>
                </div>

                <div className="mt-1.5 space-y-0.5 min-h-[34px]">
                    {phase === "running" && (
                        <div className="text-zinc-400 flex items-center gap-2">
                            <span className="text-[var(--lp-term-accent,#FFD426)]">{spinnerFrames[spinnerTick]}</span>
                            <span>Executing in isolated sandbox...</span>
                        </div>
                    )}
                    {phase === "output" &&
                        snippet.outputs.slice(0, visibleOutputs).map((out, oIdx) => (
                            <div key={oIdx} className={`${out.className} animate-fade-in`}>
                                {out.text}
                            </div>
                        ))}
                </div>
            </div>
        </div>
    )
}
