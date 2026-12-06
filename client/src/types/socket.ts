import { Socket } from "socket.io-client"

type SocketId = string

enum SocketEvent {
    JOIN_REQUEST = "join-request",
    JOIN_ACCEPTED = "join-accepted",
    USER_JOINED = "user-joined",
    USER_DISCONNECTED = "user-disconnected",
    SYNC_FILE_STRUCTURE = "sync-file-structure",
    DIRECTORY_CREATED = "directory-created",
    DIRECTORY_UPDATED = "directory-updated",
    DIRECTORY_RENAMED = "directory-renamed",
    DIRECTORY_DELETED = "directory-deleted",
    FILE_CREATED = "file-created",
    FILE_UPDATED = "file-updated",
    FILE_RENAMED = "file-renamed",
    FILE_DELETED = "file-deleted",
    USER_OFFLINE = "offline",
    USER_ONLINE = "online",
    SEND_MESSAGE = "send-message",
    RECEIVE_MESSAGE = "receive-message",
    TYPING_START = "typing-start",
    TYPING_PAUSE = "typing-pause",
    CURSOR_MOVE = "cursor-move",
    USERNAME_EXISTS = "username-exists",
    REQUEST_DRAWING = "request-drawing",
    SYNC_DRAWING = "sync-drawing",
    DRAWING_UPDATE = "drawing-update",
    PROCTOR_EVENT = "proctor-event",
    PROCTOR_SCORE_UPDATE = "proctor-score-update",
    ROOM_SETTINGS_UPDATE = "room-settings-update",
    TRIGGER_AI_CHEAT_SCAN = "trigger-ai-cheat-scan",

    // Arena events
    ARENA_CREATE = "arena-create",
    ARENA_JOIN = "arena-join",
    ARENA_LEAVE = "arena-leave",
    ARENA_PLAYER_JOINED = "arena-player-joined",
    ARENA_PLAYER_LEFT = "arena-player-left",
    ARENA_COUNTDOWN = "arena-countdown",
    ARENA_START = "arena-start",
    ARENA_PROBLEM = "arena-problem",
    ARENA_PLAYER_STATUS = "arena-player-status",
    ARENA_RUN_CODE = "arena-run-code",
    ARENA_RUN_RESULT = "arena-run-result",
    ARENA_SUBMIT = "arena-submit",
    ARENA_SUBMISSION_RESULT = "arena-submission-result",
    ARENA_LEADERBOARD_UPDATE = "arena-leaderboard-update",
    ARENA_TIME_SYNC = "arena-time-sync",
    ARENA_END = "arena-end",
    ARENA_PLAYER_RECONNECT = "arena-player-reconnect",
    ARENA_ERROR = "arena-error",
    ARENA_LIST_UPDATE = "arena-list-update",
}

interface SocketContext {
    socket: Socket
}

export { SocketEvent, SocketContext, SocketId }
