import type { ExerciseSession, Recommendation } from '@/types'

export interface RecommendationSessionProgress {
  completed: number
  skipped: number
  remaining: number
  total: number
  percentage: number
}

export interface RecommendationSessionState {
  startedAt: string
  endedAt: string | null
  pendingFeedbackSessionId: string | null
}

export interface RecommendationExerciseTimerState {
  elapsedSeconds: number
  runningSince: string | null
  endedAt: string | null
}

function sessionStateKey(patientId: string, assessmentId: string): string {
  return `strokeguard:recommendation-session:${patientId}:${assessmentId}`
}

function exerciseTimerStateKey(patientId: string, assessmentId: string, exerciseId: number): string {
  return `strokeguard:recommendation-exercise-timer:${patientId}:${assessmentId}:${exerciseId}`
}

function parseSessionState(value: string): RecommendationSessionState {
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    throw new Error('Saved exercise session state is invalid.')
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Saved exercise session state is invalid.')
  }
  const state = parsed as Record<string, unknown>
  if (
    typeof state.startedAt !== 'string' ||
    !Number.isFinite(Date.parse(state.startedAt)) ||
    (state.endedAt !== null && (
      typeof state.endedAt !== 'string' || !Number.isFinite(Date.parse(state.endedAt))
    )) ||
    (state.pendingFeedbackSessionId !== null && typeof state.pendingFeedbackSessionId !== 'string')
  ) {
    throw new Error('Saved exercise session state is invalid.')
  }

  return {
    startedAt: state.startedAt,
    endedAt: state.endedAt,
    pendingFeedbackSessionId: state.pendingFeedbackSessionId
  }
}

function parseExerciseTimerState(value: string): RecommendationExerciseTimerState {
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    throw new Error('Saved exercise timer state is invalid.')
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Saved exercise timer state is invalid.')
  }
  const state = parsed as Record<string, unknown>
  const runningSince = state.runningSince
  const endedAt = state.endedAt
  const isValidTimestamp = (timestamp: unknown): timestamp is string | null =>
    timestamp === null || (
      typeof timestamp === 'string' && Number.isFinite(Date.parse(timestamp))
    )
  if (
    typeof state.elapsedSeconds !== 'number' ||
    !Number.isInteger(state.elapsedSeconds) ||
    state.elapsedSeconds < 0 ||
    !isValidTimestamp(runningSince) ||
    !isValidTimestamp(endedAt) ||
    (runningSince !== null && endedAt !== null)
  ) {
    throw new Error('Saved exercise timer state is invalid.')
  }

  return {
    elapsedSeconds: state.elapsedSeconds,
    runningSince,
    endedAt
  }
}

export function getRecommendationSessionProgress(
  recommendations: Recommendation[],
  sessions: ExerciseSession[],
  assessmentId: string
): RecommendationSessionProgress {
  const recommendedExerciseIds = new Set(recommendations.map(item => item.exercise.id))
  const outcomes = new Map<number, ExerciseSession['outcomeStatus']>()
  for (const session of sessions) {
    if (
      session.assessmentId === assessmentId &&
      recommendedExerciseIds.has(session.exerciseId) &&
      (session.outcomeStatus === 'completed' || session.outcomeStatus === 'skipped') &&
      !outcomes.has(session.exerciseId)
    ) {
      outcomes.set(session.exerciseId, session.outcomeStatus)
    }
  }

  const completed = [...outcomes.values()].filter(status => status === 'completed').length
  const skipped = [...outcomes.values()].filter(status => status === 'skipped').length
  const total = recommendations.length
  return {
    completed,
    skipped,
    remaining: total - completed - skipped,
    total,
    percentage: total === 0 ? 0 : completed === total ? 100 : Math.floor((completed / total) * 100)
  }
}

export function getOutstandingRecommendations(
  recommendations: Recommendation[],
  sessions: ExerciseSession[],
  assessmentId: string
): Recommendation[] {
  const recordedExerciseIds = new Set(
    sessions
      .filter(session => session.assessmentId === assessmentId)
      .map(session => session.exerciseId)
  )

  return recommendations.filter(recommendation =>
    recommendation.exercise.eligibilityStatus === 'eligible' &&
    !recordedExerciseIds.has(recommendation.exercise.id)
  )
}

export function getRecommendationSessionState(
  patientId: string,
  assessmentId: string,
  storage: Pick<Storage, 'getItem'> = window.localStorage
): RecommendationSessionState | null {
  const value = storage.getItem(sessionStateKey(patientId, assessmentId))
  return value === null ? null : parseSessionState(value)
}

export function startRecommendationSession(
  patientId: string,
  assessmentId: string,
  now = new Date(),
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage
): RecommendationSessionState {
  const existing = getRecommendationSessionState(patientId, assessmentId, storage)
  if (existing) return existing
  const state: RecommendationSessionState = {
    startedAt: now.toISOString(),
    endedAt: null,
    pendingFeedbackSessionId: null
  }
  storage.setItem(sessionStateKey(patientId, assessmentId), JSON.stringify(state))
  return state
}

export function updateRecommendationSessionState(
  patientId: string,
  assessmentId: string,
  update: Partial<RecommendationSessionState>,
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage
): RecommendationSessionState {
  const current = getRecommendationSessionState(patientId, assessmentId, storage)
  if (!current) throw new Error('The exercise session has not been started.')
  const state = { ...current, ...update }
  storage.setItem(sessionStateKey(patientId, assessmentId), JSON.stringify(state))
  return state
}

export function getElapsedSessionSeconds(state: RecommendationSessionState, now = new Date()): number {
  const endTime = state.endedAt ? Date.parse(state.endedAt) : now.getTime()
  return Math.max(0, Math.floor((endTime - Date.parse(state.startedAt)) / 1000))
}

export function formatElapsedSessionTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function getRecommendationExerciseTimerState(
  patientId: string,
  assessmentId: string,
  exerciseId: number,
  storage: Pick<Storage, 'getItem'> = window.localStorage
): RecommendationExerciseTimerState | null {
  const value = storage.getItem(exerciseTimerStateKey(patientId, assessmentId, exerciseId))
  return value === null ? null : parseExerciseTimerState(value)
}

function saveRecommendationExerciseTimerState(
  patientId: string,
  assessmentId: string,
  exerciseId: number,
  state: RecommendationExerciseTimerState,
  storage: Pick<Storage, 'setItem'>
): RecommendationExerciseTimerState {
  storage.setItem(exerciseTimerStateKey(patientId, assessmentId, exerciseId), JSON.stringify(state))
  return state
}

export function getElapsedRecommendationExerciseSeconds(
  state: RecommendationExerciseTimerState,
  now = new Date()
): number {
  const runningSeconds = state.runningSince
    ? Math.floor((now.getTime() - Date.parse(state.runningSince)) / 1000)
    : 0
  return state.elapsedSeconds + Math.max(0, runningSeconds)
}

export function startRecommendationExerciseTimer(
  patientId: string,
  assessmentId: string,
  exerciseId: number,
  now = new Date(),
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage
): RecommendationExerciseTimerState {
  const current = getRecommendationExerciseTimerState(patientId, assessmentId, exerciseId, storage)
  if (current?.runningSince || current?.endedAt) return current
  return saveRecommendationExerciseTimerState(
    patientId,
    assessmentId,
    exerciseId,
    { elapsedSeconds: current?.elapsedSeconds ?? 0, runningSince: now.toISOString(), endedAt: null },
    storage
  )
}

export function pauseRecommendationExerciseTimer(
  patientId: string,
  assessmentId: string,
  exerciseId: number,
  now = new Date(),
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage
): RecommendationExerciseTimerState | null {
  const current = getRecommendationExerciseTimerState(patientId, assessmentId, exerciseId, storage)
  if (!current || !current.runningSince) return current
  return saveRecommendationExerciseTimerState(
    patientId,
    assessmentId,
    exerciseId,
    {
      elapsedSeconds: getElapsedRecommendationExerciseSeconds(current, now),
      runningSince: null,
      endedAt: null
    },
    storage
  )
}

export function endRecommendationExerciseTimer(
  patientId: string,
  assessmentId: string,
  exerciseId: number,
  now = new Date(),
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage
): RecommendationExerciseTimerState | null {
  const current = getRecommendationExerciseTimerState(patientId, assessmentId, exerciseId, storage)
  if (!current || current.endedAt) return current
  return saveRecommendationExerciseTimerState(
    patientId,
    assessmentId,
    exerciseId,
    {
      elapsedSeconds: getElapsedRecommendationExerciseSeconds(current, now),
      runningSince: null,
      endedAt: now.toISOString()
    },
    storage
  )
}
