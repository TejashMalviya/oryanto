import SidebarButton from "@/components/sidebar/sidebar-views/SidebarButton"
import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { useViews } from "@/context/ViewContext"
import { useProctor } from "@/context/ProctorContext"
import useResponsive from "@/hooks/useResponsive"
import useWindowDimensions from "@/hooks/useWindowDimensions"
import { ACTIVITY_STATE } from "@/types/app"
import { SocketEvent } from "@/types/socket"
import { VIEWS } from "@/types/view"
import { USER_ROLE, ROOM_MODE } from "@/types/user"
import { IoCodeSlash } from "react-icons/io5"
import { MdOutlineDraw } from "react-icons/md"
import { LuBookOpen, LuSwords } from "react-icons/lu"
import { useNavigate } from "react-router-dom"
import cn from "classnames"

function Sidebar() {
    const navigate = useNavigate()
    const {
        activeView,
        isSidebarOpen,
        viewComponents,
        viewIcons,
        setIsSidebarOpen,
    } = useViews()
    const { minHeightReached } = useResponsive()
    const { activityState, setActivityState, currentUser } = useAppContext()
    const { socket } = useSocket()
    const { isMobile } = useWindowDimensions()
    const { isInterviewer, isCandidate, isInterviewMode, aiDisabled } = useProctor()

    const isInterviewSession =
        isInterviewMode ||
        currentUser?.roomMode === ROOM_MODE.INTERVIEW ||
        currentUser?.role === USER_ROLE.INTERVIEWER ||
        currentUser?.role === USER_ROLE.CANDIDATE

    const isUserCandidate = isCandidate || currentUser?.role === USER_ROLE.CANDIDATE
    const isAiBlocked = isUserCandidate && isInterviewSession && aiDisabled

    return (
        <aside className="flex w-full md:h-full md:max-h-full md:min-h-full md:w-auto">
            <div
                className={cn(
                    "fixed bottom-0 left-0 z-50 flex h-[52px] w-full gap-3 self-end overflow-hidden border-t-2 border-zinc-900 bg-[#FFD426] p-2 md:static md:h-full md:w-[54px] md:min-w-[54px] md:flex-col md:border-r-2 md:border-t-0 md:p-2 md:pt-4",
                    {
                        hidden: minHeightReached,
                    },
                )}
            >
                <SidebarButton
                    viewName={VIEWS.FILES}
                    icon={viewIcons[VIEWS.FILES]}
                />
                <SidebarButton
                    viewName={VIEWS.CHATS}
                    icon={viewIcons[VIEWS.CHATS]}
                />
                {!isAiBlocked && (
                    <SidebarButton
                        viewName={VIEWS.COPILOT}
                        icon={viewIcons[VIEWS.COPILOT]}
                    />
                )}
                {isInterviewer && (
                    <SidebarButton
                        viewName={VIEWS.PROCTOR}
                        icon={viewIcons[VIEWS.PROCTOR]}
                    />
                )}
                <SidebarButton
                    viewName={VIEWS.CLIENTS}
                    icon={viewIcons[VIEWS.CLIENTS]}
                />
                <SidebarButton
                    viewName={VIEWS.SETTINGS}
                    icon={viewIcons[VIEWS.SETTINGS]}
                />

                {/* Workspace Environment Switcher */}
                <div className="flex md:flex-col gap-2 md:pt-3 md:border-t-2 border-zinc-900/20 items-center justify-center">
                    {/* Coding Workspace */}
                    <button
                        className={cn(
                            "flex items-center justify-center rounded-lg p-1.5 border-2 transition-all duration-150",
                            activityState === ACTIVITY_STATE.CODING
                                ? "bg-white border-zinc-900 text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                : "border-transparent text-zinc-900 hover:bg-white/60 hover:border-zinc-900"
                        )}
                        onClick={() => {
                            setActivityState(ACTIVITY_STATE.CODING)
                            if (isMobile) setIsSidebarOpen(false)
                        }}
                        title="Coding Workspace"
                    >
                        <IoCodeSlash size={22} />
                    </button>

                    {/* Problem Workbench */}
                    {!isAiBlocked && (
                        <button
                            className={cn(
                                "flex items-center justify-center rounded-lg p-1.5 border-2 transition-all duration-150",
                                activityState === ACTIVITY_STATE.CODE_BUDDY
                                    ? "bg-white border-zinc-900 text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                    : "border-transparent text-zinc-900 hover:bg-white/60 hover:border-zinc-900"
                            )}
                            onClick={() => {
                                setActivityState(ACTIVITY_STATE.CODE_BUDDY)
                                setIsSidebarOpen(false)
                            }}
                            title="Problem Workbench"
                        >
                            <LuBookOpen size={21} />
                        </button>
                    )}

                    {/* Coding Arena */}
                    <button
                        className="flex items-center justify-center rounded-lg p-1.5 border-2 border-zinc-900 bg-[#D81B60] text-white shadow-[2px_2px_0px_#18181B] hover:bg-[#be185d] transition-all duration-150"
                        onClick={() => {
                            navigate("/arena")
                            if (isMobile) setIsSidebarOpen(false)
                        }}
                        title="Coding Arena (Competitive Multiplayer)"
                    >
                        <LuSwords size={20} />
                    </button>

                    {/* Drawing Workspace */}
                    <button
                        className={cn(
                            "flex items-center justify-center rounded-lg p-1.5 border-2 transition-all duration-150",
                            activityState === ACTIVITY_STATE.DRAWING
                                ? "bg-white border-zinc-900 text-zinc-950 shadow-[2px_2px_0px_#18181B]"
                                : "border-transparent text-zinc-900 hover:bg-white/60 hover:border-zinc-900"
                        )}
                        onClick={() => {
                            setActivityState(ACTIVITY_STATE.DRAWING)
                            socket.emit(SocketEvent.REQUEST_DRAWING)
                            if (isMobile) setIsSidebarOpen(false)
                        }}
                        title="Drawing Board"
                    >
                        <MdOutlineDraw size={22} />
                    </button>
                </div>
            </div>
            <div
                className="absolute left-0 top-0 z-20 w-full flex-col bg-graph-paper text-zinc-900 md:static md:min-w-[300px]"
                style={isSidebarOpen ? {} : { display: "none" }}
            >
                {/* Render the active view component */}
                {viewComponents[activeView]}
            </div>
        </aside>
    )
}

export default Sidebar
