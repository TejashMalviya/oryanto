enum USER_CONNECTION_STATUS {
	OFFLINE = "offline",
	ONLINE = "online",
}

enum USER_ROLE {
	INTERVIEWER = "interviewer",
	CANDIDATE = "candidate",
	COLLABORATOR = "collaborator",
}

enum ROOM_MODE {
	COLLABORATION = "collaboration",
	INTERVIEW = "interview",
}

interface User {
	username: string
	roomId: string
	status: USER_CONNECTION_STATUS
	cursorPosition: number
	typing: boolean
	currentFile: string | null
	socketId: string
	selectionStart?: number
	selectionEnd?: number
	role?: USER_ROLE
	roomMode?: ROOM_MODE
}

export { USER_CONNECTION_STATUS, USER_ROLE, ROOM_MODE, User }
