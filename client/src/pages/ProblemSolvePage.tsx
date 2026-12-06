import React, { useEffect, useState } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import Split from "react-split"
import ReactMarkdown from "react-markdown"
import CodeMirror from "@uiw/react-codemirror"
import { tokyoNight } from "@uiw/codemirror-themes-all"
import { loadLanguage } from "@uiw/codemirror-extensions-langs"
import {
	LuPlay,
	LuSend,
	LuArrowLeft,
	LuCheckCircle,
	LuXCircle,
	LuClock,
	LuCpu,
	LuCopy,
	LuCompass,
	LuCode,
} from "react-icons/lu"
import { toast } from "react-hot-toast"


interface ProblemDetail {
	id: number
	slug: string
	title: string
	difficulty: "easy" | "medium" | "hard"
	statementMd: string
	timeLimitMs: number
	memoryLimitMb: number
	version: number
	comparison: string
	samples: Array<{
		id: number
		input: string
		output: string
		explanation?: string
	}>
}

interface SampleRunResult {
	sampleIndex: number
	input: string
	expectedOutput: string
	userOutput: string
	passed: boolean
	exitCode: number | null
	stderr: string
	runtimeMs: number
	timedOut: boolean
}

interface SubmissionVerdict {
	id: number
	status: "processing" | "completed"
	verdict: "AC" | "WA" | "TLE" | "MLE" | "RE" | "CE" | "IE" | null
	failedSeed?: number | null
	runtimeMs?: number | null
	memoryKb?: number | null
	message?: string | null
}

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"

const STARTER_TEMPLATES: Record<string, string> = {
	python3: `import sys

def main():
    # Read all input from stdin
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    
    # Write your solution here
    pass

if __name__ == '__main__':
    main()
`,
	javascript: `const fs = require('fs');

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length === 0 || input[0] === '') return;

    // Write your solution here
}

main();
`,
}

const ProblemSolvePage: React.FC = () => {
	const { slug } = useParams<{ slug: string }>()
	const navigate = useNavigate()

	const [problem, setProblem] = useState<ProblemDetail | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const [language, setLanguage] = useState<string>("python3")
	const [code, setCode] = useState<string>(STARTER_TEMPLATES.python3)

	const [isRunningSamples, setIsRunningSamples] = useState(false)
	const [sampleResults, setSampleResults] = useState<SampleRunResult[] | null>(null)

	const [isSubmitting, setIsSubmitting] = useState(false)
	const [submission, setSubmission] = useState<SubmissionVerdict | null>(null)

	const [activeBottomTab, setActiveBottomTab] = useState<"samples" | "submission">("samples")

	// AI Tutor hint state
	const [tutorHint, setTutorHint] = useState<string | null>(null)
	const [loadingTutor, setLoadingTutor] = useState(false)

	useEffect(() => {
		fetch(`${BACKEND_URL}/api/problems/${slug}`)
			.then((res) => {
				if (!res.ok) throw new Error("Problem not found")
				return res.json()
			})
			.then((data) => {
				setProblem(data)
				setLoading(false)
			})
			.catch((err) => {
				setError(err.message)
				setLoading(false)
			})
	}, [slug])

	const handleLanguageChange = (newLang: string) => {
		setLanguage(newLang)
		if (STARTER_TEMPLATES[newLang]) {
			setCode(STARTER_TEMPLATES[newLang])
		}
	}

	const handleCopy = (text: string) => {
		navigator.clipboard.writeText(text)
		toast.success("Copied to clipboard!")
	}

	// Run Code against sample tests only
	const handleRunSample = async () => {
		if (!problem) return
		setIsRunningSamples(true)
		setSampleResults(null)
		setActiveBottomTab("samples")

		try {
			const res = await fetch(`${BACKEND_URL}/api/submissions/run-sample`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					problemId: problem.id,
					language,
					source: code,
				}),
			})

			const data = await res.json()
			if (!res.ok) {
				toast.error(data.error || "Execution failed")
			} else {
				setSampleResults(data.samples)
				if (data.allPassed) {
					toast.success("All sample test cases passed!")
				} else {
					toast.error("Some sample test cases failed.")
				}
			}
		} catch (err: any) {
			toast.error(err.message || "Failed to run code")
		} finally {
			setIsRunningSamples(false)
		}
	}

	// Submit solution to judge
	const handleSubmit = async () => {
		if (!problem) return
		setIsSubmitting(true)
		setSubmission(null)
		setTutorHint(null)
		setActiveBottomTab("submission")

		try {
			const res = await fetch(`${BACKEND_URL}/api/submissions`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					problemId: problem.id,
					language,
					source: code,
					userId: 1,
				}),
			})

			const data = await res.json()
			if (res.status === 429) {
				toast.error(data.error || "Rate limit: please wait 5s")
				setIsSubmitting(false)
				return
			}
			if (!res.ok) {
				toast.error(data.error || "Submission failed")
				setIsSubmitting(false)
				return
			}

			const submissionId = data.id
			setSubmission({
				id: submissionId,
				status: "processing",
				verdict: null,
			})

			// Poll submission status
			const pollInterval = setInterval(async () => {
				try {
					const pollRes = await fetch(`${BACKEND_URL}/api/submissions/${submissionId}`)
					if (pollRes.ok) {
						const pollData: SubmissionVerdict = await pollRes.json()
						if (pollData.status === "completed" && pollData.verdict) {
							setSubmission(pollData)
							clearInterval(pollInterval)
							setIsSubmitting(false)

							if (pollData.verdict === "AC") {
								toast.success("Accepted! All test cases passed.")
							} else if (pollData.verdict === "WA") {
								toast.error(`Wrong Answer on test seed #${pollData.failedSeed}`)
							} else {
								toast.error(`Verdict: ${pollData.verdict}`)
							}
						}
					}
				} catch (pollErr) {
					console.error("Polling error:", pollErr)
				}
			}, 1000)
		} catch (err: any) {
			toast.error(err.message || "Submission error")
			setIsSubmitting(false)
		}
	}

	// Request post-verdict tutor hint
	const handleAskTutor = async () => {
		if (!problem || !submission || !submission.verdict) return
		setLoadingTutor(true)
		try {
			const res = await fetch(`${BACKEND_URL}/api/tutor/hint`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					problemId: problem.id,
					code,
					language,
					verdict: submission.verdict,
				}),
			})
			const data = await res.json()
			if (res.ok) {
				setTutorHint(data.hint)
			} else {
				toast.error(data.error || "Failed to load AI tutor feedback")
			}
		} catch (err: any) {
			toast.error(err.message || "AI Tutor error")
		} finally {
			setLoadingTutor(false)
		}
	}

	if (loading) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-graph-paper">
				<div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-900 border-t-[#FFD426]"></div>
			</div>
		)
	}

	if (error || !problem) {
		return (
			<div className="flex min-h-screen flex-col items-center justify-center bg-graph-paper text-zinc-950 p-6">
				<div className="rounded-2xl border-2 border-zinc-900 bg-[#FFFDF4] p-8 shadow-[6px_6px_0px_#18181B] text-center">
					<p className="text-lg font-black uppercase text-[#881337]">{error || "Problem not found"}</p>
					<button
						onClick={() => navigate("/problems")}
						className="mt-4 rounded-lg bg-[#FFD426] border-2 border-zinc-900 px-5 py-2 text-xs font-black uppercase text-zinc-950 shadow-[2px_2px_0px_#18181B]"
					>
						Back to Problems
					</button>
				</div>
			</div>
		)
	}

	return (
		<div className="flex h-screen flex-col bg-[#FFFDF4] text-zinc-950">
			{/* Top Navbar */}
			<header className="flex h-14 items-center justify-between border-b-2 border-zinc-900 bg-[#FFD426] px-6">
				<div className="flex items-center gap-3">
					<Link to="/problems" className="flex items-center gap-1.5 rounded-lg bg-[#FFFDF4] border-2 border-zinc-900 px-3 py-1 text-xs font-black uppercase text-zinc-950 shadow-[2px_2px_0px_#18181B] hover:bg-white transition">
						<LuArrowLeft className="h-3.5 w-3.5" /> Problems
					</Link>
					<span className="text-zinc-700 font-black">/</span>
					<div className="flex items-center gap-2">
						<h1 className="text-sm font-black uppercase tracking-tight text-zinc-950">{problem.title}</h1>
						<span
							className={`rounded px-2 py-0.5 text-[10px] font-black uppercase border border-zinc-900 ${
								problem.difficulty === "easy"
									? "bg-[#10B981]/35 text-emerald-950"
									: problem.difficulty === "medium"
									? "bg-white text-zinc-950"
									: "bg-[#881337] text-white"
							}`}
						>
							{problem.difficulty}
						</span>
					</div>
				</div>

				<div className="flex items-center gap-3">
					<button
						onClick={handleRunSample}
						disabled={isRunningSamples || isSubmitting}
						className="flex items-center gap-2 rounded-lg bg-[#FFFDF4] border-2 border-zinc-900 px-4 py-1.5 text-xs font-black uppercase text-zinc-950 shadow-[2px_2px_0px_#18181B] hover:bg-white disabled:opacity-50 transition"
					>
						<LuPlay className={`h-3.5 w-3.5 ${isRunningSamples ? "animate-spin" : "text-emerald-700"}`} />
						{isRunningSamples ? "Running..." : "Run Samples"}
					</button>

					<button
						onClick={handleSubmit}
						disabled={isRunningSamples || isSubmitting}
						className="flex items-center gap-2 rounded-lg bg-[#881337] border-2 border-zinc-900 px-4 py-1.5 text-xs font-black uppercase text-white shadow-[2px_2px_0px_#18181B] hover:bg-[#9F1239] disabled:opacity-50 transition"
					>
						<LuSend className={`h-3.5 w-3.5 ${isSubmitting ? "animate-spin" : ""}`} />
						{isSubmitting ? "Judging..." : "Submit"}
					</button>
				</div>
			</header>

			{/* Main Workspace Split */}
			<div className="flex-1 overflow-hidden">
				<Split
					sizes={[45, 55]}
					minSize={300}
					gutterSize={4}
					className="flex h-full"
					gutter={() => {
						const gutter = document.createElement("div")
						gutter.className = "bg-[#18181B] cursor-col-resize transition"
						return gutter
					}}
				>
					{/* Left Pane: Problem Description */}
					<div className="h-full overflow-y-auto bg-graph-paper p-6 text-zinc-900">
						<div className="prose prose-zinc max-w-none text-sm leading-relaxed bg-white p-5 rounded-xl border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
							<ReactMarkdown>{problem.statementMd}</ReactMarkdown>
						</div>

						{/* Constraints */}
						<div className="mt-6 border-t-2 border-zinc-900/15 pt-5">
							<h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 mb-3">
								Limits & Configuration
							</h3>
							<div className="flex flex-wrap gap-2.5 text-xs font-bold text-zinc-900">
								<span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border-2 border-zinc-900">
									<LuClock className="h-3.5 w-3.5 text-[#881337]" />
									{problem.timeLimitMs} ms
								</span>
								<span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border-2 border-zinc-900">
									<LuCpu className="h-3.5 w-3.5 text-[#881337]" />
									{problem.memoryLimitMb} MB
								</span>
								<span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border-2 border-zinc-900">
									<LuCode className="h-3.5 w-3.5 text-emerald-700" />
									Mode: {problem.comparison}
								</span>
							</div>
						</div>

						{/* Sample Test Cases */}
						<div className="mt-6 border-t-2 border-zinc-900/15 pt-5">
							<h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 mb-4">
								Sample Test Cases
							</h3>
							<div className="space-y-4">
								{problem.samples.map((s, idx) => (
									<div key={s.id} className="rounded-xl border-2 border-zinc-900 bg-white overflow-hidden shadow-[3px_3px_0px_#18181B] text-xs">
										<div className="flex items-center justify-between px-4 py-2 bg-[#FFD426] border-b-2 border-zinc-900">
											<span className="font-black uppercase text-zinc-950">Example {idx + 1}</span>
											<button
												onClick={() => handleCopy(s.input)}
												className="flex items-center gap-1 text-[11px] font-bold text-zinc-950 hover:underline transition"
											>
												<LuCopy className="h-3 w-3" /> Copy Input
											</button>
										</div>
										<div className="p-4 space-y-2 font-mono">
											<div>
												<span className="text-zinc-600 font-sans font-black uppercase text-[10px] select-none">Input: </span>
												<pre className="mt-1 rounded-lg bg-[#161618] p-2.5 text-zinc-100 overflow-x-auto border border-zinc-900">
													{s.input}
												</pre>
											</div>
											<div>
												<span className="text-zinc-600 font-sans font-black uppercase text-[10px] select-none">Output: </span>
												<pre className="mt-1 rounded-lg bg-[#161618] p-2.5 text-[#10B981] overflow-x-auto border border-zinc-900">
													{s.output}
												</pre>
											</div>
											{s.explanation && (
												<div className="pt-1 text-zinc-700 font-sans">
													<span className="font-black text-zinc-950">Explanation: </span>
													{s.explanation}
												</div>
											)}
										</div>
									</div>
								))}
							</div>
						</div>
					</div>

					{/* Right Pane: Code Editor + Results Drawer */}
					<div className="flex h-full flex-col bg-[#161618]">
						{/* Editor Header */}
						<div className="flex h-11 items-center justify-between border-b-2 border-zinc-900 bg-[#FFFDF4] px-4 text-zinc-950">
							<div className="flex items-center gap-2">
								<span className="text-xs font-black uppercase tracking-wider text-zinc-700">Language:</span>
								<select
									value={language}
									onChange={(e) => handleLanguageChange(e.target.value)}
									className="rounded border-2 border-zinc-900 bg-white px-2.5 py-1 text-xs font-bold text-zinc-950 focus:outline-none"
								>
									<option value="python3">Python 3</option>
									<option value="javascript">JavaScript (Node.js)</option>
								</select>
							</div>

							<button
								onClick={() => setCode(STARTER_TEMPLATES[language] || "")}
								className="text-xs font-black uppercase text-zinc-700 hover:text-[#881337] transition"
							>
								Reset Code
							</button>
						</div>

						{/* CodeMirror Editor */}
						<div className="flex-1 overflow-auto">
							<CodeMirror
								value={code}
								height="100%"
								theme={tokyoNight}
								extensions={[loadLanguage(language === "python3" ? "python" : "javascript")!]}
								onChange={(val) => setCode(val)}
								className="h-full text-sm"
							/>
						</div>

						{/* Bottom Results Drawer */}
						<div className="h-64 border-t-2 border-zinc-900 bg-[#161618] flex flex-col text-zinc-100">
							{/* Tabs */}
							<div className="flex border-b-2 border-zinc-900 bg-[#FFFDF4] px-4 gap-1 py-1">
								<button
									onClick={() => setActiveBottomTab("samples")}
									className={`px-3 py-1.5 rounded-md text-xs font-black uppercase transition border ${
										activeBottomTab === "samples"
											? "bg-[#FFD426] border-zinc-900 text-zinc-950"
											: "border-transparent text-zinc-600 hover:text-zinc-950"
									}`}
								>
									Sample Run Results
								</button>
								<button
									onClick={() => setActiveBottomTab("submission")}
									className={`px-3 py-1.5 rounded-md text-xs font-black uppercase transition border ${
										activeBottomTab === "submission"
											? "bg-[#881337] border-zinc-900 text-white"
											: "border-transparent text-zinc-600 hover:text-zinc-950"
									}`}
								>
									Submission Verdict
								</button>
							</div>

							{/* Tab Content */}
							<div className="flex-1 overflow-y-auto p-4 text-xs">
								{activeBottomTab === "samples" && (
									<div>
										{!sampleResults ? (
											<div className="flex h-full items-center justify-center text-gray-500">
												Click &quot;Run Samples&quot; to test your code against example test cases.
											</div>
										) : (
											<div className="space-y-3">
												{sampleResults.map((r) => (
													<div
														key={r.sampleIndex}
														className={`rounded-lg border p-3 ${
															r.passed
																? "border-emerald-500/30 bg-emerald-950/10"
																: "border-rose-500/30 bg-rose-950/10"
														}`}
													>
														<div className="flex items-center justify-between mb-2">
															<span className="flex items-center gap-1.5 font-semibold">
																{r.passed ? (
																	<LuCheckCircle className="h-4 w-4 text-emerald-400" />
																) : (
																	<LuXCircle className="h-4 w-4 text-rose-400" />
																)}
																Case {r.sampleIndex}: {r.passed ? "Passed" : "Failed"}
															</span>
															<span className="text-gray-400 text-[11px]">{r.runtimeMs} ms</span>
														</div>
														<div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
															<div>
																<div className="text-gray-500">Expected:</div>
																<pre className="mt-1 rounded bg-[#16181d] p-1.5 text-emerald-400 overflow-x-auto">
																	{r.expectedOutput}
																</pre>
															</div>
															<div>
																<div className="text-gray-500">Your Output:</div>
																<pre className="mt-1 rounded bg-[#16181d] p-1.5 text-slate-300 overflow-x-auto">
																	{r.userOutput || (r.stderr ? `Error: ${r.stderr}` : "(No output)")}
																</pre>
															</div>
														</div>
													</div>
												))}
											</div>
										)}
									</div>
								)}

								{activeBottomTab === "submission" && (
									<div>
										{!submission ? (
											<div className="flex h-full items-center justify-center text-gray-500">
												Click &quot;Submit&quot; to evaluate your code against the full deterministic test bundle.
											</div>
										) : submission.status === "processing" ? (
											<div className="flex h-32 flex-col items-center justify-center gap-3">
												<div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent"></div>
												<span className="text-gray-400">Judging submission #{submission.id}...</span>
											</div>
										) : (
											<div className="space-y-4">
												{/* Verdict Banner */}
												<div
													className={`rounded-xl border p-4 ${
														submission.verdict === "AC"
															? "border-emerald-500/40 bg-emerald-950/20"
															: submission.verdict === "WA"
															? "border-rose-500/40 bg-rose-950/20"
															: submission.verdict === "TLE"
															? "border-amber-500/40 bg-amber-950/20"
															: "border-purple-500/40 bg-purple-950/20"
													}`}
												>
													<div className="flex items-center justify-between">
														<div className="flex items-center gap-2">
															{submission.verdict === "AC" ? (
																<LuCheckCircle className="h-6 w-6 text-emerald-400" />
															) : (
																<LuXCircle className="h-6 w-6 text-rose-400" />
															)}
															<div>
																<h4 className="text-base font-bold text-white">
																	{submission.verdict === "AC" && "Accepted"}
																	{submission.verdict === "WA" && "Wrong Answer"}
																	{submission.verdict === "TLE" && "Time Limit Exceeded"}
																	{submission.verdict === "MLE" && "Memory Limit Exceeded"}
																	{submission.verdict === "CE" && "Compilation Error"}
																	{submission.verdict === "RE" && "Runtime Error"}
																</h4>
																<p className="text-xs text-gray-400">
																	{submission.verdict === "AC" &&
																		`All hidden testcases passed deterministically.`}
																	{submission.verdict === "WA" &&
																		`Failed on test seed #${submission.failedSeed} (hidden test inputs kept hidden).`}
																	{submission.verdict !== "AC" &&
																		submission.verdict !== "WA" &&
																		(submission.message || "Execution stopped.")}
																</p>
															</div>
														</div>

														<div className="flex items-center gap-3 text-right text-xs text-gray-400">
															{submission.runtimeMs != null && (
																<span>Runtime: {submission.runtimeMs} ms</span>
															)}
															{submission.memoryKb != null && (
																<span>Memory: {(submission.memoryKb / 1024).toFixed(1)} MB</span>
															)}
														</div>

													</div>

													{/* AI Tutor Button */}
													<div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between">
														<span className="text-[11px] text-gray-400">
															Need guidance without spoiling the solution?
														</span>
														<button
															onClick={handleAskTutor}
															disabled={loadingTutor}
															className="flex items-center gap-1.5 rounded-lg bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 text-xs font-semibold text-indigo-400 hover:bg-indigo-500/30 transition"
														>
															<LuCompass className="h-3.5 w-3.5" />
															{loadingTutor
																? "Analyzing..."
																: submission.verdict === "AC"
																? "Analyze Complexity"
																: "Ask AI Tutor Hint"}
														</button>
													</div>

													{/* Render Tutor Hint */}
													{tutorHint && (
														<div className="mt-3 rounded-lg border border-indigo-500/30 bg-indigo-950/30 p-3 text-indigo-200">
															<div className="flex items-center gap-1.5 font-semibold text-indigo-300 mb-1">
																<LuCompass className="h-3.5 w-3.5" />
																<span>AI Tutor Feedback:</span>
															</div>
															<p className="whitespace-pre-line text-xs leading-relaxed">
																{tutorHint}
															</p>
														</div>
													)}
												</div>
											</div>
										)}
									</div>
								)}
							</div>
						</div>
					</div>
				</Split>
			</div>
		</div>
	)
}

export default ProblemSolvePage
