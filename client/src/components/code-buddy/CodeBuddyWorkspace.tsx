import React, { useState, useEffect } from "react"
import { useCodeBuddy } from "@/context/CodeBuddyContext"
import { useFileSystem } from "@/context/FileContext"
import { useSettings } from "@/context/SettingContext"
import { useRunCode } from "@/context/RunCodeContext"
import useResponsive from "@/hooks/useResponsive"
import ReactMarkdown from "react-markdown"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism"
import {
    LuFileText,
    LuPlay,
    LuLoader2,
    LuTerminal,
    LuCompass,
    LuCode,
    LuKey,
    LuX,
    LuBookOpen,
    LuRefreshCw,
    LuArrowRight,
    LuSliders,
} from "react-icons/lu"
import { PiCoffeeFill, PiFileJsFill, PiFileTsFill, PiFilePyFill } from "react-icons/pi"
import FileTab from "../editor/FileTab"
import Editor from "../editor/Editor"
import EditorOutputDrawer from "../editor/EditorOutputDrawer"
import CodeBuddyNotification from "./CodeBuddyNotification"
import ProctorBanner from "../proctor/ProctorBanner"
import ProctorDashboard from "../proctor/ProctorDashboard"

const starterTemplates: Record<string, { ext: string; filename: string; code: string }> = {
    java: {
        ext: "java",
        filename: "Solution.java",
        code: `import java.util.*;

public class Solution {
    public static void main(String[] args) {
        // Write your solution code here
        System.out.println("Ready.");
    }
}
`,
    },
    python: {
        ext: "py",
        filename: "solution.py",
        code: `# Write your solution code here

def main():
    print("Ready.")

if __name__ == "__main__":
    main()
`,
    },
    javascript: {
        ext: "js",
        filename: "solution.js",
        code: `// Write your solution code here

function solve() {
    console.log("Ready.");
}

solve();
`,
    },
    typescript: {
        ext: "ts",
        filename: "solution.ts",
        code: `// Write your solution code here

function solve(): void {
    console.log("Ready.");
}

solve();
`,
    },
}

export const CodeBuddyWorkspace: React.FC = () => {
    const { viewHeight } = useResponsive()
    const {
        isEnabled,
        setIsEnabled,
        problemTitle,
        problemStatement,
        submitQuestion,
        geminiApiKey,
        setGeminiApiKey,
        suggestionType,
        setSuggestionType,
        hintMode,
        setHintMode,
    } = useCodeBuddy()

    const { openFiles, activeFile, createFile, updateFileContent, setActiveFile } = useFileSystem()
    const { setLanguage } = useSettings()
    const { runCode, isRunning, isOutputOpen, setIsOutputOpen, selectedLanguage } = useRunCode()

    const [isEditingQuestion, setIsEditingQuestion] = useState(!problemStatement)
    const [showQuestionDrawer, setShowQuestionDrawer] = useState(false)

    // Form inputs for Question Setup
    const [titleInput, setTitleInput] = useState(problemTitle)
    const [statementInput, setStatementInput] = useState(problemStatement)
    const [selectedLangKey, setSelectedLangKey] = useState<string>("java")
    const [apiKeyInput, setApiKeyInput] = useState(geminiApiKey)
    const [modePref, setModePref] = useState<"code" | "hint">(suggestionType)
    const [enableAiNow, setEnableAiNow] = useState<boolean>(isEnabled)

    useEffect(() => {
        if (!problemStatement) {
            setIsEditingQuestion(true)
        }
    }, [problemStatement])

    // Keyboard shortcut: Ctrl + Enter to run code
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault()
                if (!isRunning && !isEditingQuestion) {
                    runCode()
                }
            }
        }
        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [runCode, isRunning, isEditingQuestion])

    const handleSubmitQuestion = (e: React.FormEvent) => {
        e.preventDefault()
        const trimmedTitle = titleInput.trim() || "Problem"
        const trimmedStatement = statementInput.trim()

        if (!trimmedStatement) {
            return
        }

        submitQuestion(trimmedTitle, trimmedStatement)
        setIsEnabled(enableAiNow)
        if (apiKeyInput.trim()) {
            setGeminiApiKey(apiKeyInput.trim())
        }
        setSuggestionType(modePref)
        setHintMode(modePref)

        const templateInfo = starterTemplates[selectedLangKey] || starterTemplates.java
        const matchingFile = openFiles.find(
            (f) => f.name.toLowerCase().endsWith(`.${templateInfo.ext}`)
        )

        if (matchingFile) {
            setActiveFile(matchingFile)
        } else {
            const newFileId = createFile("", templateInfo.filename)
            if (newFileId) {
                updateFileContent(newFileId, templateInfo.code)
                setActiveFile({
                    id: newFileId,
                    name: templateInfo.filename,
                    type: "file",
                    content: templateInfo.code,
                })
            }
        }

        const langNameMap: Record<string, string> = {
            java: "Java",
            python: "Python",
            javascript: "Javascript",
            typescript: "Typescript",
        }
        setLanguage(langNameMap[selectedLangKey] || "Java")
        setIsOutputOpen(true)
        setIsEditingQuestion(false)
    }

    const ext = activeFile?.name.split(".").pop()?.toLowerCase() || ""
    const getLangIcon = () => {
        if (ext === "java" || selectedLanguage?.language === "java")
            return <PiCoffeeFill size={14} className="text-amber-400" />
        if (ext === "py" || selectedLanguage?.language === "python")
            return <PiFilePyFill size={14} className="text-blue-400" />
        if (ext === "ts" || ext === "tsx" || selectedLanguage?.language === "typescript")
            return <PiFileTsFill size={14} className="text-sky-400" />
        return <PiFileJsFill size={14} className="text-yellow-400" />
    }
    const currentLangLabel = selectedLanguage?.language ? selectedLanguage.language.toUpperCase() : ext.toUpperCase()

    // -------------------------------------------------------------
    // 1. PROBLEM WORKSPACE SETUP VIEW (Clean, zero AI-clutter)
    // -------------------------------------------------------------
    if (isEditingQuestion) {
        return (
            <div
                className="w-full h-full overflow-y-auto bg-graph-paper flex items-center justify-center p-4 md:p-8 select-none"
                style={{ height: viewHeight }}
            >
                <div className="w-full max-w-2xl bg-[#FFFDF4] border-2 border-zinc-900 rounded-2xl shadow-[7px_7px_0px_#18181B] p-6 md:p-7 flex flex-col gap-5 text-zinc-900">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-4">
                        <div className="flex items-center gap-3">
                            <span className="p-2 rounded-lg bg-[#FFD426] border-2 border-zinc-900 text-zinc-950">
                                <LuTerminal size={18} />
                            </span>
                            <div>
                                <h1 className="text-base md:text-lg font-black uppercase tracking-tight text-zinc-950">
                                    Problem Workbench
                                </h1>
                                <p className="text-xs text-zinc-600 mt-0.5">
                                    Configure problem statement, target language, and assistance mode.
                                </p>
                            </div>
                        </div>

                        {problemStatement && (
                            <button
                                type="button"
                                onClick={() => setIsEditingQuestion(false)}
                                className="p-1.5 rounded-lg border-2 border-zinc-900 bg-white text-zinc-900 hover:bg-[#FFD426] transition-colors"
                                title="Cancel and return to editor"
                            >
                                <LuX size={16} />
                            </button>
                        )}
                    </div>

                    {/* Question Setup Form */}
                    <form onSubmit={handleSubmitQuestion} className="flex flex-col gap-4">
                        {/* Question Name */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
                                <LuFileText size={13} />
                                <span>Problem Title</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={titleInput}
                                onChange={(e) => setTitleInput(e.target.value)}
                                placeholder="e.g. Binary Search, Two Sum, Codeforces 189A"
                                className="w-full rounded-lg bg-white border-2 border-zinc-900 px-3.5 py-2.5 text-sm text-zinc-950 placeholder-zinc-400 focus:outline-none"
                            />
                        </div>

                        {/* Question Explanation */}
                        <div className="flex flex-col gap-1.5">
                            <div className="flex justify-between items-center">
                                <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
                                    <LuBookOpen size={13} />
                                    <span>Statement & Examples</span>
                                </label>
                                <span className="text-[11px] text-zinc-500">
                                    Problem text, sample I/O, constraints
                                </span>
                            </div>
                            <textarea
                                required
                                value={statementInput}
                                onChange={(e) => setStatementInput(e.target.value)}
                                rows={6}
                                placeholder={`Given an array of integers nums and an integer target...\n\nConstraints:\n1 <= nums.length <= 10^4`}
                                className="w-full rounded-lg bg-white border-2 border-zinc-900 p-3.5 text-xs text-zinc-950 placeholder-zinc-400 focus:outline-none font-mono resize-y leading-relaxed"
                            />
                        </div>

                        {/* Language Selection */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700">
                                Language
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {[
                                    { key: "java", name: "Java", icon: <PiCoffeeFill size={15} className="text-amber-600" /> },
                                    { key: "python", name: "Python", icon: <PiFilePyFill size={15} className="text-blue-600" /> },
                                    { key: "javascript", name: "JavaScript", icon: <PiFileJsFill size={15} className="text-yellow-600" /> },
                                    { key: "typescript", name: "TypeScript", icon: <PiFileTsFill size={15} className="text-sky-600" /> },
                                ].map((lang) => (
                                    <button
                                        type="button"
                                        key={lang.key}
                                        onClick={() => setSelectedLangKey(lang.key)}
                                        className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border-2 border-zinc-900 text-xs font-bold transition-all ${
                                            selectedLangKey === lang.key
                                                ? "bg-[#FFD426] text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                                : "bg-white text-zinc-700 hover:bg-zinc-100"
                                        }`}
                                    >
                                        {lang.icon}
                                        <span>{lang.name}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Opt-in Assistance */}
                        <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-white border-2 border-zinc-900">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <LuSliders size={14} className="text-zinc-700" />
                                    <div>
                                        <div className="text-xs font-bold text-zinc-950">Interactive Code Assistance</div>
                                        <div className="text-[11px] text-zinc-500">Opt-in only: stays off unless enabled</div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setEnableAiNow(!enableAiNow)}
                                    className={`px-3 py-1 rounded-md text-xs font-mono font-bold border-2 border-zinc-900 transition-colors ${
                                        enableAiNow
                                            ? "bg-[#FFD426] text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                            : "bg-zinc-100 text-zinc-600"
                                    }`}
                                >
                                    {enableAiNow ? "Enabled" : "Off"}
                                </button>
                            </div>

                            {enableAiNow && (
                                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-zinc-200">
                                    <button
                                        type="button"
                                        onClick={() => setModePref("code")}
                                        className={`flex items-center gap-2 p-2.5 rounded-lg border-2 border-zinc-900 text-xs transition-colors ${
                                            modePref === "code"
                                                ? "bg-[#FFD426]/40 text-zinc-950"
                                                : "bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                                        }`}
                                    >
                                        <LuCode size={15} className="shrink-0" />
                                        <div className="text-left">
                                            <div className="font-bold">Inline Code</div>
                                            <div className="text-[10px] text-zinc-600">Next-line suggestions</div>
                                        </div>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setModePref("hint")}
                                        className={`flex items-center gap-2 p-2.5 rounded-lg border-2 border-zinc-900 text-xs transition-colors ${
                                            modePref === "hint"
                                                ? "bg-[#FFD426]/40 text-zinc-950"
                                                : "bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                                        }`}
                                    >
                                        <LuCompass size={15} className="shrink-0" />
                                        <div className="text-left">
                                            <div className="font-bold">Approach Hints</div>
                                            <div className="text-[10px] text-zinc-600">Algorithm hints only</div>
                                        </div>
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Optional API Key */}
                        <div className="flex flex-col gap-1.5">
                            <div className="flex justify-between items-center">
                                <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
                                    <LuKey size={12} />
                                    <span>Gemini API Key (Optional)</span>
                                </label>
                                <span className="text-[11px] text-zinc-500">Leave blank to use server key</span>
                            </div>
                            <input
                                type="password"
                                value={apiKeyInput}
                                onChange={(e) => setApiKeyInput(e.target.value)}
                                placeholder="AIzaSy... (optional)"
                                className="w-full rounded-lg bg-white border-2 border-zinc-900 px-3.5 py-2 text-xs text-zinc-950 placeholder-zinc-400 focus:outline-none"
                            />
                        </div>

                        {/* Submit Button */}
                        <div className="flex items-center justify-end gap-2.5 pt-3 border-t-2 border-zinc-900">
                            {problemStatement && (
                                <button
                                    type="button"
                                    onClick={() => setIsEditingQuestion(false)}
                                    className="px-4 py-2 rounded-lg text-xs font-bold text-zinc-700 bg-white border-2 border-zinc-900 hover:bg-zinc-100 transition-colors"
                                >
                                    Back to Editor
                                </button>
                            )}
                            <button
                                type="submit"
                                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#881337] hover:bg-[#700e2c] text-white font-extrabold text-xs border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] transition-all"
                            >
                                <span>Open Editor & Terminal</span>
                                <LuArrowRight size={14} />
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )
    }

    // -------------------------------------------------------------
    // 2. UNIFIED CODING WORKSPACE
    // -------------------------------------------------------------
    return (
        <div
            className="flex flex-col w-full h-full overflow-hidden bg-dark text-white select-none relative"
            style={{ height: viewHeight }}
        >
            {/* Top Header Bar */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#FFFDF4] border-b-2 border-zinc-900 text-xs text-zinc-900">
                {/* Left: Problem Title & View Problem Toggle */}
                <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFD426] border-2 border-zinc-900 text-zinc-950 font-extrabold">
                        <LuBookOpen size={13} />
                        <span className="max-w-[200px] truncate">
                            {problemTitle || "Active Problem"}
                        </span>
                    </span>

                    <button
                        onClick={() => setShowQuestionDrawer(!showQuestionDrawer)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md border-2 border-zinc-900 text-xs font-bold transition-colors ${
                            showQuestionDrawer
                                ? "bg-zinc-950 text-[#FFD426]"
                                : "bg-white text-zinc-900 hover:bg-zinc-100 shadow-[2px_2px_0px_#18181B]"
                        }`}
                        title="View problem statement and examples"
                    >
                        <span>Statement</span>
                    </button>

                    <button
                        onClick={() => {
                            setTitleInput(problemTitle)
                            setStatementInput(problemStatement)
                            setEnableAiNow(isEnabled)
                            setIsEditingQuestion(true)
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-md border-2 border-zinc-900/20 text-zinc-700 hover:border-zinc-900 hover:bg-white font-bold transition-colors text-[11px]"
                        title="Change problem setup"
                    >
                        <LuRefreshCw size={12} />
                        <span className="hidden sm:inline">Change</span>
                    </button>
                </div>

                {/* Right controls */}
                <div className="flex items-center gap-2">
                    {/* Explicit Assist Opt-In Toggle */}
                    <button
                        onClick={() => setIsEnabled(!isEnabled)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border-2 border-zinc-900 text-[11px] font-bold transition-all ${
                            isEnabled
                                ? "bg-[#FFD426] text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                : "bg-white text-zinc-600 hover:bg-zinc-100"
                        }`}
                        title="Toggle interactive code assistance (off by default)"
                    >
                        <LuSliders size={12} />
                        <span>Assist: {isEnabled ? "On" : "Off"}</span>
                    </button>

                    {isEnabled && (
                        <button
                            onClick={() => setHintMode(hintMode === "code" ? "hint" : "code")}
                            className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border-2 border-zinc-900 text-[11px] font-bold text-zinc-900 hover:bg-zinc-100 transition-colors"
                            title="Toggle Code vs Hint mode"
                        >
                            {hintMode === "code" ? (
                                <>
                                    <LuCode size={12} />
                                    <span>Code</span>
                                </>
                            ) : (
                                <>
                                    <LuCompass size={12} />
                                    <span>Hint</span>
                                </>
                            )}
                        </button>
                    )}

                    {/* Language Badge */}
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border-2 border-zinc-900 text-zinc-950 text-xs font-bold">
                        {getLangIcon()}
                        <span>{currentLangLabel}</span>
                    </span>

                    {/* Terminal Toggle */}
                    <button
                        onClick={() => setIsOutputOpen(!isOutputOpen)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md border-2 border-zinc-900 text-xs font-bold transition-colors ${
                            isOutputOpen
                                ? "bg-zinc-950 text-[#FFD426]"
                                : "bg-white text-zinc-900 hover:bg-zinc-100 shadow-[2px_2px_0px_#18181B]"
                        }`}
                        title="Toggle Terminal Output"
                    >
                        <LuTerminal size={13} />
                        <span>Terminal</span>
                    </button>

                    {/* Run Button */}
                    <button
                        onClick={() => runCode()}
                        disabled={isRunning}
                        className="flex items-center gap-1.5 px-3.5 py-1 rounded-md bg-[#881337] hover:bg-[#700e2c] text-white font-bold text-xs border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Run Code (Ctrl + Enter)"
                    >
                        {isRunning ? (
                            <LuLoader2 size={13} className="animate-spin" />
                        ) : (
                            <LuPlay size={13} className="fill-current" />
                        )}
                        <span>Run</span>
                        <span className="text-[10px] text-white/75 hidden sm:inline ml-0.5">^Enter</span>
                    </button>
                </div>
            </div>

            <ProctorBanner />
            <FileTab />

            <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
                <Editor />
                <EditorOutputDrawer />
            </div>

            <CodeBuddyNotification />

            {/* Slide-out Question Viewer Drawer */}
            {showQuestionDrawer && (
                <div className="absolute top-11 right-0 bottom-0 z-30 w-full max-w-md bg-[#FFFDF4] border-l-2 border-zinc-900 shadow-2xl flex flex-col transition-all duration-200 select-text text-zinc-900">
                    <div className="flex items-center justify-between px-4 py-3 bg-[#FFD426] border-b-2 border-zinc-900">
                        <div className="flex items-center gap-2">
                            <LuBookOpen size={15} className="text-zinc-950" />
                            <h2 className="text-sm font-black text-zinc-950 truncate max-w-[280px]">
                                {problemTitle}
                            </h2>
                        </div>
                        <button
                            onClick={() => setShowQuestionDrawer(false)}
                            className="p-1 rounded-md bg-white border-2 border-zinc-900 text-zinc-900 hover:bg-zinc-100 transition-colors"
                        >
                            <LuX size={15} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs text-zinc-800 leading-relaxed custom-scrollbar">
                        <ReactMarkdown
                            components={{
                                code({ inline, className, children, ...props }: any) {
                                    const match = /language-(\w+)/.exec(className || "")
                                    return !inline ? (
                                        <SyntaxHighlighter
                                            style={dracula}
                                            language={match ? match[1] : "text"}
                                            PreTag="pre"
                                            className="!m-0 !mt-2 !mb-2 !rounded-lg !bg-[#161618] !p-2.5 !text-xs font-mono border-2 border-zinc-900"
                                        >
                                            {String(children).replace(/\n$/, "")}
                                        </SyntaxHighlighter>
                                    ) : (
                                        <code className="bg-[#FFD426]/40 text-zinc-950 px-1 py-0.5 rounded text-[11px] font-mono" {...props}>
                                            {children}
                                        </code>
                                    )
                                },
                                p({ children }) {
                                    return <p className="mb-2 last:mb-0">{children}</p>
                                },
                                h1({ children }) {
                                    return <h1 className="text-sm font-extrabold text-zinc-950 mb-2">{children}</h1>
                                },
                                h2({ children }) {
                                    return <h2 className="text-xs font-extrabold text-zinc-950 mb-1.5 mt-2">{children}</h2>
                                },
                                ul({ children }) {
                                    return <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>
                                },
                            }}
                        >
                            {problemStatement}
                        </ReactMarkdown>
                    </div>

                    <div className="p-3 bg-[#FEF9E7] border-t-2 border-zinc-900 flex justify-end">
                        <button
                            onClick={() => setShowQuestionDrawer(false)}
                            className="px-4 py-1.5 rounded-lg bg-zinc-950 text-[#FFD426] border-2 border-zinc-900 text-xs font-bold"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            <ProctorDashboard />
        </div>
    )
}

export default CodeBuddyWorkspace
