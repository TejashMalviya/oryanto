import { Server } from 'socket.io'
import crypto from 'crypto'
import {
	ArenaState,
	ArenaConfig,
	ArenaPlayer,
	ArenaProblem,
	ArenaLeaderboardEntry,
	ArenaSubmission,
	ARENA_STATUS,
	PLAYER_STATUS,
	SUBMISSION_VERDICT,
	ARENA_DIFFICULTY,
	PlayerAntiCheatMetrics,
} from '../types/arena'
import { SocketEvent } from '../types/socket'
import { getRandomProblem, getProblemById } from './problems'

const arenas = new Map<string, ArenaState>()
const timerIntervals = new Map<string, NodeJS.Timeout>()

export interface ArenaListItem {
	id: string
	config: ArenaConfig
	status: ARENA_STATUS
	creatorUsername: string
	playerCount: number
	problemTitle?: string
}

export function createArena(config: ArenaConfig, creatorUsername: string, creatorSocketId: string): ArenaState {
	const id = crypto.randomUUID()
	const arena: ArenaState = {
		id,
		config,
		status: ARENA_STATUS.WAITING,
		creatorUsername,
		creatorSocketId,
		players: new Map(),
		problem: null,
		leaderboard: [],
		createdAt: Date.now(),
		startedAt: null,
		endsAt: null,
		countdownValue: null,
	}
	arenas.set(id, arena)
	return arena
}

export function joinArena(arenaId: string, username: string, socketId: string): { success: boolean; error?: string; arena?: ArenaState } {
	const arena = arenas.get(arenaId)
	if (!arena) {
		return { success: false, error: 'Arena not found' }
	}
	if (arena.status !== ARENA_STATUS.WAITING) {
		return { success: false, error: 'Arena has already started or finished' }
	}
	if (arena.players.size >= arena.config.maxPlayers) {
		return { success: false, error: 'Arena is full' }
	}
	
	for (const player of arena.players.values()) {
		if (player.username === username) {
			return { success: false, error: 'Username already taken in this arena' }
		}
	}

	const player: ArenaPlayer = {
		socketId,
		username,
		status: PLAYER_STATUS.NOT_STARTED,
		connected: true,
		joinedAt: Date.now(),
		code: '',
		language: arena.config.languages[0] || 'javascript',
		firstActivityAt: null,
		firstSubmissionAt: null,
		acceptedAt: null,
		score: 0,
		submissions: [],
		solutionProgress: 0,
		antiCheat: {
			trustScore: 100,
			pasteCount: 0,
			largePasteDetected: false,
			tabSwitchCount: 0,
			timeAwaySeconds: 0,
			typingSpeedWpm: 0,
			hardcodeFlag: false,
			cheatRiskLevel: "CLEAN",
			flags: [],
		},
	}

	arena.players.set(socketId, player)
	return { success: true, arena }
}

export function leaveArena(arenaId: string, socketId: string): ArenaPlayer | null {
	const arena = arenas.get(arenaId)
	if (!arena) return null

	const player = arena.players.get(socketId)
	if (player) {
		arena.players.delete(socketId)
		// If arena is empty, we can clean it up or leave it. Let's leave it for now.
		return player
	}
	return null
}

export async function startCountdown(arenaId: string, io: Server): Promise<void> {
	const arena = arenas.get(arenaId)
	if (!arena) return

	arena.status = ARENA_STATUS.STARTING
	arena.countdownValue = 3

	const tick = () => {
		if (!arena || arena.status !== ARENA_STATUS.STARTING) return
		
		io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_COUNTDOWN, { value: arena.countdownValue })
		
		if (arena.countdownValue === 0) {
			startArena(arenaId, io)
		} else {
			if (arena.countdownValue !== null) {
				arena.countdownValue--
			}
			setTimeout(tick, 1000)
		}
	}
	tick()
}

export function startArena(arenaId: string, io: Server): void {
	const arena = arenas.get(arenaId)
	if (!arena) return

	arena.status = ARENA_STATUS.LIVE
	arena.startedAt = Date.now()
	arena.endsAt = Date.now() + arena.config.durationMinutes * 60000

	if (arena.config.problemSelection === "predefined" && arena.config.problemId) {
		arena.problem = getProblemById(arena.config.problemId) || getRandomProblem(arena.config.difficulty, arena.config.topic)
	} else {
		arena.problem = getRandomProblem(arena.config.difficulty, arena.config.topic)
	}

	// Update all players to CODING
	for (const player of arena.players.values()) {
		player.status = PLAYER_STATUS.CODING
		if (arena.problem && arena.problem.starterCode[player.language]) {
			player.code = arena.problem.starterCode[player.language]
		}
	}

	// Emit start and problem
	io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_START, {
		startedAt: arena.startedAt,
		endsAt: arena.endsAt,
		problem: arena.problem,
		players: Array.from(arena.players.values())
	})

	// Start timer
	let counter = 0
	const intervalId = setInterval(() => {
		counter++
		if (Date.now() >= arena.endsAt!) {
			clearInterval(intervalId)
			timerIntervals.delete(arenaId)
			endArena(arenaId, io)
		} else if (counter % 5 === 0) {
			const remainingSeconds = Math.max(0, Math.floor((arena.endsAt! - Date.now()) / 1000))
			io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_TIME_SYNC, { remainingSeconds })
		}
	}, 1000)
	timerIntervals.set(arenaId, intervalId)
}

export function endArena(arenaId: string, io: Server): void {
	const arena = arenas.get(arenaId)
	if (!arena) return

	if (timerIntervals.has(arenaId)) {
		clearInterval(timerIntervals.get(arenaId)!)
		timerIntervals.delete(arenaId)
	}

	arena.status = ARENA_STATUS.FINISHED
	arena.leaderboard = buildLeaderboard(arenaId)

	io.to(`arena:${arenaId}`).emit(SocketEvent.ARENA_END, {
		leaderboard: arena.leaderboard
	})
}

export function getArenaList(): ArenaListItem[] {
	const list: ArenaListItem[] = []
	for (const arena of arenas.values()) {
		if (arena.status !== ARENA_STATUS.FINISHED || (Date.now() - (arena.endsAt || 0) < 3600000)) {
			list.push({
				id: arena.id,
				config: arena.config,
				status: arena.status,
				creatorUsername: arena.creatorUsername,
				playerCount: arena.players.size,
				problemTitle: arena.problem?.title,
			})
		}
	}
	return list
}

export function getArenaById(arenaId: string): ArenaState | undefined {
	return arenas.get(arenaId)
}

export function getArenaPlayer(arenaId: string, socketId: string): ArenaPlayer | undefined {
	return arenas.get(arenaId)?.players.get(socketId)
}

export function updatePlayerStatus(arenaId: string, socketId: string, status: PLAYER_STATUS): void {
	const player = arenas.get(arenaId)?.players.get(socketId)
	if (player) {
		player.status = status
	}
}

export function evaluateRealtimeSolutionProgress(
	code: string,
	problem: ArenaProblem | null,
	submissions: ArenaSubmission[]
): number {
	if (submissions.some(s => s.verdict === SUBMISSION_VERDICT.ACCEPTED)) return 100
	if (!code || code.trim().length < 15) return 0
	if (!problem) return 10

	const latestSub = submissions.length > 0 ? submissions[submissions.length - 1] : null
	if (latestSub && latestSub.totalTestCases > 0) {
		const testPassRatio = latestSub.testCasesPassed / latestSub.totalTestCases
		return Math.min(96, Math.max(10, Math.round(testPassRatio * 90 + 5)))
	}

	let progress = 10
	const trimmed = code.trim()

	// 1. Function / Method signature & entry logic (15%)
	if (/function|def |class |public |=>/i.test(trimmed)) {
		progress += 15
	}

	// 2. Data structure / variable declarations matching problem domain (20%)
	if (/let |const |var |=|new |Map|Set|dict|list|vector|int |float /i.test(trimmed)) {
		progress += 15
	}

	// 3. Algorithmic control flow - loop / iteration / recursion (25%)
	if (/for\s*\(|for .* in|while\s*\(|forEach|reduce|map\(|\.length|\.size/i.test(trimmed)) {
		progress += 25
	}

	// 4. Branching & comparison / conditions (15%)
	if (/if\s*\(|if |else|switch|===|==|<=|>=|!=/i.test(trimmed)) {
		progress += 15
	}

	// 5. Return statement / yield / output construction (15%)
	if (/return |yield |print\(/i.test(trimmed)) {
		progress += 15
	}

	// Balanced syntax check bonus
	const openB = (trimmed.match(/\{/g) || []).length
	const closeB = (trimmed.match(/\}/g) || []).length
	if (openB > 0 && openB === closeB) {
		progress += 5
	}

	return Math.min(92, Math.max(5, progress))
}

export function evaluateAntiCheatMetrics(
	code: string,
	existingMetrics: PlayerAntiCheatMetrics,
	telemetry?: {
		pasteCount?: number
		largePasteDetected?: boolean
		pastedChars?: number
		tabSwitchCount?: number
		timeAwaySeconds?: number
		wpm?: number
		backspaceRatio?: number
	},
	aiMonitorSignals?: {
		aiProbability?: number
		originVerdict?: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED"
		originReason?: string
	}
): PlayerAntiCheatMetrics {
	let trustScore = 100
	const flags: string[] = []

	const pasteCount = Math.max(telemetry?.pasteCount ?? 0, existingMetrics?.pasteCount ?? 0)
	const largePasteDetected = Boolean(telemetry?.largePasteDetected || existingMetrics?.largePasteDetected)
	const tabSwitchCount = Math.max(telemetry?.tabSwitchCount ?? 0, existingMetrics?.tabSwitchCount ?? 0)
	const timeAwaySeconds = Math.max(telemetry?.timeAwaySeconds ?? 0, existingMetrics?.timeAwaySeconds ?? 0)
	const typingSpeedWpm = Math.max(telemetry?.wpm ?? 0, existingMetrics?.typingSpeedWpm ?? 0)
	const backspaceRatio = telemetry?.backspaceRatio ?? existingMetrics?.backspaceRatio
	const aiGeneratedProbability = aiMonitorSignals?.aiProbability ?? existingMetrics?.aiGeneratedProbability
	const originVerdict = aiMonitorSignals?.originVerdict ?? existingMetrics?.originVerdict
	const originReason = aiMonitorSignals?.originReason ?? existingMetrics?.originReason

	// 1. External Paste Detection
	if (largePasteDetected || pasteCount > 0) {
		const penalty = Math.min(60, pasteCount * 20 + (largePasteDetected ? 25 : 0))
		trustScore -= penalty
		flags.push(`${pasteCount} External Paste Event(s)${largePasteDetected ? ' (Large Block Detected)' : ''} (-${penalty} pts)`)
	}

	// 2. Tab Switch & Focus Loss
	if (tabSwitchCount > 0) {
		const penalty = Math.min(45, tabSwitchCount * 12 + Math.floor(timeAwaySeconds / 5) * 4)
		trustScore -= penalty
		flags.push(`${tabSwitchCount} Tab Switch(es) (${timeAwaySeconds}s away, -${penalty} pts)`)
	}

	// 3. Inhuman Typing Speed (>150 WPM or fast typing with zero corrections)
	if (typingSpeedWpm > 150) {
		trustScore -= 25
		flags.push(`Inhuman Typing Burst (${typingSpeedWpm} WPM, -25 pts)`)
	} else if (typingSpeedWpm > 105 && backspaceRatio !== undefined && backspaceRatio < 0.02 && code.length > 200) {
		trustScore -= 20
		flags.push(`Zero-Correction Fast Transcription (${typingSpeedWpm} WPM, -20 pts)`)
	}

	// 4. Hardcoded return spoofing detection
	let hardcodeFlag = false
	if (code && code.length < 300) {
		if (/return\s*\[\s*\d+\s*,\s*\d+\s*\]|return\s+true\s*;|return\s+false\s*;|console\.log\(\s*["']?(?:0 1|true|false)["']?\s*\)/i.test(code) && !/for|while|forEach/i.test(code)) {
			hardcodeFlag = true
			trustScore -= 35
			flags.push("Hardcoded Test-Case Output Detected (-35 pts)")
		}
	}

	// 5. Gemini AI Stylometry Signal
	if (typeof aiGeneratedProbability === "number" && aiGeneratedProbability >= 60) {
		const penalty = Math.round((aiGeneratedProbability - 45) * 0.6)
		trustScore -= penalty
		flags.push(`AI Stylometry Match (${aiGeneratedProbability}% AI confidence)`)
	}

	trustScore = Math.max(0, Math.min(100, trustScore))

	let cheatRiskLevel: "CLEAN" | "LOW_RISK" | "SUSPICIOUS" | "FLAGGED" = "CLEAN"
	if (trustScore < 40) cheatRiskLevel = "FLAGGED"
	else if (trustScore < 70) cheatRiskLevel = "SUSPICIOUS"
	else if (trustScore < 90) cheatRiskLevel = "LOW_RISK"

	return {
		trustScore,
		pasteCount,
		largePasteDetected,
		tabSwitchCount,
		timeAwaySeconds,
		typingSpeedWpm,
		backspaceRatio,
		hardcodeFlag,
		aiGeneratedProbability,
		originVerdict,
		originReason,
		lastAiCheckAt: aiMonitorSignals ? Date.now() : existingMetrics?.lastAiCheckAt,
		cheatRiskLevel,
		flags,
	}
}

export function updatePlayerCode(
	arenaId: string,
	socketId: string,
	code: string,
	language: string,
	telemetry?: {
		pasteCount?: number
		largePasteDetected?: boolean
		pastedChars?: number
		tabSwitchCount?: number
		timeAwaySeconds?: number
		wpm?: number
		backspaceRatio?: number
	},
	aiMonitorSignals?: {
		solutionProgress?: number
		aiProbability?: number
		originVerdict?: "SELF_WRITTEN" | "MIXED_ASSISTED" | "AI_GENERATED"
		originReason?: string
	}
): void {
	const arena = arenas.get(arenaId)
	const player = arena?.players.get(socketId)
	if (player && arena) {
		if (!player.firstActivityAt && code.length > 0) {
			player.firstActivityAt = Date.now()
		}
		player.code = code
		player.language = language

		const structProgress = evaluateRealtimeSolutionProgress(code, arena.problem, player.submissions)
		player.solutionProgress =
			typeof aiMonitorSignals?.solutionProgress === "number" && !player.submissions.some(s => s.verdict === SUBMISSION_VERDICT.ACCEPTED)
				? Math.round((structProgress + aiMonitorSignals.solutionProgress) / 2)
				: structProgress

		// Real-time anti-cheat analysis combining telemetry + AI stylometry
		player.antiCheat = evaluateAntiCheatMetrics(code, player.antiCheat, telemetry, aiMonitorSignals)
	}
}

export function handlePlayerDisconnect(socketId: string): { arenaId: string; player: ArenaPlayer } | null {
	for (const [arenaId, arena] of arenas.entries()) {
		const player = arena.players.get(socketId)
		if (player) {
			player.connected = false
			return { arenaId, player }
		}
	}
	return null
}

export function handlePlayerReconnect(arenaId: string, username: string, newSocketId: string): ArenaPlayer | null {
	const arena = arenas.get(arenaId)
	if (!arena) return null

	for (const [oldSocketId, player] of arena.players.entries()) {
		if (player.username === username && !player.connected) {
			arena.players.delete(oldSocketId)
			player.socketId = newSocketId
			player.connected = true
			arena.players.set(newSocketId, player)
			return player
		}
	}
	return null
}

export function buildLeaderboard(arenaId: string): ArenaLeaderboardEntry[] {
	const arena = arenas.get(arenaId)
	if (!arena) return []

	const entries = Array.from(arena.players.values()).map(p => {
		const latestSub = p.submissions.length > 0 ? p.submissions[p.submissions.length - 1] : null
		const testCasesPassed = latestSub ? latestSub.testCasesPassed : 0
		const totalTestCases = latestSub ? latestSub.totalTestCases : (arena.problem ? arena.problem.visibleTestCases.length + arena.problem.hiddenTestCases.length : 0)
		const accuracyPercentage = totalTestCases > 0 ? Math.round((testCasesPassed / totalTestCases) * 100) : 0

		return {
			username: p.username,
			score: p.score,
			status: p.status,
			testCasesPassed,
			totalTestCases,
			submissionCount: p.submissions.length,
			completionTime: p.acceptedAt ? Math.floor((p.acceptedAt - (arena.startedAt || p.acceptedAt)) / 1000) : null,
			accuracyPercentage,
			solutionProgress: p.solutionProgress || 0,
			antiCheat: p.antiCheat || {
				trustScore: 100,
				pasteCount: 0,
				largePasteDetected: false,
				tabSwitchCount: 0,
				timeAwaySeconds: 0,
				typingSpeedWpm: 0,
				hardcodeFlag: false,
				cheatRiskLevel: "CLEAN",
				flags: [],
			},
			codeQuality: latestSub?.scoring?.codeQuality,
			efficiency: latestSub?.scoring?.efficiency,
			timeComplexity: latestSub?.scoring?.timeComplexity,
			spaceComplexity: latestSub?.scoring?.spaceComplexity,
			approach: latestSub?.scoring?.approach,
		}
	})

	entries.sort((a, b) => {
		if (b.score !== a.score) return b.score - a.score
		if (b.solutionProgress !== a.solutionProgress) return b.solutionProgress - a.solutionProgress
		if (a.completionTime !== null && b.completionTime !== null) return a.completionTime - b.completionTime
		if (a.completionTime !== null) return -1
		if (b.completionTime !== null) return 1
		return 0
	})

	return entries.map((e, index) => ({ ...e, rank: index + 1 }))
}

export function recordSubmission(arenaId: string, socketId: string, submission: ArenaSubmission): void {
	const player = arenas.get(arenaId)?.players.get(socketId)
	if (player) {
		if (!player.firstSubmissionAt) player.firstSubmissionAt = submission.submittedAt
		if (submission.verdict === SUBMISSION_VERDICT.ACCEPTED && !player.acceptedAt) {
			player.acceptedAt = submission.submittedAt
			player.status = PLAYER_STATUS.SOLVED
		}
		if (submission.scoring && submission.scoring.total > player.score) {
			player.score = submission.scoring.total
		}
		player.submissions.push(submission)
	}
}
