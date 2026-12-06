import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { SocketEvent } from "@/types/socket"
import { USER_STATUS, USER_ROLE, ROOM_MODE } from "@/types/user"
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react"
import { toast } from "react-hot-toast"
import { useLocation, useNavigate } from "react-router-dom"
import { v4 as uuidv4 } from "uuid"
import { LuUsers, LuShieldCheck, LuBriefcase, LuGraduationCap, LuArrowRight, LuRefreshCw } from "react-icons/lu"

interface FormComponentProps {
    externalMode?: ROOM_MODE | null
    focusSignal?: number
}

const FormComponent = ({ externalMode, focusSignal }: FormComponentProps) => {
    const location = useLocation()
    const { currentUser, setCurrentUser, status, setStatus } = useAppContext()
    const { socket } = useSocket()

    const [roomMode, setRoomMode] = useState<ROOM_MODE>(
        (location.state?.roomMode as ROOM_MODE) || ROOM_MODE.COLLABORATION
    )
    const [role, setRole] = useState<USER_ROLE>(
        (location.state?.role as USER_ROLE) || USER_ROLE.INTERVIEWER
    )

    const roomInputRef = useRef<HTMLInputElement | null>(null)
    const usernameRef = useRef<HTMLInputElement | null>(null)
    const navigate = useNavigate()

    useEffect(() => {
        if (externalMode) {
            setRoomMode(externalMode)
        }
    }, [externalMode])

    useEffect(() => {
        if (focusSignal && focusSignal > 0) {
            if (!currentUser.roomId) {
                roomInputRef.current?.focus()
            } else {
                usernameRef.current?.focus()
            }
        }
    }, [focusSignal, currentUser.roomId])

    const createNewRoomId = () => {
        setCurrentUser({ ...currentUser, roomId: uuidv4() })
        toast.success("Generated Room ID")
        usernameRef.current?.focus()
    }

    const handleInputChanges = (e: ChangeEvent<HTMLInputElement>) => {
        const name = e.target.name
        const value = e.target.value
        setCurrentUser({ ...currentUser, [name]: value })
    }

    const validateForm = () => {
        if (currentUser.username.trim().length === 0) {
            toast.error("Enter your username")
            return false
        } else if (currentUser.roomId.trim().length === 0) {
            toast.error("Enter a room ID")
            return false
        } else if (currentUser.username.trim().length < 3) {
            toast.error("Username must be at least 3 characters long")
            return false
        }
        return true
    }

    const joinRoom = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (status === USER_STATUS.ATTEMPTING_JOIN) return
        if (!validateForm()) return
        toast.loading("Connecting to room...")
        setStatus(USER_STATUS.ATTEMPTING_JOIN)

        const selectedRole = roomMode === ROOM_MODE.INTERVIEW ? role : USER_ROLE.COLLABORATOR
        const updatedUser = {
            ...currentUser,
            role: selectedRole,
            roomMode,
        }
        setCurrentUser(updatedUser)
        socket.emit(SocketEvent.JOIN_REQUEST, updatedUser)
    }

    useEffect(() => {
        if (currentUser.roomId.length > 0) return
        if (location.state?.roomId) {
            setCurrentUser({ ...currentUser, roomId: location.state.roomId })
            if (currentUser.username.length === 0) {
                toast.success("Enter your username")
            }
        }
    }, [currentUser, location.state?.roomId, setCurrentUser])

    useEffect(() => {
        if (status === USER_STATUS.DISCONNECTED && !socket.connected) {
            socket.connect()
            return
        }

        const isRedirect = sessionStorage.getItem("redirect") || false

        if (status === USER_STATUS.JOINED && !isRedirect) {
            const username = currentUser.username
            const selectedRole = roomMode === ROOM_MODE.INTERVIEW ? role : USER_ROLE.COLLABORATOR
            sessionStorage.setItem("redirect", "true")
            navigate(`/editor/${currentUser.roomId}`, {
                state: {
                    username,
                    role: selectedRole,
                    roomMode,
                },
            })
        } else if (status === USER_STATUS.JOINED && isRedirect) {
            sessionStorage.removeItem("redirect")
            setStatus(USER_STATUS.DISCONNECTED)
            socket.disconnect()
            socket.connect()
        }
    }, [currentUser, location.state?.redirect, navigate, setStatus, socket, status, role, roomMode])

    return (
        <div
            id="session"
            className="w-full rounded-xl bg-[var(--lp-card,#ffffff)] border-2 border-[var(--lp-border,#18181B)] shadow-[6px_6px_0px_var(--lp-shadow,#18181B)] p-5 sm:p-6 flex flex-col gap-4 text-[var(--lp-text,#18181B)] transition-colors duration-300"
        >
            <div className="flex items-center justify-between border-b-2 border-[var(--lp-border,#18181B)] pb-3">
                <div>
                    <h2 className="text-base font-extrabold uppercase tracking-tight text-[var(--lp-text,#09090B)]">
                        Open Workspace
                    </h2>
                    <p className="text-xs text-[var(--lp-muted,#52525B)] mt-0.5">
                        Create a room or enter an existing ID to sync.
                    </p>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-[var(--lp-accent,#FFD426)] text-[var(--lp-accent-fg,#18181B)] border-2 border-[var(--lp-border,#18181B)] rounded">
                    Live
                </span>
            </div>

            <form onSubmit={joinRoom} className="flex w-full flex-col gap-3.5">
                {/* Room Mode Selector */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--lp-text-soft,#3F3F46)]">
                        Session Mode
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => setRoomMode(ROOM_MODE.COLLABORATION)}
                            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border-2 border-[var(--lp-border,#18181B)] text-xs font-bold transition-all ${
                                roomMode === ROOM_MODE.COLLABORATION
                                    ? "bg-[var(--lp-accent,#FFD426)] text-[var(--lp-accent-fg,#09090B)] shadow-[2px_2px_0px_var(--lp-shadow,#18181B)]"
                                    : "bg-[var(--lp-input,#FFFDF4)] text-[var(--lp-muted,#52525B)] hover:opacity-90"
                            }`}
                        >
                            <LuUsers size={14} />
                            <span>Collaborate</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setRoomMode(ROOM_MODE.INTERVIEW)}
                            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border-2 border-[var(--lp-border,#18181B)] text-xs font-bold transition-all ${
                                roomMode === ROOM_MODE.INTERVIEW
                                    ? "bg-[var(--lp-accent,#FFD426)] text-[var(--lp-accent-fg,#09090B)] shadow-[2px_2px_0px_var(--lp-shadow,#18181B)]"
                                    : "bg-[var(--lp-input,#FFFDF4)] text-[var(--lp-muted,#52525B)] hover:opacity-90"
                            }`}
                        >
                            <LuShieldCheck size={14} />
                            <span>Interview</span>
                        </button>
                    </div>
                </div>

                {/* Role Switcher when Interview is active */}
                {roomMode === ROOM_MODE.INTERVIEW && (
                    <div className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-[var(--lp-subtle,#FEF9E7)] border-2 border-[var(--lp-border,#18181B)]">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--lp-text-soft,#3F3F46)]">
                            Select Role
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setRole(USER_ROLE.INTERVIEWER)}
                                className={`flex flex-col items-start gap-0.5 p-2 rounded-md border-2 text-xs transition-all ${
                                    role === USER_ROLE.INTERVIEWER
                                        ? "bg-[#10B981]/20 border-[var(--lp-border,#18181B)] text-[var(--lp-text,#09090B)] font-bold shadow-[2px_2px_0px_var(--lp-shadow,#18181B)]"
                                        : "bg-[var(--lp-input,#ffffff)] border-[var(--lp-border,#d4d4d8)]/60 text-[var(--lp-muted,#52525B)] hover:border-[var(--lp-border,#18181B)]"
                                }`}
                            >
                                <div className="flex items-center gap-1.5">
                                    <LuBriefcase size={13} />
                                    <span>Interviewer</span>
                                </div>
                                <span className="text-[10px] text-[var(--lp-muted,#52525B)] font-normal">Proctor dashboard</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole(USER_ROLE.CANDIDATE)}
                                className={`flex flex-col items-start gap-0.5 p-2 rounded-md border-2 text-xs transition-all ${
                                    role === USER_ROLE.CANDIDATE
                                        ? "bg-[#D81B60]/20 border-[var(--lp-border,#18181B)] text-[var(--lp-text,#09090B)] font-bold shadow-[2px_2px_0px_var(--lp-shadow,#18181B)]"
                                        : "bg-[var(--lp-input,#ffffff)] border-[var(--lp-border,#d4d4d8)]/60 text-[var(--lp-muted,#52525B)] hover:border-[var(--lp-border,#18181B)]"
                                }`}
                            >
                                <div className="flex items-center gap-1.5">
                                    <LuGraduationCap size={13} />
                                    <span>Candidate</span>
                                </div>
                                <span className="text-[10px] text-[var(--lp-muted,#52525B)] font-normal">Focused editor</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* Room ID with inline Generate */}
                <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--lp-text-soft,#3F3F46)]">
                        Room ID
                    </label>
                    <div className="relative flex items-center">
                        <input
                            ref={roomInputRef}
                            type="text"
                            name="roomId"
                            placeholder="Paste or generate ID"
                            className="w-full rounded-lg border-2 border-[var(--lp-border,#18181B)] bg-[var(--lp-input,#FFFDF4)] pl-3 pr-24 py-2.5 text-sm font-mono text-[var(--lp-text,#09090B)] placeholder:text-[var(--lp-muted,#a1a1aa)] focus:outline-none focus:bg-[var(--lp-card,#ffffff)] transition-colors"
                            onChange={handleInputChanges}
                            value={currentUser.roomId}
                        />
                        <button
                            type="button"
                            onClick={createNewRoomId}
                            className="absolute right-1.5 flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--lp-accent,#FFD426)] hover:opacity-90 border-2 border-[var(--lp-border,#18181B)] text-[11px] font-mono font-bold text-[var(--lp-accent-fg,#09090B)] transition-transform active:translate-y-0.5"
                            title="Generate unique room ID"
                        >
                            <LuRefreshCw size={11} />
                            <span>New ID</span>
                        </button>
                    </div>
                </div>

                {/* Username */}
                <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--lp-text-soft,#3F3F46)]">
                        Username
                    </label>
                    <input
                        type="text"
                        name="username"
                        placeholder="e.g. tejas_dev"
                        className="w-full rounded-lg border-2 border-[var(--lp-border,#18181B)] bg-[var(--lp-input,#FFFDF4)] px-3 py-2.5 text-sm font-medium text-[var(--lp-text,#09090B)] placeholder:text-[var(--lp-muted,#a1a1aa)] focus:outline-none focus:bg-[var(--lp-card,#ffffff)] transition-colors"
                        onChange={handleInputChanges}
                        value={currentUser.username}
                        ref={usernameRef}
                    />
                </div>

                <button
                    type="submit"
                    className="mt-1 w-full flex items-center justify-center gap-2 rounded-lg bg-[var(--lp-cta,#881337)] hover:opacity-95 border-2 border-[var(--lp-border,#18181B)] shadow-[4px_4px_0px_var(--lp-shadow,#18181B)] hover:shadow-[5px_5px_0px_var(--lp-shadow,#18181B)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none px-6 py-2.5 text-sm font-bold text-[var(--lp-cta-fg,#ffffff)] transition-all"
                >
                    <span>
                        {roomMode === ROOM_MODE.INTERVIEW
                            ? role === USER_ROLE.INTERVIEWER
                                ? "Enter as Interviewer"
                                : "Enter as Candidate"
                            : "Enter Workspace"}
                    </span>
                    <LuArrowRight size={15} />
                </button>
            </form>
        </div>
    )
}

export default FormComponent
