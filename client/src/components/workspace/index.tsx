import { useAppContext } from "@/context/AppContext"
import { useProctor } from "@/context/ProctorContext"
import useResponsive from "@/hooks/useResponsive"
import { ACTIVITY_STATE } from "@/types/app"
import { USER_ROLE, ROOM_MODE } from "@/types/user"
import DrawingEditor from "../drawing/DrawingEditor"
import EditorComponent from "../editor/EditorComponent"
import CodeBuddyWorkspace from "../code-buddy/CodeBuddyWorkspace"

function WorkSpace() {
    const { viewHeight } = useResponsive()
    const { activityState, currentUser } = useAppContext()
    const { isInterviewMode, isCandidate, aiDisabled } = useProctor()

    const isInterviewSession =
        isInterviewMode ||
        currentUser?.roomMode === ROOM_MODE.INTERVIEW ||
        currentUser?.role === USER_ROLE.INTERVIEWER ||
        currentUser?.role === USER_ROLE.CANDIDATE

    const isUserCandidate = isCandidate || currentUser?.role === USER_ROLE.CANDIDATE
    const isAiBlocked = isUserCandidate && isInterviewSession && aiDisabled

    return (
        <div
            className="absolute left-0 top-0 w-full max-w-full flex-grow overflow-x-hidden md:static"
            style={{ height: viewHeight }}
        >
            {activityState === ACTIVITY_STATE.DRAWING ? (
                <DrawingEditor />
            ) : activityState === ACTIVITY_STATE.CODE_BUDDY && !isAiBlocked ? (
                <CodeBuddyWorkspace />
            ) : (
                <EditorComponent />
            )}
        </div>
    )
}

export default WorkSpace
