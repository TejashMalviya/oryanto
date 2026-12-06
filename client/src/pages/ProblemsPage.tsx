import React, { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { LuCode, LuSwords, LuClock, LuCpu, LuCheckCircle, LuArrowLeft } from "react-icons/lu"

interface ProblemItem {
	id: number
	slug: string
	title: string
	difficulty: "easy" | "medium" | "hard"
	timeLimitMs: number
	memoryLimitMb: number
	version: number
}

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"

const ProblemsPage: React.FC = () => {
	const [problems, setProblems] = useState<ProblemItem[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const navigate = useNavigate()

	useEffect(() => {
		fetch(`${BACKEND_URL}/api/problems`)
			.then((res) => {
				if (!res.ok) throw new Error("Failed to fetch problems")
				return res.json()
			})
			.then((data) => {
				setProblems(data)
				setLoading(false)
			})
			.catch((err) => {
				setError(err.message)
				setLoading(false)
			})
	}, [])

	const getDifficultyBadge = (diff: string) => {
		switch (diff.toLowerCase()) {
			case "easy":
				return (
					<span className="rounded-md bg-[#10B981]/35 px-2.5 py-0.5 text-[11px] font-black uppercase text-emerald-950 border border-zinc-900">
						Easy
					</span>
				)
			case "medium":
				return (
					<span className="rounded-md bg-[#FFD426] px-2.5 py-0.5 text-[11px] font-black uppercase text-zinc-950 border border-zinc-900">
						Medium
					</span>
				)
			case "hard":
				return (
					<span className="rounded-md bg-[#881337] px-2.5 py-0.5 text-[11px] font-black uppercase text-white border border-zinc-900">
						Hard
					</span>
				)
			default:
				return <span className="font-bold">{diff}</span>
		}
	}

	return (
		<div className="min-h-screen bg-graph-paper text-zinc-950">
			{/* Header */}
			<header className="border-b-2 border-zinc-900 bg-[#FFD426] px-6 py-4">
				<div className="mx-auto flex max-w-7xl items-center justify-between">
					<div className="flex items-center gap-3">
						<Link to="/" className="flex items-center gap-2 transition hover:opacity-85">
							<span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-zinc-900 bg-[#FFFDF4]">
								<LuCode className="h-4 w-4 text-[#881337]" />
							</span>
							<span className="text-xl font-black tracking-tight uppercase text-zinc-950">
								ORY<span className="text-[#881337]">ANTO</span>
							</span>
						</Link>
						<span className="text-zinc-700 font-black">/</span>
						<span className="font-black uppercase text-xs tracking-wider text-zinc-900">Practice Problems</span>
					</div>
					<div className="flex items-center gap-3">
						<button
							onClick={() => navigate("/arena")}
							className="flex items-center gap-2 rounded-lg bg-[#881337] border-2 border-zinc-900 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-[3px_3px_0px_#18181B] hover:bg-[#9F1239] transition"
						>
							<LuSwords className="h-4 w-4" />
							Enter Arena
						</button>
						<button
							onClick={() => navigate("/")}
							className="flex items-center gap-1.5 rounded-lg bg-[#FFFDF4] border-2 border-zinc-900 px-3 py-2 text-xs font-black uppercase text-zinc-950 shadow-[2px_2px_0px_#18181B] hover:bg-white transition"
						>
							<LuArrowLeft className="h-3.5 w-3.5" /> Home
						</button>
					</div>
				</div>
			</header>

			{/* Main Content */}
			<main className="mx-auto max-w-7xl px-6 py-10">
				{/* Hero Section */}
				<div className="mb-8 rounded-2xl bg-[#FFFDF4] p-8 border-2 border-zinc-900 shadow-[6px_6px_0px_#18181B]">
					<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
						<div>
							<div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#FFD426] border border-zinc-900 text-zinc-950 text-[11px] font-black mb-3 uppercase tracking-wider">
								<LuCode className="h-3.5 w-3.5" />
								<span>Zero-Storage Judge Platform</span>
							</div>
							<h1 className="text-3xl font-black uppercase tracking-tight text-zinc-950">Problem Catalog</h1>
							<p className="mt-2 text-zinc-700 max-w-2xl text-sm font-medium leading-relaxed">
								Practice competitive programming problems judged by our zero-storage testcase
								generator engine. Deterministic, fast, and sandboxed with fail-fast tier evaluation.
							</p>
						</div>
					</div>
				</div>

				{/* Problems List */}
				{loading ? (
					<div className="flex h-64 items-center justify-center">
						<div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-900 border-t-[#FFD426]"></div>
					</div>
				) : error ? (
					<div className="rounded-xl border-2 border-zinc-900 bg-[#FFE4E6] p-6 text-center text-[#881337] font-bold shadow-[4px_4px_0px_#18181B]">
						<p>{error}</p>
					</div>
				) : problems.length === 0 ? (
					<div className="rounded-xl border-2 border-zinc-900 bg-[#FFFDF4] p-12 text-center text-zinc-600 font-bold shadow-[4px_4px_0px_#18181B]">
						<p>No problems published yet.</p>
					</div>
				) : (
					<div className="overflow-hidden rounded-2xl border-2 border-zinc-900 bg-[#FFFDF4] shadow-[6px_6px_0px_#18181B]">
						<table className="w-full text-left text-sm">
							<thead className="border-b-2 border-zinc-900 bg-[#FFD426] text-[11px] font-black uppercase tracking-wider text-zinc-950">
								<tr>
									<th className="py-3.5 px-6">Status</th>
									<th className="py-3.5 px-6">Title</th>
									<th className="py-3.5 px-6">Difficulty</th>
									<th className="py-3.5 px-6">Time Limit</th>
									<th className="py-3.5 px-6">Memory Limit</th>
									<th className="py-3.5 px-6 text-right">Action</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-zinc-900/15">
								{problems.map((p, idx) => (
									<tr
										key={p.id}
										className="hover:bg-[#FFD426]/20 transition-colors group cursor-pointer"
										onClick={() => navigate(`/problems/${p.slug}`)}
									>
										<td className="py-4 px-6">
											<LuCheckCircle className="h-4 w-4 text-zinc-400 group-hover:text-emerald-700 transition" />
										</td>
										<td className="py-4 px-6 font-black text-zinc-950 group-hover:text-[#881337] transition">
											{idx + 1}. {p.title}
										</td>
										<td className="py-4 px-6">{getDifficultyBadge(p.difficulty)}</td>
										<td className="py-4 px-6 text-zinc-700 font-mono text-xs font-bold">
											<span className="flex items-center gap-1.5">
												<LuClock className="h-3.5 w-3.5 text-zinc-600" />
												{p.timeLimitMs} ms
											</span>
										</td>
										<td className="py-4 px-6 text-zinc-700 font-mono text-xs font-bold">
											<span className="flex items-center gap-1.5">
												<LuCpu className="h-3.5 w-3.5 text-zinc-600" />
												{p.memoryLimitMb} MB
											</span>
										</td>
										<td className="py-4 px-6 text-right">
											<button
												onClick={(e) => {
													e.stopPropagation()
													navigate(`/problems/${p.slug}`)
												}}
												className="rounded-lg bg-white border-2 border-zinc-900 px-3.5 py-1.5 text-xs font-black uppercase text-zinc-950 shadow-[2px_2px_0px_#18181B] group-hover:bg-[#10B981] transition"
											>
												Solve Challenge
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</main>
		</div>
	)
}

export default ProblemsPage
