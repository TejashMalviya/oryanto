import { useFileSystem } from "@/context/FileContext"
import { getIconClassName } from "@/utils/getIconClassName"
import { Icon } from "@iconify/react"
import { IoClose } from "react-icons/io5"
import cn from "classnames"
import { useEffect, useRef } from "react"
import customMapping from "@/utils/customMapping"
import { useSettings } from "@/context/SettingContext"
import langMap from "lang-map"

function FileTab() {
    const {
        openFiles,
        closeFile,
        activeFile,
        updateFileContent,
        setActiveFile,
    } = useFileSystem()
    const fileTabRef = useRef<HTMLDivElement>(null)
    const { setLanguage } = useSettings()

    const changeActiveFile = (fileId: string) => {
        // If the file is already active, do nothing
        if (activeFile?.id === fileId) return

        updateFileContent(activeFile?.id || "", activeFile?.content || "")

        const file = openFiles.find((file) => file.id === fileId)
        if (file) {
            setActiveFile(file)
        }
    }

    useEffect(() => {
        const fileTabNode = fileTabRef.current
        if (!fileTabNode) return

        const handleWheel = (e: WheelEvent) => {
            if (e.deltaY > 0) {
                fileTabNode.scrollLeft += 100
            } else {
                fileTabNode.scrollLeft -= 100
            }
        }

        fileTabNode.addEventListener("wheel", handleWheel)

        return () => {
            fileTabNode.removeEventListener("wheel", handleWheel)
        }
    }, [])

    // Update the editor language when a file is opened
    useEffect(() => {
        if (activeFile?.name === undefined) return
        // Get file extension on file open and set language when file is opened
        const extension = activeFile.name.split(".").pop()
        if (!extension) return

        // Check if custom mapping exists
        if (customMapping[extension]) {
            setLanguage(customMapping[extension])
            return
        }

        const language = langMap.languages(extension)
        setLanguage(language[0])
    }, [activeFile?.name, setLanguage])

    return (
        <div
            className="flex h-[48px] w-full select-none gap-1.5 overflow-x-auto bg-[#FFD426] border-b-2 border-zinc-900 px-3 pt-2 pb-0"
            ref={fileTabRef}
        >
            {openFiles.map((file) => {
                const isActive = file.id === activeFile?.id
                return (
                    <span
                        key={file.id}
                        className={cn(
                            "flex w-fit cursor-pointer items-center rounded-t-lg border-2 border-b-0 px-3 py-1 text-xs font-bold transition-colors",
                            isActive
                                ? "bg-[#FFFDF4] border-zinc-900 text-zinc-950"
                                : "bg-white/60 border-zinc-900/40 text-zinc-800 hover:bg-white/90"
                        )}
                        onClick={() => changeActiveFile(file.id)}
                    >
                        <Icon
                            icon={getIconClassName(file.name)}
                            fontSize={18}
                            className="mr-2 min-w-fit"
                        />
                        <p
                            className="flex-grow cursor-pointer overflow-hidden truncate"
                            title={file.name}
                        >
                            {file.name}
                        </p>
                        <IoClose
                            className="ml-2.5 inline rounded hover:bg-[#FFD426] text-zinc-900"
                            size={16}
                            onClick={(e) => {
                                e.stopPropagation()
                                closeFile(file.id)
                            }}
                        />
                    </span>
                )
            })}
        </div>
    )
}

export default FileTab
