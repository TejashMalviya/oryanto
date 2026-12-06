import { useState } from "react"
import { useArena } from "@/context/ArenaContext"
import { LuCheck, LuX, LuChevronDown, LuChevronUp, LuTerminal, LuPlay, LuCode, LuZap, LuGauge, LuLayers } from "react-icons/lu"
import { ARENA_STATUS } from "@/types/arena"

const ArenaTestResults = () => {
    const { 
        testResults, 
        submissionResult, 
        isRunning, 
        isSubmitting, 
        currentArena,
        customInput,
        setCustomInput,
        customOutput,
        runTests
    } = useArena()

    const [isExpanded, setIsExpanded] = useState(true)
    const [activeTab, setActiveTab] = useState<"tests" | "custom">("tests")

    const isLive = currentArena?.status === ARENA_STATUS.LIVE
    const isLoading = isRunning || isSubmitting
    const title = isSubmitting ? "Submission Analysis" : activeTab === "custom" ? "Custom Input & Output" : "Test Results"
    
    // Status color computation
    let statusColor = "text-zinc-950"
    let statusBg = "bg-[#FFFDF4]"
    
    if (submissionResult) {
        if (submissionResult.verdict === "ACCEPTED") {
            statusColor = "text-zinc-950"
            statusBg = "bg-[#10B981]/30"
        } else {
            statusColor = "text-[#881337]"
            statusBg = "bg-[#FFE4E6]"
        }
    } else if (testResults.length > 0 && activeTab === "tests") {
        const allPassed = testResults.every(t => t.passed)
        if (allPassed) {
            statusColor = "text-zinc-950"
            statusBg = "bg-[#10B981]/30"
        } else {
            statusColor = "text-[#881337]"
            statusBg = "bg-[#FFE4E6]"
        }
    }

    const handleRunCustom = () => {
        runTests(customInput)
    }

    return (
        <div className={`border-t-2 border-zinc-900 bg-[#161618] flex flex-col transition-all duration-300 ${isExpanded ? 'h-72' : 'h-10'} shrink-0 z-10`}>
            {/* Header / Toggle & Tabs */}
            <div className={`h-10 w-full px-4 flex items-center justify-between font-black text-xs border-b-2 border-zinc-900 transition-colors ${statusBg} ${statusColor}`}>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="flex items-center gap-2 hover:opacity-80 transition-opacity uppercase tracking-wide"
                    >
                        <LuTerminal />
                        <span>{title}</span>
                    </button>

                    {/* Tab Switcher */}
                    <div className="flex items-center bg-white rounded-lg p-0.5 text-xs font-bold border border-zinc-900">
                        <button
                            onClick={() => { setActiveTab("tests"); if (!isExpanded) setIsExpanded(true); }}
                            className={`px-3 py-0.5 rounded-md transition-all ${activeTab === "tests" ? "bg-[#FFD426] text-zinc-950 font-black" : "text-zinc-600 hover:text-zinc-950"}`}
                        >
                            Test Cases
                        </button>
                        <button
                            onClick={() => { setActiveTab("custom"); if (!isExpanded) setIsExpanded(true); }}
                            className={`px-3 py-0.5 rounded-md transition-all ${activeTab === "custom" ? "bg-[#881337] text-white font-black" : "text-zinc-600 hover:text-zinc-950"}`}
                        >
                            Custom Input & Output
                        </button>
                    </div>

                    {isLoading && (
                        <span className="ml-2 flex gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: '0ms' }}></span>
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: '150ms' }}></span>
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: '300ms' }}></span>
                        </span>
                    )}
                </div>
                
                <div className="flex items-center gap-4">
                    {!isLoading && submissionResult && (
                        <span className="text-[11px] bg-white text-zinc-950 border border-zinc-900 px-2 py-0.5 rounded uppercase font-mono font-black">
                            {submissionResult.verdict.replace(/_/g, ' ')}
                        </span>
                    )}
                    {!isLoading && testResults.length > 0 && !submissionResult && activeTab === "tests" && (
                        <span className="text-xs font-mono font-black">
                            {testResults.filter(t => t.passed).length} / {testResults.length} Passed
                        </span>
                    )}
                    <button onClick={() => setIsExpanded(!isExpanded)} className="text-zinc-800 hover:text-zinc-950">
                        {isExpanded ? <LuChevronDown /> : <LuChevronUp />}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            {isExpanded && (
                <div className="flex-grow overflow-auto p-4 custom-scrollbar">
                    {isLoading ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-4">
                            <div className="w-10 h-10 border-4 border-current border-t-transparent rounded-full animate-spin"></div>
                            <p>{isSubmitting ? "Evaluating code quality, approach, and efficiency..." : "Executing full program against input..."}</p>
                        </div>
                    ) : activeTab === "custom" ? (
                        /* Custom Input & Output Section */
                        <div className="h-full flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                    Interactive Standard I/O Testing
                                </span>
                                <button
                                    onClick={handleRunCustom}
                                    disabled={!isLive || isLoading}
                                    className="flex items-center gap-1.5 px-3 py-1 bg-primary text-black font-semibold text-xs rounded hover:bg-primary/90 disabled:opacity-50 transition-all"
                                >
                                    <LuPlay size={12} />
                                    Run Custom Input
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3 flex-grow min-h-[140px]">
                                {/* Custom Input */}
                                <div className="flex flex-col bg-black/40 border border-gray-700 rounded-lg p-2.5">
                                    <label className="text-xs text-gray-400 font-semibold mb-1">Standard Input (stdin)</label>
                                    <textarea
                                        value={customInput}
                                        onChange={(e) => setCustomInput(e.target.value)}
                                        placeholder="Type or paste input for your main() method here..."
                                        className="w-full flex-grow bg-transparent text-gray-200 font-mono text-xs resize-none focus:outline-none custom-scrollbar"
                                    />
                                </div>

                                {/* Custom Output */}
                                <div className="flex flex-col bg-black/40 border border-gray-700 rounded-lg p-2.5">
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs text-gray-400 font-semibold">Standard Output (stdout)</label>
                                        {customOutput && (
                                            <span className="text-[10px] font-mono text-gray-400">
                                                {customOutput.executionTime}ms
                                            </span>
                                        )}
                                    </div>
                                    <div className="w-full flex-grow font-mono text-xs overflow-auto custom-scrollbar">
                                        {customOutput ? (
                                            <>
                                                {customOutput.stdout && (
                                                    <pre className="text-green-400 whitespace-pre-wrap">{customOutput.stdout}</pre>
                                                )}
                                                {customOutput.stderr && (
                                                    <pre className="text-red-400 whitespace-pre-wrap mt-1">{customOutput.stderr}</pre>
                                                )}
                                                {!customOutput.stdout && !customOutput.stderr && (
                                                    <span className="text-gray-500 italic">Program finished with no output.</span>
                                                )}
                                            </>
                                        ) : (
                                            <span className="text-gray-600 italic">Click "Run Custom Input" to see execution output.</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : submissionResult ? (
                        /* Submission & Quality Analysis View */
                        <div className="space-y-4">
                            {/* Summary Card */}
                            <div className={`p-5 rounded-xl border ${submissionResult.verdict === 'ACCEPTED' ? 'bg-green-900/20 border-green-800' : 'bg-red-900/20 border-red-800'}`}>
                                <div className="flex items-center justify-between mb-3">
                                    <div>
                                        <h3 className={`text-xl font-bold ${submissionResult.verdict === 'ACCEPTED' ? 'text-green-400' : 'text-red-400'}`}>
                                            {submissionResult.verdict.replace(/_/g, ' ')}
                                        </h3>
                                        <p className="text-xs text-gray-300 mt-0.5">
                                            Passed {submissionResult.testCasesPassed} of {submissionResult.totalTestCases} test cases • {submissionResult.executionTime}ms
                                        </p>
                                    </div>
                                    {submissionResult.scoring && (
                                        <div className="text-right">
                                            <span className="text-3xl font-extrabold text-white font-mono">
                                                {submissionResult.scoring.total}
                                            </span>
                                            <span className="text-xs text-gray-400 block font-sans">/ 100 Quality Score</span>
                                        </div>
                                    )}
                                </div>

                                {/* Quality Breakdown Badges */}
                                {submissionResult.scoring && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-gray-700/50">
                                        <div className="bg-black/30 p-2 rounded-lg border border-gray-800">
                                            <div className="flex items-center gap-1.5 text-xs text-blue-400 font-semibold mb-0.5">
                                                <LuCode size={13} />
                                                <span>Code Quality</span>
                                            </div>
                                            <span className="text-sm font-bold font-mono text-white">
                                                {submissionResult.scoring.codeQuality} / 35
                                            </span>
                                        </div>

                                        <div className="bg-black/30 p-2 rounded-lg border border-gray-800">
                                            <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold mb-0.5">
                                                <LuZap size={13} />
                                                <span>Efficiency</span>
                                            </div>
                                            <span className="text-sm font-bold font-mono text-white">
                                                {submissionResult.scoring.efficiency} / 35
                                            </span>
                                        </div>

                                        <div className="bg-black/30 p-2 rounded-lg border border-gray-800">
                                            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold mb-0.5">
                                                <LuGauge size={13} />
                                                <span>Complexity</span>
                                            </div>
                                            <span className="text-xs font-bold font-mono text-white">
                                                {submissionResult.scoring.timeComplexity || "O(N)"} • {submissionResult.scoring.spaceComplexity || "O(1)"}
                                            </span>
                                        </div>

                                        <div className="bg-black/30 p-2 rounded-lg border border-gray-800">
                                            <div className="flex items-center gap-1.5 text-xs text-purple-400 font-semibold mb-0.5">
                                                <LuLayers size={13} />
                                                <span>Approach</span>
                                            </div>
                                            <span className="text-xs font-semibold text-gray-200 truncate block">
                                                {submissionResult.scoring.approach || "Standard Solution"}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {submissionResult.scoring?.feedback && (
                                    <div className="mt-3 p-2.5 bg-black/40 rounded-lg text-xs text-gray-300 border border-gray-800">
                                        <span className="font-semibold text-primary">AI Review: </span>
                                        {submissionResult.scoring.feedback}
                                    </div>
                                )}
                            </div>

                            {/* Test Cases Breakdown */}
                            {testResults.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-xs uppercase font-semibold text-gray-400">Sample Test Case Results</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {testResults.map((result, idx) => (
                                            <div key={result.testCaseId || result.id || idx} className={`rounded-lg border p-2.5 ${result.passed ? 'border-green-900 bg-green-900/10' : 'border-red-900 bg-red-900/10'}`}>
                                                <div className="flex items-center justify-between text-xs font-semibold">
                                                    <span className={`flex items-center gap-1.5 ${result.passed ? 'text-green-400' : 'text-red-400'}`}>
                                                        {result.passed ? <LuCheck size={14} /> : <LuX size={14} />}
                                                        Test Case {idx + 1}
                                                    </span>
                                                    <span className="font-mono text-gray-400 text-[10px]">{result.executionTime}ms</span>
                                                </div>
                                                {!result.passed && result.error && (
                                                    <p className="text-[11px] text-red-400 font-mono mt-1 line-clamp-2">{result.error}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : testResults.length > 0 ? (
                        /* Sample Test Run Breakdown */
                        <div className="space-y-3">
                            {testResults.map((result, idx) => (
                                <div key={result.testCaseId || result.id || idx} className={`rounded-lg border overflow-hidden ${result.passed ? 'border-green-900 bg-green-900/10' : 'border-red-900 bg-red-900/10'}`}>
                                    <div className={`px-4 py-2 flex items-center justify-between font-semibold text-sm ${result.passed ? 'bg-green-900/20 text-green-400' : 'bg-red-900/20 text-red-400'}`}>
                                        <div className="flex items-center gap-2">
                                            {result.passed ? <LuCheck size={16} /> : <LuX size={16} />}
                                            Test Case {idx + 1}
                                        </div>
                                        <span className="font-mono text-xs opacity-75">{result.executionTime}ms</span>
                                    </div>

                                    <div className="p-3 space-y-2 text-xs font-mono">
                                        {result.input !== undefined && (
                                            <div className="text-gray-400">
                                                <span className="text-[10px] uppercase text-gray-500 block">Input:</span>
                                                <pre className="bg-black/40 p-2 rounded text-gray-300 whitespace-pre-wrap">{result.input}</pre>
                                            </div>
                                        )}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <div>
                                                <span className="text-[10px] uppercase text-gray-500 block">Expected:</span>
                                                <pre className="bg-black/40 p-2 rounded text-emerald-300 whitespace-pre-wrap">{result.expectedOutput}</pre>
                                            </div>
                                            <div>
                                                <span className="text-[10px] uppercase text-gray-500 block">Actual:</span>
                                                <pre className={`bg-black/40 p-2 rounded whitespace-pre-wrap ${result.passed ? 'text-emerald-300' : 'text-red-300'}`}>
                                                    {result.actualOutput || (result.error ? "(error)" : "(empty)")}
                                                </pre>
                                            </div>
                                        </div>
                                        {!result.passed && result.error && (
                                            <pre className="bg-black/50 p-2.5 rounded text-red-400 border border-red-900/50 whitespace-pre-wrap">
                                                {result.error}
                                            </pre>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center text-gray-500 text-xs italic">
                            Click "Run Tests" to test sample inputs, or switch to "Custom Input & Output" to test custom values.
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default ArenaTestResults
