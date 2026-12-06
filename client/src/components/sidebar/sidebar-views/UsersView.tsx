import Users from "@/components/common/Users"
import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import useResponsive from "@/hooks/useResponsive"
import { USER_STATUS } from "@/types/user"
import toast from "react-hot-toast"
import { GoSignOut } from "react-icons/go"
import { IoShareOutline } from "react-icons/io5"
import { LuCopy } from "react-icons/lu"
import { useNavigate } from "react-router-dom"

function UsersView() {
    const navigate = useNavigate()
    const { viewHeight } = useResponsive()
    const { setStatus } = useAppContext()
    const { socket } = useSocket()

    const copyURL = async () => {
        const url = window.location.href
        try {
            await navigator.clipboard.writeText(url)
            toast.success("URL copied to clipboard")
        } catch (error) {
            toast.error("Unable to copy URL to clipboard")
            console.log(error)
        }
    }

    const shareURL = async () => {
        const url = window.location.href
        try {
            await navigator.share({ url })
        } catch (error) {
            toast.error("Unable to share URL")
            console.log(error)
        }
    }

    const leaveRoom = () => {
        socket.disconnect()
        setStatus(USER_STATUS.DISCONNECTED)
        navigate("/", {
            replace: true,
        })
    }

    return (
        <div className="flex flex-col p-4" style={{ height: viewHeight }}>
            <h1 className="view-title">Users</h1>
            {/* List of connected users */}
            <Users />
            <div className="flex flex-col items-center gap-4 pt-4">
                <div className="flex w-full gap-3">
                    {/* Share URL button */}
                    <button
                        className="flex flex-grow items-center justify-center rounded-lg border-2 border-zinc-900 bg-white hover:bg-[#FFD426] p-2.5 text-zinc-950 shadow-[2px_2px_0px_#18181B] transition-colors"
                        onClick={shareURL}
                        title="Share Link"
                    >
                        <IoShareOutline size={22} />
                    </button>
                    {/* Copy URL button */}
                    <button
                        className="flex flex-grow items-center justify-center rounded-lg border-2 border-zinc-900 bg-white hover:bg-[#FFD426] p-2.5 text-zinc-950 shadow-[2px_2px_0px_#18181B] transition-colors"
                        onClick={copyURL}
                        title="Copy Link"
                    >
                        <LuCopy size={20} />
                    </button>
                    {/* Leave room button */}
                    <button
                        className="flex flex-grow items-center justify-center rounded-lg border-2 border-zinc-900 bg-[#881337] hover:bg-[#700e2c] p-2.5 text-white shadow-[2px_2px_0px_#18181B] transition-colors"
                        onClick={leaveRoom}
                        title="Leave room"
                    >
                        <GoSignOut size={20} />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default UsersView
