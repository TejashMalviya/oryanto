import { useAppContext } from "@/context/AppContext"
import { useChatRoom } from "@/context/ChatContext"
import { SyntheticEvent, useEffect, useRef } from "react"

function ChatList() {
    const {
        messages,
        isNewMessage,
        setIsNewMessage,
        lastScrollHeight,
        setLastScrollHeight,
    } = useChatRoom()
    const { currentUser } = useAppContext()
    const messagesContainerRef = useRef<HTMLDivElement | null>(null)

    const handleScroll = (e: SyntheticEvent) => {
        const container = e.target as HTMLDivElement
        setLastScrollHeight(container.scrollTop)
    }

    // Scroll to bottom when messages change
    useEffect(() => {
        if (!messagesContainerRef.current) return
        messagesContainerRef.current.scrollTop =
            messagesContainerRef.current.scrollHeight
    }, [messages])

    useEffect(() => {
        if (isNewMessage) {
            setIsNewMessage(false)
        }
        if (messagesContainerRef.current)
            messagesContainerRef.current.scrollTop = lastScrollHeight
    }, [isNewMessage, setIsNewMessage, lastScrollHeight])

    return (
        <div
            className="flex-grow overflow-auto rounded-xl border-2 border-zinc-900 bg-white/80 p-2.5"
            ref={messagesContainerRef}
            onScroll={handleScroll}
        >
            {/* Chat messages */}
            {messages.map((message, index) => {
                const isMine = message.username === currentUser.username
                return (
                    <div
                        key={index}
                        className={
                            "mb-2 w-[82%] break-words rounded-lg border-2 border-zinc-900 px-3 py-2 text-xs shadow-[2px_2px_0px_#18181B]" +
                            (isMine
                                ? " ml-auto bg-[#FFD426] text-zinc-950"
                                : " bg-white text-zinc-900")
                        }
                    >
                        <div className="flex justify-between gap-2 border-b border-zinc-900/15 pb-1">
                            <span className="text-[11px] font-extrabold text-zinc-950">
                                {message.username}
                            </span>
                            <span className="text-[10px] font-mono text-zinc-600">
                                {message.timestamp}
                            </span>
                        </div>
                        <p className="pt-1 font-medium">{message.message}</p>
                    </div>
                )
            })}
        </div>
    )
}

export default ChatList
