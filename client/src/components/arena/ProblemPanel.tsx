import { useArena } from "@/context/ArenaContext"
import ReactMarkdown from "react-markdown"

const ProblemPanel = () => {
    const { problem } = useArena()

    if (!problem) {
        return (
            <div className="h-full flex flex-col justify-center items-center text-zinc-700">
                <div className="w-8 h-8 border-4 border-zinc-900 border-t-[#FFD426] rounded-full animate-spin mb-4"></div>
                <p className="text-xs font-black uppercase tracking-wider">Loading problem details...</p>
            </div>
        )
    }

    return (
        <div className="prose prose-zinc max-w-none pb-10 text-zinc-900">
            <h1 className="text-2xl font-black uppercase tracking-tight text-zinc-950 mb-3 pb-3 border-b-2 border-zinc-900">
                {problem.title}
            </h1>
            
            <div className="flex flex-wrap gap-2 mb-6">
                <span className="text-xs px-2.5 py-0.5 rounded font-black uppercase bg-[#FFD426] text-zinc-950 border-2 border-zinc-900">
                    {problem.difficulty}
                </span>
                {problem.topics.map(topic => (
                    <span key={topic} className="text-xs px-2.5 py-0.5 rounded font-bold bg-white text-zinc-900 border-2 border-zinc-900">
                        {topic}
                    </span>
                ))}
            </div>

            <div className="mb-6 text-sm leading-relaxed font-medium text-zinc-900 bg-white p-4 rounded-xl border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B]">
                <ReactMarkdown>{problem.description}</ReactMarkdown>
            </div>

            <div className="mb-5">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 mb-2">Input Format</h3>
                <div className="bg-white p-4 rounded-xl border-2 border-zinc-900 text-sm text-zinc-900">
                    <ReactMarkdown>{problem.inputFormat}</ReactMarkdown>
                </div>
            </div>

            <div className="mb-5">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 mb-2">Output Format</h3>
                <div className="bg-white p-4 rounded-xl border-2 border-zinc-900 text-sm text-zinc-900">
                    <ReactMarkdown>{problem.outputFormat}</ReactMarkdown>
                </div>
            </div>

            {problem.constraints && problem.constraints.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 mb-2">Constraints</h3>
                    <ul className="list-disc pl-6 space-y-1 text-xs text-zinc-900 font-mono bg-[#FFFDF4] p-4 rounded-xl border-2 border-zinc-900">
                        {problem.constraints.map((constraint, idx) => (
                            <li key={idx}>
                                <ReactMarkdown>{constraint}</ReactMarkdown>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 mb-2">Examples</h3>
                {problem.examples.map((example, idx) => (
                    <div key={idx} className="bg-white border-2 border-zinc-900 rounded-xl overflow-hidden shadow-[3px_3px_0px_#18181B]">
                        <div className="bg-[#FFD426] px-4 py-1.5 font-black uppercase text-xs text-zinc-950 border-b-2 border-zinc-900">
                            Example {idx + 1}
                        </div>
                        <div className="p-4 space-y-3">
                            <div>
                                <div className="text-[10px] text-zinc-600 mb-1 font-black uppercase">Input</div>
                                <pre className="bg-[#161618] p-3 rounded-lg text-xs text-zinc-100 font-mono overflow-x-auto border border-zinc-900">
                                    {example.input}
                                </pre>
                            </div>
                            <div>
                                <div className="text-[10px] text-zinc-600 mb-1 font-black uppercase">Output</div>
                                <pre className="bg-[#161618] p-3 rounded-lg text-xs text-[#10B981] font-mono overflow-x-auto border border-zinc-900">
                                    {example.output}
                                </pre>
                            </div>
                            {example.explanation && (
                                <div>
                                    <div className="text-[10px] text-zinc-600 mb-1 font-black uppercase">Explanation</div>
                                    <div className="text-xs font-medium text-zinc-800 bg-[#FFFDF4] p-3 rounded-lg border border-zinc-900/30">
                                        <ReactMarkdown>{example.explanation}</ReactMarkdown>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default ProblemPanel
