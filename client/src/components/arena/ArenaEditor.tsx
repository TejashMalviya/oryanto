import { useEffect, useState, useRef, useCallback } from "react"
import CodeMirror from "@uiw/react-codemirror"
import { tokyoNight } from "@uiw/codemirror-theme-tokyo-night"
import { loadLanguage } from "@uiw/codemirror-extensions-langs"
import { useArena } from "@/context/ArenaContext"
import { ARENA_STATUS, PLAYER_STATUS } from "@/types/arena"
import { LuShieldCheck, LuShieldAlert } from "react-icons/lu"
import { toast } from "react-hot-toast"

interface ArenaEditorProps {
    value: string
    onChange: (value: string) => void
    language: string
    onLanguageChange: (lang: string) => void
}

const LANGUAGES = [
    { id: "javascript", name: "JavaScript (Node.js)" },
    { id: "typescript", name: "TypeScript (Node 24)" },
    { id: "python", name: "Python 3" },
    { id: "java", name: "Java 17" },
]

const ArenaEditor = ({ value, onChange, language, onLanguageChange }: ArenaEditorProps) => {
    const { updatePlayerStatus, currentArena } = useArena()
    const [extensions, setExtensions] = useState<any[]>([])

    const telemetryRef = useRef({
        pasteCount: 0,
        largePasteDetected: false,
        pastedChars: 0,
        tabSwitchCount: 0,
        timeAwaySeconds: 0,
        wpm: 0,
        typedChars: 0,
        backspaceCount: 0,
        totalKeystrokes: 0,
        backspaceRatio: 0,
        startTime: 0,
    })
    const [tabSwitches, setTabSwitches] = useState<number>(0)
    const [largePaste, setLargePaste] = useState<boolean>(false)
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)
    const lastPasteTimestampRef = useRef<number>(0)
    const prevLengthRef = useRef<number>(value.length)

    // Keep prevLengthRef aligned with programmatic value updates (e.g. starter template / language change)
    useEffect(() => {
        prevLengthRef.current = value.length
    }, [language])

    useEffect(() => {
        const loadExt = async () => {
            const ext = await loadLanguage(language as any)
            if (ext) {
                setExtensions([ext])
            }
        }
        loadExt()
    }, [language])

    // Track tab switching and window blur
    useEffect(() => {
        let awayStart: number | null = null

        const handleVisibilityChange = () => {
            if (document.hidden) {
                awayStart = Date.now()
                telemetryRef.current.tabSwitchCount += 1
                setTabSwitches(telemetryRef.current.tabSwitchCount)
                if (currentArena?.status === ARENA_STATUS.LIVE) {
                    updatePlayerStatus(PLAYER_STATUS.CODING, undefined, { ...telemetryRef.current })
                }
            } else {
                if (awayStart) {
                    const elapsedSec = Math.round((Date.now() - awayStart) / 1000)
                    telemetryRef.current.timeAwaySeconds += elapsedSec
                    awayStart = null
                }
                if (currentArena?.status === ARENA_STATUS.LIVE) {
                    updatePlayerStatus(PLAYER_STATUS.CODING, undefined, { ...telemetryRef.current })
                }
            }
        }

        const handleWindowBlur = () => {
            if (!awayStart) awayStart = Date.now()
        }

        const handleWindowFocus = () => {
            if (awayStart) {
                const elapsedSec = Math.round((Date.now() - awayStart) / 1000)
                telemetryRef.current.timeAwaySeconds += elapsedSec
                awayStart = null
            }
        }

        document.addEventListener("visibilitychange", handleVisibilityChange)
        window.addEventListener("blur", handleWindowBlur)
        window.addEventListener("focus", handleWindowFocus)

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange)
            window.removeEventListener("blur", handleWindowBlur)
            window.removeEventListener("focus", handleWindowFocus)
        }
    }, [currentArena?.status, updatePlayerStatus])

    // Single deduplicated paste listener
    useEffect(() => {
        const onGlobalPaste = (e: ClipboardEvent) => {
            const text = e.clipboardData?.getData("text") || ""
            if (!text || text.length < 10) return

            const now = Date.now()
            if (now - lastPasteTimestampRef.current < 200) return
            lastPasteTimestampRef.current = now

            telemetryRef.current.pasteCount += 1
            telemetryRef.current.pastedChars += text.length
            if (text.length > 50) {
                telemetryRef.current.largePasteDetected = true
                setLargePaste(true)
                toast.error(`External paste detected (${text.length} chars) — logged to integrity monitor`, {
                    id: "paste-warning",
                    duration: 3000,
                })
            }
            if (currentArena?.status === ARENA_STATUS.LIVE) {
                updatePlayerStatus(PLAYER_STATUS.CODING, undefined, { ...telemetryRef.current })
            }
        }

        window.addEventListener("paste", onGlobalPaste, true)
        return () => {
            window.removeEventListener("paste", onGlobalPaste, true)
        }
    }, [currentArena?.status, updatePlayerStatus])

    // Track real keystrokes & backspaces (crucial for human vs transcription detection)
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        if (e.key === "Backspace" || e.key === "Delete") {
            telemetryRef.current.backspaceCount += 1
            telemetryRef.current.totalKeystrokes += 1
        } else if (e.key.length === 1) {
            telemetryRef.current.totalKeystrokes += 1
        }
        const total = telemetryRef.current.totalKeystrokes
        telemetryRef.current.backspaceRatio = total > 0 ? telemetryRef.current.backspaceCount / total : 0
    }, [])

    // Debounced code change handler
    const handleChange = useCallback((val: string) => {
        onChange(val)

        const delta = val.length - prevLengthRef.current
        prevLengthRef.current = val.length

        // Detect un-intercepted bulk paste (>35 chars in a single edit event outside normal paste window)
        const now = Date.now()
        if (delta > 35 && now - lastPasteTimestampRef.current > 350) {
            lastPasteTimestampRef.current = now
            telemetryRef.current.pasteCount += 1
            telemetryRef.current.pastedChars += delta
            if (delta > 60) {
                telemetryRef.current.largePasteDetected = true
                setLargePaste(true)
            }
        }

        // Only accumulate forward-typed chars toward WPM (not deletions)
        if (delta > 0 && delta <= 15) {
            if (!telemetryRef.current.startTime) {
                telemetryRef.current.startTime = now
            }
            telemetryRef.current.typedChars += delta
            const activeMinutes = Math.max(0.08, (now - telemetryRef.current.startTime) / 60000)
            telemetryRef.current.wpm = Math.round((telemetryRef.current.typedChars / 5) / activeMinutes)
        }

        if (currentArena?.status === ARENA_STATUS.LIVE) {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current)
            }
            debounceTimerRef.current = setTimeout(() => {
                updatePlayerStatus(PLAYER_STATUS.CODING, val, { ...telemetryRef.current })
            }, 450)
        }
    }, [currentArena?.status, onChange, updatePlayerStatus])

    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
        }
    }, [])

    const isReadOnly = currentArena?.status === ARENA_STATUS.FINISHED

    return (
        <div className="flex flex-col h-full bg-[#161618] relative" onKeyDown={handleKeyDown}>
            <div className="h-10 bg-[#FFFDF4] flex items-center px-4 border-b-2 border-zinc-900 shrink-0 justify-between text-zinc-950">
                <div className="flex items-center gap-3">
                    <span className="text-[11px] text-zinc-700 font-mono font-black uppercase tracking-wider">Language</span>
                    <select
                        value={language}
                        onChange={(e) => onLanguageChange(e.target.value)}
                        disabled={isReadOnly}
                        className="bg-white text-zinc-950 font-bold text-xs rounded px-2.5 py-1 outline-none border-2 border-zinc-900 cursor-pointer disabled:opacity-50"
                    >
                        {LANGUAGES.map(lang => (
                            <option key={lang.id} value={lang.id}>{lang.name}</option>
                        ))}
                    </select>
                </div>

                {/* Integrity Monitor Badge */}
                <div className="flex items-center gap-2">
                    {tabSwitches > 0 || largePaste ? (
                        <div className="flex items-center gap-1.5 text-xs text-zinc-950 bg-[#FFD426] px-2.5 py-0.5 rounded border-2 border-zinc-900 font-black">
                            <LuShieldAlert size={13} className="text-[#881337]" />
                            <span>
                                Audit: {tabSwitches} Switch{tabSwitches === 1 ? '' : 'es'}{largePaste ? ' · Paste Flagged' : ''}
                            </span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-950 bg-[#10B981]/35 px-2.5 py-0.5 rounded border border-zinc-900 font-bold">
                            <LuShieldCheck size={13} className="text-emerald-800" />
                            <span>Live Integrity Monitor</span>
                        </div>
                    )}

                    {isReadOnly && (
                        <div className="text-xs bg-[#881337] text-white px-2 py-0.5 rounded font-black uppercase border border-zinc-900">
                            Read Only
                        </div>
                    )}
                </div>
            </div>

            <div className="flex-grow overflow-auto editor-container">
                <CodeMirror
                    value={value}
                    height="100%"
                    theme={tokyoNight}
                    extensions={extensions}
                    onChange={handleChange}
                    readOnly={isReadOnly}
                    className="h-full text-base"
                    basicSetup={{
                        lineNumbers: true,
                        highlightActiveLineGutter: true,
                        highlightSpecialChars: true,
                        foldGutter: true,
                        drawSelection: true,
                        dropCursor: true,
                        allowMultipleSelections: true,
                        indentOnInput: true,
                        syntaxHighlighting: true,
                        bracketMatching: true,
                        closeBrackets: true,
                        autocompletion: true,
                        rectangularSelection: true,
                        crosshairCursor: true,
                        highlightActiveLine: true,
                        highlightSelectionMatches: true,
                        closeBracketsKeymap: true,
                        defaultKeymap: true,
                        searchKeymap: true,
                        historyKeymap: true,
                        foldKeymap: true,
                        completionKeymap: true,
                        lintKeymap: true,
                    }}
                />
            </div>
        </div>
    )
}

export default ArenaEditor
