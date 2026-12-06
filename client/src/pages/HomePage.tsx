import { useState, useEffect, useRef, type CSSProperties } from "react"
import FormComponent from "@/components/forms/FormComponent"
import LiveTerminalPreview from "@/components/landing/LiveTerminalPreview"
import {
    LANDING_THEMES,
    LANDING_THEME_STORAGE_KEY,
    LandingThemeId,
    getLandingTheme,
} from "@/resources/LandingThemes"
import { ROOM_MODE } from "@/types/user"
import {
    LuMenu,
    LuX,
    LuArrowRight,
    LuPlus,
    LuMinus,
    LuRefreshCw,
    LuTerminal,
    LuUsers,
    LuShieldCheck,
    LuCode2,
    LuSwords,
    LuLayers,
    LuMousePointer2,
    LuPalette,
} from "react-icons/lu"

const SPLIT_FLAP_ROWS = [
    { left: "JAVA 17  ", right: "JAVAC + JVM SANDBOX" },
    { left: "PYTHON 3 ", right: "SUB-10MS EXECUTION " },
    { left: "NODE 24  ", right: "NATIVE JS AND TS   " },
    { left: "SOCKETS  ", right: "MULTIPLAYER CURSOR " },
]

const FLAP_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+.- "

function SplitFlapRow({
    left,
    right,
    flipKey,
}: {
    left: string
    right: string
    flipKey: number
}) {
    const [displayLeft, setDisplayLeft] = useState(left)
    const [displayRight, setDisplayRight] = useState(right)

    useEffect(() => {
        if (flipKey === 0) return
        let frame = 0
        const maxFrames = 9
        const interval = setInterval(() => {
            frame++
            if (frame >= maxFrames) {
                setDisplayLeft(left)
                setDisplayRight(right)
                clearInterval(interval)
                return
            }
            const scramble = (target: string) =>
                target
                    .split("")
                    .map((ch, idx) =>
                        ch === " " || frame > (idx % 5) + 4
                            ? ch
                            : FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)]
                    )
                    .join("")
            setDisplayLeft(scramble(left))
            setDisplayRight(scramble(right))
        }, 48)
        return () => clearInterval(interval)
    }, [flipKey, left, right])

    const renderCells = (text: string, isAccent = false) =>
        text.split("").map((ch, i) => (
            <span
                key={i}
                className={`inline-flex items-center justify-center w-[15px] sm:w-[19px] h-[24px] sm:h-[28px] rounded-[3px] bg-[#202024] border border-zinc-800 font-mono text-[11px] sm:text-xs font-bold tracking-tight relative ${
                    isAccent ? "text-[var(--lp-term-accent,#FFD426)]" : "text-zinc-100"
                }`}
            >
                <span className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] bg-black/50" />
                {ch}
            </span>
        ))

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 border-b border-zinc-800/90 last:border-none">
            <div className="flex items-center gap-[2px] flex-wrap">{renderCells(displayLeft, true)}</div>
            <div className="flex items-center gap-[2px] flex-wrap">{renderCells(displayRight, false)}</div>
        </div>
    )
}

const FAQ_ITEMS = [
    {
        q: "HOW DOES REAL-TIME COLLABORATION SYNC?",
        a: "Every keystroke, file rename, tab switch, and cursor position streams over low-latency Socket.IO channels so everyone in the room sees changes simultaneously.",
    },
    {
        q: "WHICH LANGUAGES RUN OUT OF THE BOX?",
        a: "Java 17 (javac + java), Python 3.14, JavaScript (Node 24), and native TypeScript all compile and run locally inside isolated temporary directories with stdin support.",
    },
    {
        q: "HOW DOES INTERVIEW PROCTORING WORK?",
        a: "Joining as an Interviewer locks AI shortcuts for the Candidate by default, tracks clipboard paste bursts, tab switches, and typing cadence live, and lets you unlock tools on demand.",
    },
    {
        q: "IS CODE ASSISTANCE ENABLED AUTOMATICALLY?",
        a: "No. Inline hints and code suggestions stay completely off by default so you can code undisturbed. Activate them manually inside the workspace whenever you want a nudge.",
    },
]

const CAPABILITY_CARDS = [
    {
        num: "01",
        title: "Live Sync",
        desc: "Multi-cursor editing, folder trees, and instant file updates with zero refresh.",
        bg: "bg-[var(--lp-card)]",
        numBg: "bg-[var(--lp-accent)] text-[var(--lp-accent-fg)]",
        text: "text-[var(--lp-text)]",
        tilt: "-rotate-1",
        icon: <LuUsers size={16} />,
    },
    {
        num: "02",
        title: "Local Runner",
        desc: "Auto-detects language by file extension and streams stdout/stderr inline.",
        bg: "bg-[var(--lp-accent)]",
        numBg: "bg-zinc-950 text-[var(--lp-term-accent)]",
        text: "text-[var(--lp-accent-fg)]",
        tilt: "rotate-1",
        icon: <LuTerminal size={16} />,
    },
    {
        num: "03",
        title: "Interview Guard",
        desc: "Dedicated proctor monitor with paste detection, away-time tracking, and role locks.",
        bg: "bg-[#D81B60]",
        numBg: "bg-white text-[#D81B60]",
        text: "text-white",
        tilt: "-rotate-1",
        icon: <LuShieldCheck size={16} />,
    },
    {
        num: "04",
        title: "Coding Arena",
        desc: "Timed competitive battles with hidden test verification and live integrity scores.",
        bg: "bg-[#10B981]",
        numBg: "bg-zinc-950 text-[#10B981]",
        text: "text-zinc-950",
        tilt: "rotate-1",
        icon: <LuSwords size={16} />,
    },
    {
        num: "05",
        title: "Workbench",
        desc: "Side-by-side problem statement, multi-tab code editor, and docked terminal.",
        bg: "bg-[#4F46E5]",
        numBg: "bg-[var(--lp-accent)] text-[var(--lp-accent-fg)]",
        text: "text-white",
        tilt: "-rotate-1",
        icon: <LuLayers size={16} />,
    },
]

const CURSORS = [
    { name: "You", color: "#3B82F6", dx: 0, dy: 0, speed: 1 },
    { name: "Teammate 2", color: "#EC4899", dx: -95, dy: 42, speed: 0.7 },
    { name: "Teammate 3", color: "#10B981", dx: 115, dy: -28, speed: 0.55 },
    { name: "Teammate 4", color: "#F97316", dx: 64, dy: 58, speed: 0.85 },
]

const CODE_TICKER_ITEMS = [
    { label: 'socket.emit("code:sync")', badge: "WS", color: "text-emerald-400" },
    { label: "javac Main.java && java Main", badge: "JVM 17", color: "text-[var(--lp-term-accent,#FFD426)]" },
    { label: "python3 main.py → exit 0 (4ms)", badge: "PY 3", color: "text-sky-300" },
    { label: "npx ts-node collab.ts · 0 errors", badge: "TS", color: "text-purple-300" },
    { label: "cursor@line:14:col:22 · Maya", badge: "SYNC", color: "text-pink-400" },
    { label: "proctor:paste-guard active", badge: "GUARD", color: "text-emerald-400" },
    { label: "arena:3/3 hidden tests passed", badge: "ARENA", color: "text-[var(--lp-term-accent,#FFD426)]" },
]

function HomePage() {
    const [themeId, setThemeId] = useState<LandingThemeId>(() => {
        if (typeof window === "undefined") return "amber"
        return getLandingTheme(localStorage.getItem(LANDING_THEME_STORAGE_KEY)).id
    })
    const activeTheme = getLandingTheme(themeId)
    const [menuOpen, setMenuOpen] = useState(false)
    const [presetMode, setPresetMode] = useState<ROOM_MODE | null>(null)
    const [focusSignal, setFocusSignal] = useState(0)
    const [flipCount, setFlipCount] = useState(0)
    const [openFaq, setOpenFaq] = useState<number | null>(0)
    const [trainOffset, setTrainOffset] = useState(0)
    const trackSectionRef = useRef<HTMLDivElement | null>(null)
    const footerRef = useRef<HTMLElement | null>(null)
    const [mousePos, setMousePos] = useState<{ x: number; y: number; active: boolean }>({
        x: 260,
        y: 120,
        active: false,
    })

    const handleSelectTheme = (id: LandingThemeId) => {
        setThemeId(id)
        try {
            localStorage.setItem(LANDING_THEME_STORAGE_KEY, id)
        } catch {
            // ignore storage errors
        }
    }

    // Scroll-driven train shuttle animation across Band 3
    useEffect(() => {
        const handleScroll = () => {
            if (!trackSectionRef.current) return
            const rect = trackSectionRef.current.getBoundingClientRect()
            const vh = window.innerHeight || 800
            const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)))
            setTrainOffset(progress)
        }
        handleScroll()
        window.addEventListener("scroll", handleScroll, { passive: true })
        return () => window.removeEventListener("scroll", handleScroll)
    }, [])

    // Periodic mechanical split-flap refresh on Runtime Architecture board
    useEffect(() => {
        const timer = setInterval(() => {
            setFlipCount((k) => k + 1)
        }, 7000)
        return () => clearInterval(timer)
    }, [])

    const scrollToSection = (id: string) => {
        setMenuOpen(false)
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })
    }

    const selectStampMode = (mode: ROOM_MODE) => {
        setPresetMode(mode)
        setFocusSignal((n) => n + 1)
        scrollToSection("session")
    }

    return (
        <div
            style={activeTheme.vars as CSSProperties}
            className="min-h-screen w-full bg-[var(--lp-bg)] text-[var(--lp-text)] overflow-x-hidden transition-colors duration-300 selection:bg-[var(--lp-selection-bg)] selection:text-[var(--lp-selection-fg)]"
        >
            {/* Sticky Top Bar */}
            <header className="sticky top-0 z-40 w-full bg-[var(--lp-header-bg)] backdrop-blur-sm border-b-2 border-[var(--lp-border)] transition-colors duration-300">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
                    <div className="flex items-center shrink-0">
                        <span className="px-3 py-1 bg-[var(--lp-card)] border-2 border-[var(--lp-border)] rounded-l-md font-extrabold text-sm tracking-tight text-[var(--lp-text)]">
                            Oryanto
                        </span>
                        <span className="px-2.5 py-1 bg-[var(--lp-secondary)] border-2 border-l-0 border-[var(--lp-border)] rounded-r-md font-bold text-xs text-white">
                            Workbench
                        </span>
                    </div>

                    <div className="relative flex items-center gap-2 sm:gap-3">
                        {/* Theme Color Switcher */}
                        <div
                            role="group"
                            aria-label="Color theme"
                            className="inline-flex items-center gap-1.5 bg-[var(--lp-surface)] border-2 border-[var(--lp-border)] px-2 py-1 rounded-lg shadow-[2px_2px_0px_var(--lp-shadow)]"
                        >
                            <LuPalette size={13} className="text-[var(--lp-muted)] hidden sm:inline-block" />
                            {LANDING_THEMES.map((t) => {
                                const isSelected = t.id === themeId
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => handleSelectTheme(t.id)}
                                        title={`${t.name} theme`}
                                        aria-label={`Switch to ${t.name} theme`}
                                        aria-pressed={isSelected}
                                        className={`flex items-center gap-1 rounded-full transition-all ${
                                            isSelected
                                                ? "px-2 py-0.5 bg-[var(--lp-subtle)] border border-[var(--lp-border)]"
                                                : "p-0.5 hover:scale-110 opacity-80 hover:opacity-100"
                                        }`}
                                    >
                                        <span
                                            className="h-3.5 w-3.5 rounded-full border border-black/40 shrink-0"
                                            style={{ backgroundColor: t.swatch }}
                                        />
                                        {isSelected && (
                                            <span className="hidden lg:inline text-[10px] font-mono font-bold text-[var(--lp-text)]">
                                                {t.name.split(" ")[1]}
                                            </span>
                                        )}
                                    </button>
                                )
                            })}
                        </div>

                        <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--lp-text)] bg-[var(--lp-surface)] border-2 border-[var(--lp-border)] px-2.5 py-1 rounded-md">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                            </span>
                            JAVA 17 · PYTHON 3 · JS/TS
                        </span>

                        <button
                            type="button"
                            onClick={() => setMenuOpen(!menuOpen)}
                            className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg bg-[var(--lp-surface)] border-2 border-[var(--lp-border)] shadow-[3px_3px_0px_var(--lp-shadow)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-bold text-[var(--lp-text)]"
                        >
                            {menuOpen ? <LuX size={14} /> : <LuMenu size={14} />}
                            <span className="hidden sm:inline">Menu</span>
                        </button>

                        {menuOpen && (
                            <div className="absolute right-0 top-12 w-52 rounded-xl bg-[var(--lp-surface)] border-2 border-[var(--lp-border)] shadow-[5px_5px_0px_var(--lp-shadow)] p-2 flex flex-col gap-1 z-50">
                                {[
                                    { id: "session", label: "Launch Session" },
                                    { id: "modes", label: "Workspace Modes" },
                                    { id: "workflow", label: "Architecture Track" },
                                    { id: "stack", label: "Runtime Split-Flap" },
                                    { id: "faq", label: "Questions" },
                                ].map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => scrollToSection(item.id)}
                                        className="text-left px-3 py-2 rounded-lg text-xs font-bold text-[var(--lp-text)] hover:bg-[var(--lp-accent)] hover:text-[var(--lp-accent-fg)] transition-colors"
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* BAND 1: Perforated Hero Ticket + Live Room Form */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10">
                <div className="relative bg-[var(--lp-surface)] border-2 border-[var(--lp-border)] shadow-[8px_8px_0px_var(--lp-shadow)] rounded-2xl overflow-hidden transition-colors duration-300">
                    {/* Subtle Floating Code Glyphs */}
                    <span
                        aria-hidden="true"
                        className="pointer-events-none select-none hidden sm:inline-block absolute top-4 right-6 font-mono text-xs font-bold text-[var(--lp-text)] opacity-20 animate-float-code"
                    >
                        {"<Sync />"}
                    </span>
                    <span
                        aria-hidden="true"
                        className="pointer-events-none select-none hidden sm:inline-block absolute bottom-6 left-6 font-mono text-xs font-bold text-[var(--lp-text)] opacity-20 animate-float-code-reverse"
                    >
                        {"{ ws: connected }"}
                    </span>

                    <div className="relative z-10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        {/* Left Editorial Copy */}
                        <div className="lg:col-span-6 flex flex-col gap-5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--lp-accent)] text-[var(--lp-accent-fg)] border-2 border-[var(--lp-border)] rounded text-[11px] font-mono font-bold uppercase">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                    </span>
                                    Realtime Sync
                                </span>
                                <span className="px-2.5 py-1 bg-[var(--lp-card)] text-[var(--lp-text)] border-2 border-[var(--lp-border)] rounded text-[11px] font-mono font-bold uppercase">
                                    Java · Python · TS
                                </span>
                                <span className="px-2.5 py-1 bg-[var(--lp-card)] text-[var(--lp-text)] border-2 border-[var(--lp-border)] rounded text-[11px] font-mono font-bold uppercase">
                                    Interview Guard
                                </span>
                            </div>

                            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--lp-text)] leading-[1.06]">
                                BUILD CODE <br />
                                PEOPLE{" "}
                                <span className="inline-block bg-[var(--lp-accent)] text-[var(--lp-accent-fg)] px-2 border-2 border-[var(--lp-border)] -rotate-1">
                                    ENJOY
                                </span>{" "}
                                SHIPPING.
                                <span
                                    aria-hidden="true"
                                    className="inline-block w-[4px] sm:w-[5px] h-7 sm:h-10 bg-[var(--lp-text)] ml-1.5 align-middle animate-caret"
                                />
                            </h1>

                            <p className="text-sm sm:text-base text-[var(--lp-text-soft)] leading-relaxed max-w-lg font-medium">
                                Shared multi-file editing, built-in local compiler, live coding arenas, and structured technical interviews — all in one fast developer ticket.
                            </p>

                            {/* Live Animated Terminal Preview */}
                            <LiveTerminalPreview />

                            <div className="flex flex-wrap gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFocusSignal((n) => n + 1)
                                        scrollToSection("session")
                                    }}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--lp-cta)] hover:opacity-95 text-[var(--lp-cta-fg)] font-bold text-sm border-2 border-[var(--lp-border)] shadow-[4px_4px_0px_var(--lp-shadow)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                                >
                                    <LuCode2 size={16} />
                                    <span>Start Coding Now</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => scrollToSection("modes")}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[var(--lp-card)] hover:opacity-90 text-[var(--lp-text)] font-bold text-sm border-2 border-[var(--lp-border)] shadow-[4px_4px_0px_var(--lp-shadow)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                                >
                                    <span>Explore Modes</span>
                                    <LuArrowRight size={15} />
                                </button>
                            </div>
                        </div>

                        {/* Right Live Session Form */}
                        <div className="lg:col-span-6">
                            <FormComponent externalMode={presetMode} focusSignal={focusSignal} />
                        </div>
                    </div>

                    {/* Decorative scalloped ticket edge bottom */}
                    <div className="h-3 w-full ticket-edge-bottom bg-[var(--lp-surface)] transition-colors duration-300" />
                </div>
            </section>

            {/* Live Coding Telemetry Ticker */}
            <div className="w-full bg-[var(--lp-ticker-bg)] border-y-2 border-[var(--lp-border)] py-2.5 mb-12 overflow-hidden select-none transition-colors duration-300">
                <div className="animate-marquee items-center gap-6">
                    {[...CODE_TICKER_ITEMS, ...CODE_TICKER_ITEMS].map((item, idx) => (
                        <div
                            key={`${item.label}-${idx}`}
                            className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md bg-[var(--lp-ticker-card)] border border-zinc-800 font-mono text-[11px] shrink-0"
                        >
                            <span className="px-1.5 py-0.5 rounded bg-[var(--lp-accent)] text-[var(--lp-accent-fg)] font-black text-[9px] uppercase">
                                {item.badge}
                            </span>
                            <span className={`${item.color} font-semibold`}>{item.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* BAND 2: Selected Modes — Postage Stamp Cards */}
            <section id="modes" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 pt-2">
                <div className="flex items-center justify-center gap-4 mb-8">
                    <div className="motif-divider w-16 sm:w-24 rounded-full" />
                    <div className="text-center">
                        <h2 className="text-lg sm:text-xl font-black tracking-wider uppercase text-[var(--lp-text)]">
                            Selected Workspaces
                        </h2>
                        <p className="text-xs font-mono text-[var(--lp-text-soft)]">
                            Sync. Compile. Ship together.
                        </p>
                    </div>
                    <div className="motif-divider w-16 sm:w-24 rounded-full" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                    {[
                        {
                            title: "Collaborate Room",
                            metric: "LIVE SYNC",
                            sub: "Multi-cursor · File Tree · Chat",
                            cta: "Select Collab",
                            bg: "bg-[#F97316]",
                            tilt: "-rotate-2 hover:rotate-0",
                            mode: ROOM_MODE.COLLABORATION,
                        },
                        {
                            title: "Technical Interview",
                            metric: "PROCTOR",
                            sub: "Telemetry · AI Lock · Role Guard",
                            cta: "Select Interview",
                            bg: "bg-[#D81B60]",
                            tilt: "rotate-1 hover:rotate-0",
                            mode: ROOM_MODE.INTERVIEW,
                        },
                        {
                            title: "Local Compiler",
                            metric: "4 RUNTIMES",
                            sub: "Java 17 · Python 3 · JS · TS",
                            cta: "Open Editor",
                            bg: "bg-[#059669]",
                            tilt: "-rotate-1 hover:rotate-0",
                            mode: ROOM_MODE.COLLABORATION,
                        },
                    ].map((card) => (
                        <button
                            key={card.title}
                            type="button"
                            onClick={() => selectStampMode(card.mode)}
                            className={`stamp-card text-left transition-transform duration-200 ${card.tilt} cursor-pointer group`}
                        >
                            <div className={`${card.bg} border-2 border-[var(--lp-border)] rounded-md p-6 h-full flex flex-col justify-between min-h-[210px] text-white`}>
                                <div>
                                    <span className="inline-block text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-black/25 border border-white/20">
                                        {card.title}
                                    </span>
                                    <div className="mt-5 text-3xl sm:text-4xl font-black tracking-tight">
                                        {card.metric}
                                    </div>
                                    <p className="text-xs text-white/90 font-medium mt-1.5">
                                        {card.sub}
                                    </p>
                                </div>
                                <div className="mt-6 pt-3 border-t border-white/25 flex items-center justify-between text-xs font-bold">
                                    <span className="underline underline-offset-4">{card.cta}</span>
                                    <LuArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </section>

            {/* BAND 3: Graph Paper Section — Animated Metro Rail & Feature Cards */}
            <section
                id="workflow"
                ref={trackSectionRef}
                className="w-full bg-graph-paper border-y-2 border-[var(--lp-border)] py-14 overflow-hidden transition-colors duration-300"
            >
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                    <div className="flex items-center justify-center gap-4 mb-10">
                        <div className="motif-divider w-12 sm:w-20 rounded-full" />
                        <div className="text-center">
                            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-[var(--lp-text)]">
                                What Oryanto Brings
                            </h2>
                            <p className="text-xs sm:text-sm text-[var(--lp-muted)] mt-0.5">
                                From the first keystroke to compiled verification.
                            </p>
                        </div>
                        <div className="motif-divider w-12 sm:w-20 rounded-full" />
                    </div>

                    {/* Scrolling Train Track Visual with Animated Code Packets */}
                    <div className="relative h-14 mb-6 flex items-center overflow-hidden">
                        <div className="w-full h-[3px] bg-[var(--lp-border)] rounded-full relative overflow-hidden">
                            <span className="absolute top-0 bottom-0 w-16 bg-gradient-to-r from-transparent via-[#10B981] to-transparent animate-packet" />
                            <span className="absolute top-0 bottom-0 w-16 bg-gradient-to-r from-transparent via-[#D81B60] to-transparent animate-packet-delayed" />
                        </div>

                        {/* Pipeline Stage Markers */}
                        <div className="hidden sm:flex absolute inset-x-0 justify-between px-8 pointer-events-none">
                            {["01 EDIT", "02 SYNC", "03 COMPILE", "04 VERIFY"].map((stage) => (
                                <span
                                    key={stage}
                                    className="px-2 py-0.5 rounded bg-[var(--lp-surface)] border border-[var(--lp-border)] font-mono text-[9px] font-bold text-[var(--lp-text-soft)]"
                                >
                                    {stage}
                                </span>
                            ))}
                        </div>

                        <div
                            className="absolute left-0 flex items-center transition-transform duration-75 ease-out z-10"
                            style={{
                                transform: `translateX(calc(${Math.round(trainOffset * 70)}vw - 40px))`,
                            }}
                        >
                            {/* Stylized Metro Shuttle SVG */}
                            <div className="flex items-center gap-1 bg-[var(--lp-card)] border-2 border-[var(--lp-border)] rounded-md px-2.5 py-1 shadow-[3px_3px_0px_var(--lp-shadow)]">
                                <span className="h-3 w-4 rounded-sm bg-[var(--lp-text)]" />
                                <span className="h-2.5 w-8 rounded-sm bg-[var(--lp-accent)] border border-[var(--lp-border)]" />
                                <span className="h-2.5 w-8 rounded-sm bg-[#D81B60] border border-[var(--lp-border)]" />
                                <span className="h-2.5 w-8 rounded-sm bg-[#10B981] border border-[var(--lp-border)]" />
                                <span className="text-[10px] font-mono font-bold text-[var(--lp-text)] ml-1">SYNC</span>
                            </div>
                        </div>
                    </div>

                    {/* 5 Colored Interactive Capability Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {CAPABILITY_CARDS.map((c) => (
                            <div
                                key={c.num}
                                className={`group ${c.bg} ${c.text} ${c.tilt} hover:rotate-0 hover:-translate-y-1.5 transition-all duration-200 border-2 border-[var(--lp-border)] shadow-[4px_4px_0px_var(--lp-shadow)] rounded-xl p-4 flex flex-col justify-between min-h-[175px]`}
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <span className={`w-7 h-7 rounded-full border-2 border-[var(--lp-border)] flex items-center justify-center font-mono text-xs font-black ${c.numBg}`}>
                                            {c.num}
                                        </span>
                                        <span className="opacity-85 group-hover:scale-110 group-hover:rotate-6 transition-transform">
                                            {c.icon}
                                        </span>
                                    </div>
                                    <h3 className="text-base font-extrabold tracking-tight">{c.title}</h3>
                                </div>
                                <p className="text-xs opacity-90 leading-relaxed mt-2">{c.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* BAND 4: Mechanical Split-Flap Runtime Board */}
            <section id="stack" className="w-full bg-[var(--lp-bg)] py-14 px-4 sm:px-6 border-b-2 border-[var(--lp-border)] transition-colors duration-300">
                <div className="max-w-5xl mx-auto">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-[var(--lp-text)]">
                                Runtime Architecture
                            </h2>
                            <p className="text-xs sm:text-sm text-[var(--lp-text-soft)] font-medium">
                                Verified execution pipelines active right now on this server.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setFlipCount((k) => k + 1)}
                            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--lp-card)] border-2 border-[var(--lp-border)] shadow-[3px_3px_0px_var(--lp-shadow)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-mono font-bold text-[var(--lp-text)]"
                        >
                            <LuRefreshCw size={12} />
                            <span>Flip Board</span>
                        </button>
                    </div>

                    <div
                        onMouseEnter={() => setFlipCount((k) => k + 1)}
                        className="rounded-2xl bg-[var(--lp-term-bg)] border-2 border-[var(--lp-border)] shadow-[7px_7px_0px_var(--lp-shadow)] p-5 sm:p-7 transition-colors duration-300"
                    >
                        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-zinc-500 pb-3 mb-2 border-b border-zinc-800">
                            <span className="flex items-center gap-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                                </span>
                                ENGINE · LIVE
                            </span>
                            <span>CAPABILITY</span>
                        </div>
                        {SPLIT_FLAP_ROWS.map((row) => (
                            <SplitFlapRow
                                key={row.left}
                                left={row.left}
                                right={row.right}
                                flipKey={flipCount}
                            />
                        ))}
                    </div>
                </div>
            </section>

            {/* BAND 5: Q&A Accordion on Graph Paper */}
            <section id="faq" className="w-full bg-graph-paper py-14 px-4 sm:px-6 border-b-2 border-[var(--lp-border)] transition-colors duration-300">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-center gap-4 mb-8">
                        <div className="motif-divider w-12 sm:w-20 rounded-full" />
                        <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-[var(--lp-text)]">
                            How It Works
                        </h2>
                        <div className="motif-divider w-12 sm:w-20 rounded-full" />
                    </div>

                    <div className="border-t-2 border-[var(--lp-border)]">
                        {FAQ_ITEMS.map((item, idx) => {
                            const isOpen = openFaq === idx
                            return (
                                <div key={item.q} className="border-b-2 border-[var(--lp-border)]">
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                                        className="w-full py-4 flex items-center justify-between gap-4 text-left group"
                                    >
                                        <div className="flex items-center gap-4">
                                            <span className="font-mono text-xs font-bold text-[var(--lp-muted)] w-4">
                                                {idx + 1}
                                            </span>
                                            <span
                                                className={`text-sm sm:text-base font-extrabold tracking-tight transition-colors ${
                                                    isOpen
                                                        ? "text-[var(--lp-highlight)]"
                                                        : "text-[var(--lp-text)] group-hover:opacity-80"
                                                }`}
                                            >
                                                {item.q}
                                            </span>
                                        </div>
                                        <span
                                            className={`w-8 h-8 rounded-full border-2 border-[var(--lp-border)] flex items-center justify-center shrink-0 transition-all ${
                                                isOpen
                                                    ? "bg-[var(--lp-accent)] text-[var(--lp-accent-fg)] rotate-180"
                                                    : "bg-[var(--lp-card)] text-[var(--lp-text)]"
                                            }`}
                                        >
                                            {isOpen ? <LuMinus size={14} /> : <LuPlus size={14} />}
                                        </span>
                                    </button>
                                    {isOpen && (
                                        <div className="pl-8 pr-10 pb-5 text-sm text-[var(--lp-text-soft)] leading-relaxed">
                                            {item.a}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </section>

            {/* BAND 6: Tactile Call-To-Action Frame */}
            <section className="w-full bg-[var(--lp-bg)] py-14 px-4 sm:px-6 border-b-2 border-[var(--lp-border)] transition-colors duration-300">
                <div className="max-w-5xl mx-auto rounded-2xl bg-[var(--lp-surface)] border-2 border-[var(--lp-border)] shadow-[7px_7px_0px_var(--lp-shadow)] p-6 sm:p-10 relative transition-colors duration-300">
                    <div className="border-2 border-dashed border-[var(--lp-border)]/40 rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--lp-text)] leading-[1.05]">
                                READY TO SHIP <br />
                                SOMETHING <span className="text-[var(--lp-highlight)]">GREAT TOGETHER?</span>
                            </h2>
                            <p className="text-sm text-[var(--lp-muted)] mt-3 max-w-md font-medium">
                                Spin up a synchronized coding room in under two seconds — zero signup wall.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setFocusSignal((n) => n + 1)
                                scrollToSection("session")
                            }}
                            className="self-start md:self-auto inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--lp-cta)] hover:opacity-95 text-[var(--lp-cta-fg)] font-extrabold text-sm border-2 border-[var(--lp-border)] shadow-[4px_4px_0px_var(--lp-highlight)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all shrink-0"
                        >
                            <span>Create Room Now</span>
                            <LuArrowRight size={16} />
                        </button>
                    </div>
                </div>
            </section>

            {/* BAND 7: Multiplayer Cursor Physics Footer */}
            <footer
                ref={footerRef}
                onMouseMove={(e) => {
                    if (!footerRef.current) return
                    const rect = footerRef.current.getBoundingClientRect()
                    setMousePos({
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                        active: true,
                    })
                }}
                onMouseLeave={() => setMousePos((prev) => ({ ...prev, active: false }))}
                className="relative w-full bg-[var(--lp-footer-bg)] text-zinc-100 pt-12 pb-6 px-4 sm:px-6 overflow-hidden select-none transition-colors duration-300"
            >
                {/* Floating Interactive Collaborator Cursors */}
                {CURSORS.map((c) => {
                    const targetX = mousePos.active ? mousePos.x + c.dx : 180 + c.dx * 2
                    const targetY = mousePos.active ? mousePos.y + c.dy : 90 + c.dy
                    return (
                        <div
                            key={c.name}
                            aria-hidden="true"
                            className="pointer-events-none hidden md:flex items-center gap-1 absolute z-20 transition-all ease-out"
                            style={{
                                transform: `translate(${targetX}px, ${targetY}px)`,
                                transitionDuration: `${Math.round(140 / c.speed)}ms`,
                            }}
                        >
                            <LuMousePointer2
                                size={15}
                                style={{ color: c.color, fill: c.color }}
                            />
                            <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-md"
                                style={{ backgroundColor: c.color }}
                            >
                                {c.name}
                            </span>
                        </div>
                    )
                })}

                <div className="relative z-10 max-w-6xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-800">
                        <div className="md:col-span-5 space-y-2">
                            <div className="inline-flex items-center">
                                <span className="px-2.5 py-0.5 bg-white text-zinc-950 font-extrabold text-sm rounded-l">
                                    Oryanto
                                </span>
                                <span className="px-2 py-0.5 bg-[var(--lp-secondary)] text-white font-bold text-xs rounded-r">
                                    Workbench
                                </span>
                            </div>
                            <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                                Real-time multiplayer IDE with local compilation, competitive coding arenas, and structured technical interviews.
                            </p>
                        </div>

                        <div className="md:col-span-3 space-y-2 text-xs">
                            <div className="font-mono font-bold uppercase text-zinc-500">Navigate</div>
                            <div className="flex flex-col gap-1.5 text-zinc-300">
                                <button type="button" onClick={() => scrollToSection("session")} className="text-left hover:text-[var(--lp-term-accent)] transition-colors">
                                    Open Workspace
                                </button>
                                <button type="button" onClick={() => scrollToSection("modes")} className="text-left hover:text-[var(--lp-term-accent)] transition-colors">
                                    Workspace Modes
                                </button>
                                <button type="button" onClick={() => scrollToSection("stack")} className="text-left hover:text-[var(--lp-term-accent)] transition-colors">
                                    Runtime Board
                                </button>
                            </div>
                        </div>

                        <div className="md:col-span-4 space-y-2 text-xs">
                            <div className="font-mono font-bold uppercase text-zinc-500">Tip</div>
                            <p className="text-zinc-400">
                                Move your cursor across this footer to preview real-time multiplayer presence tags.
                            </p>
                        </div>
                    </div>

                    {/* Oversized Display Wordmark */}
                    <div className="py-6 text-center overflow-hidden">
                        <div className="text-[14vw] sm:text-[120px] font-black tracking-tighter leading-none text-white/95">
                            ORYANTO
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 pt-2 border-t border-zinc-800/80">
                        <span>Oryanto Collaborative Workbench</span>
                        <span>Move pointer anywhere in footer for live cursors</span>
                    </div>
                </div>
            </footer>
        </div>
    )
}

export default HomePage
