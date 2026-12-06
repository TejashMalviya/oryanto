import express, { Response, Request } from "express"
import dotenv from "dotenv"
import http from "http"
import cors from "cors"
import { spawn } from "child_process"
import { promises as fs } from "fs"
import { SocketEvent, SocketId } from "./types/socket"
import { USER_CONNECTION_STATUS, User } from "./types/user"
import { Server } from "socket.io"
import path from "path"
import os from "os"

dotenv.config()

type RunResponse = {
	stdout: string
	stderr: string
	code: number | null
	signal: NodeJS.Signals | null
	output: string
	message: string | null
	status: string | null
}

type Runtime = {
	language: string
	version: string
	aliases: string[]
}

type GeminiCandidate = {
	content?: {
		parts?: Array<{ text?: string }>
	}
}

const localRuntimes: Runtime[] = [
	{
		language: "javascript",
		version: process.versions.node,
		aliases: ["js", "node", "javascript"],
	},
	{
		language: "typescript",
		version: process.versions.node,
		aliases: ["ts", "typescript"],
	},
	{
		language: "python",
		version: "3",
		aliases: ["py", "python", "python3"],
	},
]

const runtimeFileExtensions: Record<string, string> = {
	javascript: "js",
	typescript: "ts",
	python: "py",
}

function buildRunResponse(
	stdout: string,
	stderr: string,
	code: number | null,
	signal: NodeJS.Signals | null,
): RunResponse {
	return {
		stdout,
		stderr,
		code,
		signal,
		output: `${stdout}${stderr}`,
		message: code === 0 ? null : "Execution finished with errors",
		status: code === 0 ? null : "RE",
	}
}

async function runLocalCode(language: string, sourceFile: string, stdin = "") {
	const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "code-sync-"))
	const extension = runtimeFileExtensions[language]
	if (!extension) {
		throw new Error(`Unsupported language: ${language}`)
	}

	const filePath = path.join(tempDir, `main.${extension}`)
	await fs.writeFile(filePath, sourceFile, "utf8")

	const runCommand = (command: string, args: string[] = []) =>
		new Promise<RunResponse>((resolve) => {
			const child = spawn(command, args, {
				cwd: tempDir,
				shell: process.platform === "win32",
			})

			let stdout = ""
			let stderr = ""

			child.stdout.on("data", (chunk) => {
				stdout += chunk.toString()
			})

			child.stderr.on("data", (chunk) => {
				stderr += chunk.toString()
			})

			child.on("error", (error) => {
				resolve(
					buildRunResponse(
						stdout,
						stderr || error.message,
						1,
						null,
					),
				)
			})

			child.on("close", (code, signal) => {
				resolve(buildRunResponse(stdout, stderr, code, signal))
			})

			if (stdin) {
				child.stdin.write(stdin)
			}
			child.stdin.end()
		})

	try {
		if (language === "javascript") {
			return await runCommand("node", [filePath])
		}

		if (language === "typescript") {
			const tsNodeBinary = path.join(
				process.cwd(),
				"node_modules",
				".bin",
				process.platform === "win32" ? "ts-node.cmd" : "ts-node",
			)
			return await runCommand(tsNodeBinary, [filePath])
		}

		if (language === "python") {
			return await runCommand("python", [filePath])
		}

		throw new Error(`Unsupported language: ${language}`)
	} catch (error: any) {
		return buildRunResponse(
			error?.stdout ?? "",
			error?.stderr ?? error?.message ?? "",
			error?.code ?? 1,
			error?.signal ?? null,
		)
	} finally {
		await fs.rm(tempDir, { recursive: true, force: true })
	}
}

const app = express()

app.use(express.json())

app.use(cors())

app.post("/api/copilot/generate", async (req: Request, res: Response) => {
	try {
		const geminiApiKey = process.env.GEMINI_API_KEY
		if (!geminiApiKey) {
			return res.status(500).json({
				message: "GEMINI_API_KEY is not configured on the server",
			})
		}

		const prompt = String(req.body?.prompt ?? "").trim()
		if (!prompt) {
			return res.status(400).json({ message: "prompt is required" })
		}

		const model = process.env.GEMINI_MODEL || "gemini-2.5-flash"
		const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`
		const systemPrompt =
			"You are a code generator copilot for project named Code Sync. Generate code based on the given prompt without any explanation. Return only the code, formatted in Markdown using the appropriate language syntax (e.g., js for JavaScript, py for Python). Do not include any additional text or explanations. If you don't know the answer, respond with 'I don't know'."

		const response = await fetch(endpoint, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				systemInstruction: {
					parts: [{ text: systemPrompt }],
				},
				contents: [
					{
						role: "user",
						parts: [{ text: prompt }],
					},
				],
				generationConfig: {
					temperature: 0.2,
					topP: 0.95,
					maxOutputTokens: 4096,
				},
			}),
		})

		if (!response.ok) {
			const errorText = await response.text()
			return res.status(response.status).json({
				message: errorText || "Gemini request failed",
			})
		}

		const data = (await response.json()) as { candidates?: GeminiCandidate[] }
		const generatedText =
			data.candidates?.[0]?.content?.parts
				?.map((part) => part.text ?? "")
				.join("")
				.trim() ?? ""

		return res.json({ text: generatedText })
	} catch (error: any) {
		return res.status(500).json({
			message: error?.message ?? "Failed to generate code",
		})
	}
})

app.get("/api/v2/runtimes", (_req: Request, res: Response) => {
	res.json(localRuntimes)
})

app.post("/api/v2/execute", async (req: Request, res: Response) => {
	try {
		const { language, files, stdin = "" } = req.body ?? {}
		if (!language || !Array.isArray(files) || files.length === 0) {
			return res.status(400).json({ message: "language and files are required" })
		}

		const sourceFile = String(files[0]?.content ?? "")
		const runtime = localRuntimes.find(
			(item) => item.language === language || item.aliases.includes(language),
		)
		if (!runtime) {
			return res.status(400).json({ message: `Unsupported language: ${language}` })
		}

		const run = await runLocalCode(runtime.language, sourceFile, String(stdin))
		return res.json({
			language: runtime.language,
			version: runtime.version,
			run,
		})
	} catch (error: any) {
		return res.status(500).json({
			message: error?.message ?? "Failed to execute code",
		})
	}
})

app.use(express.static(path.join(__dirname, "public"))) // Serve static files

const server = http.createServer(app)
const io = new Server(server, {
	cors: {
		origin: "*",
	},
	maxHttpBufferSize: 1e8,
	pingTimeout: 60000,
})

let userSocketMap: User[] = []

// Function to get all users in a room
function getUsersInRoom(roomId: string): User[] {
	return userSocketMap.filter((user) => user.roomId == roomId)
}

// Function to get room id by socket id
function getRoomId(socketId: SocketId): string | null {
	const roomId = userSocketMap.find(
		(user) => user.socketId === socketId
	)?.roomId

	if (!roomId) {
		console.error("Room ID is undefined for socket ID:", socketId)
		return null
	}
	return roomId
}

function getUserBySocketId(socketId: SocketId): User | null {
	const user = userSocketMap.find((user) => user.socketId === socketId)
	if (!user) {
		console.error("User not found for socket ID:", socketId)
		return null
	}
	return user
}

io.on("connection", (socket) => {
	// Handle user actions
	socket.on(SocketEvent.JOIN_REQUEST, ({ roomId, username }) => {
		// Check is username exist in the room
		const isUsernameExist = getUsersInRoom(roomId).filter(
			(u) => u.username === username
		)
		if (isUsernameExist.length > 0) {
			io.to(socket.id).emit(SocketEvent.USERNAME_EXISTS)
			return
		}

		const user = {
			username,
			roomId,
			status: USER_CONNECTION_STATUS.ONLINE,
			cursorPosition: 0,
			typing: false,
			socketId: socket.id,
			currentFile: null,
		}
		userSocketMap.push(user)
		socket.join(roomId)
		socket.broadcast.to(roomId).emit(SocketEvent.USER_JOINED, { user })
		const users = getUsersInRoom(roomId)
		io.to(socket.id).emit(SocketEvent.JOIN_ACCEPTED, { user, users })
	})

	socket.on("disconnecting", () => {
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.USER_DISCONNECTED, { user })
		userSocketMap = userSocketMap.filter((u) => u.socketId !== socket.id)
		socket.leave(roomId)
	})

	// Handle file actions
	socket.on(
		SocketEvent.SYNC_FILE_STRUCTURE,
		({ fileStructure, openFiles, activeFile, socketId }) => {
			io.to(socketId).emit(SocketEvent.SYNC_FILE_STRUCTURE, {
				fileStructure,
				openFiles,
				activeFile,
			})
		}
	)

	socket.on(
		SocketEvent.DIRECTORY_CREATED,
		({ parentDirId, newDirectory }) => {
			const roomId = getRoomId(socket.id)
			if (!roomId) return
			socket.broadcast.to(roomId).emit(SocketEvent.DIRECTORY_CREATED, {
				parentDirId,
				newDirectory,
			})
		}
	)

	socket.on(SocketEvent.DIRECTORY_UPDATED, ({ dirId, children }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.DIRECTORY_UPDATED, {
			dirId,
			children,
		})
	})

	socket.on(SocketEvent.DIRECTORY_RENAMED, ({ dirId, newName }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.DIRECTORY_RENAMED, {
			dirId,
			newName,
		})
	})

	socket.on(SocketEvent.DIRECTORY_DELETED, ({ dirId }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.DIRECTORY_DELETED, { dirId })
	})

	socket.on(SocketEvent.FILE_CREATED, ({ parentDirId, newFile }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.FILE_CREATED, { parentDirId, newFile })
	})

	socket.on(SocketEvent.FILE_UPDATED, ({ fileId, newContent }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.FILE_UPDATED, {
			fileId,
			newContent,
		})
	})

	socket.on(SocketEvent.FILE_RENAMED, ({ fileId, newName }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.FILE_RENAMED, {
			fileId,
			newName,
		})
	})

	socket.on(SocketEvent.FILE_DELETED, ({ fileId }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.FILE_DELETED, { fileId })
	})

	// Handle user status
	socket.on(SocketEvent.USER_OFFLINE, ({ socketId }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socketId) {
				return { ...user, status: USER_CONNECTION_STATUS.OFFLINE }
			}
			return user
		})
		const roomId = getRoomId(socketId)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.USER_OFFLINE, { socketId })
	})

	socket.on(SocketEvent.USER_ONLINE, ({ socketId }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socketId) {
				return { ...user, status: USER_CONNECTION_STATUS.ONLINE }
			}
			return user
		})
		const roomId = getRoomId(socketId)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.USER_ONLINE, { socketId })
	})

	// Handle chat actions
	socket.on(SocketEvent.SEND_MESSAGE, ({ message }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.RECEIVE_MESSAGE, { message })
	})

	// Handle cursor position and selection
	socket.on(SocketEvent.TYPING_START, ({ cursorPosition, selectionStart, selectionEnd }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socket.id) {
				return {
					...user,
					typing: true,
					cursorPosition,
					selectionStart,
					selectionEnd
				}
			}
			return user
		})
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		socket.broadcast.to(roomId).emit(SocketEvent.TYPING_START, { user })
	})

	socket.on(SocketEvent.TYPING_PAUSE, () => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socket.id) {
				return { ...user, typing: false }
			}
			return user
		})
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		socket.broadcast.to(roomId).emit(SocketEvent.TYPING_PAUSE, { user })
	})

	// Handle cursor movement without typing
	socket.on(SocketEvent.CURSOR_MOVE, ({ cursorPosition, selectionStart, selectionEnd }) => {
		userSocketMap = userSocketMap.map((user) => {
			if (user.socketId === socket.id) {
				return {
					...user,
					cursorPosition,
					selectionStart,
					selectionEnd
				}
			}
			return user
		})
		const user = getUserBySocketId(socket.id)
		if (!user) return
		const roomId = user.roomId
		socket.broadcast.to(roomId).emit(SocketEvent.CURSOR_MOVE, { user })
	})

	socket.on(SocketEvent.REQUEST_DRAWING, () => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast
			.to(roomId)
			.emit(SocketEvent.REQUEST_DRAWING, { socketId: socket.id })
	})

	socket.on(SocketEvent.SYNC_DRAWING, ({ drawingData, socketId }) => {
		socket.broadcast
			.to(socketId)
			.emit(SocketEvent.SYNC_DRAWING, { drawingData })
	})

	socket.on(SocketEvent.DRAWING_UPDATE, ({ drawingData }) => {
		const roomId = getRoomId(socket.id)
		if (!roomId) return
		socket.broadcast.to(roomId).emit(SocketEvent.DRAWING_UPDATE, {
			drawingData,
		})
	})
})

const PORT = process.env.PORT || 3000

app.get("/", (req: Request, res: Response) => {
	// Send the index.html file
	res.sendFile(path.join(__dirname, "..", "public", "index.html"))
})

server.listen(PORT, () => {
	console.log(`Listening on port ${PORT}`)
})
