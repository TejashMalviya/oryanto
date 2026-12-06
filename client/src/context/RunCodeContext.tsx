import axiosInstance from "@/api/pistonApi"
import { Language, RunContext as RunContextType } from "@/types/run"
import langMap from "lang-map"
import {
    ReactNode,
    createContext,
    useContext,
    useEffect,
    useState,
} from "react"
import toast from "react-hot-toast"
import { useFileSystem } from "./FileContext"

const RunCodeContext = createContext<RunContextType | null>(null)

export const useRunCode = () => {
    const context = useContext(RunCodeContext)
    if (context === null) {
        throw new Error(
            "useRunCode must be used within a RunCodeContextProvider",
        )
    }
    return context
}

const RunCodeContextProvider = ({ children }: { children: ReactNode }) => {
    const { activeFile } = useFileSystem()
    const [input, setInput] = useState<string>("")
    const [output, setOutput] = useState<string>("")
    const [isRunning, setIsRunning] = useState<boolean>(false)
    const [supportedLanguages, setSupportedLanguages] = useState<Language[]>([])
    const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null)

    const [isOutputOpen, setIsOutputOpen] = useState<boolean>(false)

    useEffect(() => {
        const fetchSupportedLanguages = async () => {
            try {
                const languages = await axiosInstance.get("/runtimes")
                setSupportedLanguages(languages.data)
            } catch (error: any) {
                console.warn("Failed to fetch supported languages, using built-in defaults")
                setSupportedLanguages([
                    { language: "javascript", version: "node", aliases: ["js", "node", "javascript"] },
                    { language: "typescript", version: "node", aliases: ["ts", "typescript"] },
                    { language: "python", version: "3", aliases: ["py", "python", "python3"] },
                    { language: "java", version: "17", aliases: ["java", "jar"] },
                ])
            }
        }

        fetchSupportedLanguages()
    }, [])

    const resolveLanguage = (fileName: string): Language | null => {
        const ext = fileName.split(".").pop()?.toLowerCase() || ""
        const knownDefaults: Record<string, Language> = {
            js: { language: "javascript", version: "node", aliases: ["js", "node", "javascript"] },
            jsx: { language: "javascript", version: "node", aliases: ["jsx", "javascript"] },
            ts: { language: "typescript", version: "node", aliases: ["ts", "typescript"] },
            tsx: { language: "typescript", version: "node", aliases: ["tsx", "typescript"] },
            py: { language: "python", version: "3", aliases: ["py", "python", "python3"] },
            java: { language: "java", version: "17", aliases: ["java", "jar"] },
        }

        if (knownDefaults[ext]) {
            return knownDefaults[ext]
        }

        if (supportedLanguages.length > 0) {
            const byAlias = supportedLanguages.find((lang) =>
                lang.aliases?.some((a) => a.toLowerCase() === ext)
            )
            if (byAlias) return byAlias

            const mappedNames = langMap.languages(ext) || []
            const byMap = supportedLanguages.find((lang) =>
                mappedNames.some((name) =>
                    name.toLowerCase().includes(lang.language.toLowerCase())
                )
            )
            if (byMap) return byMap
        }

        return null
    }

    // Set the selected language based on the file extension
    useEffect(() => {
        if (!activeFile?.name) return
        const lang = resolveLanguage(activeFile.name)
        setSelectedLanguage(lang)
    }, [activeFile?.name, supportedLanguages])

    const clearOutput = () => setOutput("")

    const runCode = async () => {
        const toastId = toast.loading("Running code...")
        try {
            if (!activeFile) {
                toast.error("Please open a file to run the code", { id: toastId })
                return
            }

            const langToRun = selectedLanguage || resolveLanguage(activeFile.name)
            if (!langToRun?.language) {
                toast.error(`Cannot auto-detect language for ${activeFile.name}.`, { id: toastId })
                return
            }

            setIsOutputOpen(true)
            setIsRunning(true)
            setOutput("Running code...")

            const { language, version } = langToRun
            const langName = language.toLowerCase().trim()

            const response = await axiosInstance.post("/execute", {
                language: langName,
                version: version || "latest",
                files: [{ name: activeFile.name, content: activeFile.content ?? "" }],
                stdin: input,
            })

            const runData = response.data?.run
            if (runData) {
                if (runData.stderr && runData.stderr.trim().length > 0) {
                    setOutput(runData.stderr + (runData.stdout ? `\n${runData.stdout}` : ""))
                    toast.error("Execution completed with errors", { id: toastId })
                } else {
                    const resultText = runData.stdout || "Program executed successfully with no output."
                    setOutput(resultText)
                    toast.success("Execution completed!", { id: toastId })
                }
            } else {
                setOutput(response.data?.output || "Executed successfully.")
                toast.success("Execution completed!", { id: toastId })
            }
        } catch (error: any) {
            const errorMessage =
                error?.response?.data?.message ||
                error?.response?.data?.run?.stderr ||
                error?.response?.data?.run?.output ||
                error?.response?.data?.error ||
                error?.message ||
                "Failed to run the code"

            console.error("Run code error:", error?.response?.data || error)
            setOutput(String(errorMessage))
            toast.error(String(errorMessage), { id: toastId })
        } finally {
            setIsRunning(false)
        }
    }

    return (
        <RunCodeContext.Provider
            value={{
                input,
                setInput,
                output,
                isRunning,
                supportedLanguages,
                selectedLanguage,
                setSelectedLanguage,
                isOutputOpen,
                setIsOutputOpen,
                runCode,
                clearOutput,
            }}
        >
            {children}
        </RunCodeContext.Provider>
    )
}

export { RunCodeContextProvider }
export default RunCodeContext
