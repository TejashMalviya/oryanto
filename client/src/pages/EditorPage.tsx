import SplitterComponent from "@/components/SplitterComponent"
import ConnectionStatusPage from "@/components/connection/ConnectionStatusPage"
import Sidebar from "@/components/sidebar/Sidebar"
import WorkSpace from "@/components/workspace"
import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import useFullScreen from "@/hooks/useFullScreen"
import useUserActivity from "@/hooks/useUserActivity"
import { SocketEvent } from "@/types/socket"
import { USER_STATUS, USER_ROLE, ROOM_MODE, User } from "@/types/user"
import { useEffect } from "react"
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom"

function EditorPage() {
    // Listen user online/offline status
    useUserActivity()
    // Enable fullscreen mode
    useFullScreen()
    const navigate = useNavigate()
    const { roomId } = useParams()
    const { status, setCurrentUser, currentUser } = useAppContext()
    const { socket } = useSocket()
    const location = useLocation()
    const [searchParams] = useSearchParams()

    useEffect(() => {
        if (currentUser.username.length > 0) return
        const username = location.state?.username || searchParams.get("username")
        if (username === null || username === "") {
            navigate("/", {
                state: { roomId },
            })
        } else if (roomId) {
            const role = location.state?.role || (searchParams.get("role") as USER_ROLE) || USER_ROLE.COLLABORATOR
            const roomMode = location.state?.roomMode || (searchParams.get("mode") as ROOM_MODE) || ROOM_MODE.COLLABORATION
            const user: User = { username, roomId, role, roomMode }
            setCurrentUser(user)
            socket.emit(SocketEvent.JOIN_REQUEST, user)
        }
    }, [
        currentUser.username,
        location.state?.username,
        searchParams,
        navigate,
        roomId,
        setCurrentUser,
        socket,
    ])

    if (status === USER_STATUS.CONNECTION_FAILED) {
        return <ConnectionStatusPage />
    }

    return (
        <SplitterComponent>
            <Sidebar />
            <WorkSpace/>
        </SplitterComponent>
    )
}

export default EditorPage
