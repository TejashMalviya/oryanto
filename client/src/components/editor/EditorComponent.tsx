import { useFileSystem } from "@/context/FileContext"
import { useAppContext } from "@/context/AppContext"
import { useProctor } from "@/context/ProctorContext"
import { USER_ROLE, ROOM_MODE } from "@/types/user"
import useResponsive from "@/hooks/useResponsive"
import cn from "classnames"
import CodeBuddyNotification from "../code-buddy/CodeBuddyNotification"
import CodeBuddyModal from "../code-buddy/CodeBuddyModal"
import ProctorBanner from "../proctor/ProctorBanner"
import ProctorDashboard from "../proctor/ProctorDashboard"
import Editor from "./Editor"
import FileTab from "./FileTab"
import EditorRunBar from "./EditorRunBar"
import EditorOutputDrawer from "./EditorOutputDrawer"

function EditorComponent() {
    const { openFiles } = useFileSystem()
    const { minHeightReached } = useResponsive()
    const { currentUser } = useAppContext()
    const { isInterviewMode, isInterviewer, aiDisabled } = useProctor()

    const isInterviewSession =
        isInterviewMode ||
        currentUser?.roomMode === ROOM_MODE.INTERVIEW ||
        currentUser?.role === USER_ROLE.INTERVIEWER ||
        currentUser?.role === USER_ROLE.CANDIDATE

    const isInterviewerUser = isInterviewer || currentUser?.role === USER_ROLE.INTERVIEWER

    const showBuddyComponents = !isInterviewerUser && (!isInterviewSession || !aiDisabled)

    if (openFiles.length <= 0) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <h1 className="text-xl text-white">
                    No file is currently open.
                </h1>
            </div>
        )
    }

    return (
        <main
            className={cn("flex w-full flex-col overflow-x-auto md:h-screen", {
                "h-[calc(100vh-50px)]": !minHeightReached,
                "h-full": minHeightReached,
            })}
        >
            <FileTab />
            <ProctorBanner />
            <EditorRunBar />
            <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
                <Editor />
                <EditorOutputDrawer />
            </div>
            {showBuddyComponents && <CodeBuddyNotification />}
            {showBuddyComponents && <CodeBuddyModal />}
            <ProctorDashboard />
        </main>
    )
}

export default EditorComponent
