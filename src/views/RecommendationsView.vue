<template>
  <section v-if="!sessionReady" class="card" role="status">
    Loading recommendations and saved exercise activity…
  </section>
  <section v-else-if="pageError" class="card" role="alert">
    <h1 class="text-xl font-bold">Recommendations unavailable</h1>
    <p class="mt-2 text-sm text-slate-600">{{ pageError }}</p>
    <button class="btn-primary mt-4" @click="loadPageData">Try again</button>
  </section>
  <section v-else-if="!exerciseStore.catalogue.length" class="card">
    <h1 class="text-xl font-bold">No exercises available</h1>
    <p class="mt-2 text-sm text-slate-600">Recommendations cannot be evaluated because the exercise catalogue is empty.</p>
  </section>
  <section v-else-if="assessment" class="mx-auto max-w-3xl space-y-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-sm font-semibold uppercase tracking-wide text-blue-700">Your recommendations</p>
        <h1 class="mt-1 text-3xl font-bold">Exercise session</h1>
        <p class="mt-2 text-sm text-slate-600">Based on your assessment from {{ formatDate(assessment.date) }}.</p>
      </div>
      <RouterLink to="/assessment" class="btn-secondary">New assessment</RouterLink>
    </header>

    <article v-if="evaluation.missingAnswers.length" class="card" role="alert">
      <h2 class="text-lg font-bold">Assessment incomplete</h2>
      <p class="mt-2 text-sm text-slate-600">All four answers are needed before the existing exercise rules can be applied. No exercise is added as a substitute.</p>
    </article>
    <template v-else>
      <div class="card">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-semibold text-slate-800">Session progress</p>
            <p class="mt-1 text-2xl font-bold text-slate-900">{{ progressPercent }}% complete</p>
          </div>
          <div class="text-right">
            <p class="text-sm font-semibold text-slate-800">Total session time</p>
            <p class="mt-1 font-mono text-lg tabular-nums text-slate-700" role="timer" aria-live="off">{{ elapsedTime }}</p>
          </div>
        </div>
        <div
          class="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          :aria-valuenow="progressPercent"
          :aria-valuemin="0"
          :aria-valuemax="100"
          :aria-label="`Session progress: ${progressPercent}% complete`"
        >
          <div class="h-full rounded-full bg-teal-700 transition-all duration-300" :style="{ width: `${progressPercent}%` }"></div>
        </div>
        <div class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          <span>Completed: {{ sessionProgress.completed }}</span>
          <span>Skipped: {{ sessionProgress.skipped }}</span>
          <span>Remaining: {{ sessionProgress.remaining }}</span>
        </div>
        <button
          v-if="sessionState && !sessionState.endedAt && sessionProgress.remaining > 0 && !pendingFeedbackSession"
          class="btn-secondary mt-4"
          :disabled="savingOutcome || savingFeedback"
          @click="endSession"
        >
          End session
        </button>
      </div>

      <p v-if="actionNotice" role="status" class="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">{{ actionNotice }}</p>
      <p v-if="actionError" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{{ actionError }}</p>

      <ExerciseFeedbackForm
        v-if="pendingFeedbackSession"
        :exercise-name="pendingFeedbackSession.exerciseName"
        :saving="savingFeedback"
        @save="saveFeedback"
        @continue="continueWithoutFeedback"
      />
      <p v-if="feedbackSafetyReminder" role="alert" class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        {{ feedbackSafetyMessage }}
      </p>

      <article v-if="sessionFinished" class="card space-y-4 text-center" role="status">
        <h2 class="text-2xl font-bold">Session summary</h2>
        <p class="text-3xl font-bold text-teal-800">{{ progressPercent }}% completed</p>
        <p class="text-sm leading-6 text-slate-600">
          Completed: {{ sessionProgress.completed }} · Skipped: {{ sessionProgress.skipped }} · Remaining: {{ sessionProgress.remaining }}
        </p>
        <p class="text-sm text-slate-600">Total session time: {{ elapsedTime }}</p>
        <p v-if="sessionProgress.skipped" class="text-sm leading-6 text-slate-700">
          Skipped exercises are not counted as completed. Your completion percentage reflects exercise outcomes only; it is not a measure of physical recovery or clinical improvement.
        </p>
        <p v-else class="text-sm leading-6 text-slate-700">
          This percentage reflects self-reported exercise completion only; it is not a measure of physical recovery or clinical improvement.
        </p>
        <p v-if="sessionEndedEarly" class="text-sm text-slate-600">You ended this session before all recommended exercises were recorded.</p>
        <div class="flex flex-wrap justify-center gap-3 pt-2">
          <RouterLink to="/assessment" class="btn-primary">Continue to follow-up assessment</RouterLink>
          <RouterLink to="/history" class="btn-secondary">Review exercise history</RouterLink>
        </div>
      </article>

      <article v-else-if="currentRecommendation && !pendingFeedbackSession" :key="currentRecommendation.exercise.id" class="card space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="badge bg-blue-50 text-blue-800">{{ currentRecommendation.exercise.category }}</span>
          <p class="text-sm font-medium text-slate-500">Exercise {{ processedCount + 1 }} of {{ eligibleRecommendations.length }}</p>
        </div>

        <div>
          <h2 class="text-2xl font-bold">{{ currentRecommendation.exercise.name }}</h2>
          <p class="mt-1 text-sm text-slate-600">{{ currentRecommendation.exercise.targetArea }}</p>
        </div>

        <section class="rounded-xl border border-blue-100 bg-blue-50 p-4" aria-label="Exercise timer controls">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-sm font-semibold text-slate-800">Exercise elapsed time</p>
              <p class="mt-1 font-mono text-2xl tabular-nums text-slate-900" role="timer" aria-live="off">
                {{ exerciseElapsedTime }}
              </p>
            </div>
            <span
              class="rounded-full px-3 py-1 text-sm font-semibold"
              :class="exerciseTimerRunning ? 'bg-teal-100 text-teal-900' : 'bg-white text-slate-700'"
            >
              {{ exerciseTimerStatus }}
            </span>
          </div>
          <div class="mt-4 grid grid-cols-3 gap-2">
            <button class="btn-primary inline-flex items-center justify-center" :disabled="exerciseTimerRunning || exerciseTimerEnded || savingOutcome" @click="startExerciseTimer">
              <UiIcon icon="play" size-class="mr-2 h-4 w-4" />
              Start
            </button>
            <button class="btn-secondary inline-flex items-center justify-center" :disabled="!exerciseTimerRunning || savingOutcome" @click="pauseExerciseTimer">
              <UiIcon icon="pause" size-class="mr-2 h-4 w-4" />
              Pause
            </button>
            <button class="btn-secondary inline-flex items-center justify-center" :disabled="!exerciseTimerState || exerciseTimerEnded || savingOutcome" @click="endExerciseTimer">
              <UiIcon icon="stop" size-class="mr-2 h-4 w-4" />
              End
            </button>
          </div>
        </section>

        <ExerciseMedia
          :exercise-name="currentRecommendation.exercise.name"
          :image-url="currentRecommendation.exercise.demonstrationImageUrl"
          :video-url="currentRecommendation.exercise.demonstrationVideoUrl"
        />

        <div class="grid gap-4 sm:grid-cols-2">
          <section class="rounded-xl bg-slate-50 p-4">
            <h3 class="text-sm font-semibold text-slate-800">Starting position</h3>
            <p class="mt-2 text-sm leading-6 text-slate-700">{{ currentRecommendation.exercise.startingPosition ?? 'Not documented in the catalogue.' }}</p>
          </section>
          <section class="rounded-xl bg-amber-50 p-4">
            <h3 class="text-sm font-semibold text-amber-900">Safety reminder</h3>
            <p class="mt-2 text-sm leading-6 text-amber-900">{{ currentRecommendation.exercise.safety ?? 'Safety precautions are not documented. Follow your healthcare professional’s guidance.' }}</p>
          </section>
        </div>

        <section>
          <h3 class="text-sm font-semibold text-slate-800">Instructions</h3>
          <ol v-if="currentRecommendation.exercise.instructions.length" class="mt-3 space-y-2">
            <li v-for="(instruction, index) in currentRecommendation.exercise.instructions" :key="`${index}-${instruction}`" class="flex gap-3 text-sm leading-6 text-slate-700">
              <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-900">{{ index + 1 }}</span>
              <span>{{ instruction }}</span>
            </li>
          </ol>
          <p v-else class="mt-2 text-sm text-amber-800">No exercise instructions are documented. Do not start without professional guidance.</p>
        </section>

        <p class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">
          A rule match is not medical advice or a safety clearance. Completion is self-reported and does not verify physical performance.
        </p>

        <div class="grid gap-3 sm:grid-cols-2">
          <button class="btn-primary w-full py-3" :disabled="savingOutcome" @click="recordOutcome('completed')">
            {{ savingOutcome ? 'Saving…' : 'Mark as Completed' }}
          </button>
          <button class="btn-secondary w-full py-3" :disabled="savingOutcome" @click="recordOutcome('skipped')">
            {{ savingOutcome ? 'Saving…' : 'Skip Exercise' }}
          </button>
        </div>
      </article>

      <article v-else-if="!pendingFeedbackSession && eligibleRecommendations.length" class="card text-center" role="status">
        <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-800">
          <UiIcon icon="check" size-class="h-6 w-6" />
        </span>
        <h2 class="mt-4 text-xl font-bold">You’ve reached the end</h2>
        <p class="mt-2 text-sm leading-6 text-slate-600">All eligible exercises from this assessment have been presented. Skipped exercises are saved as skipped, not completed.</p>
        <RouterLink to="/history" class="btn-secondary mt-5">Review exercise history</RouterLink>
      </article>

      <article v-else-if="!pendingFeedbackSession" class="card">
        <h2 class="text-lg font-bold">No eligible exercises to present</h2>
        <p class="mt-2 text-sm leading-6 text-slate-600">
          No exercise matched the existing rules and is marked eligible in the catalogue. No substitute exercise has been added.
        </p>
      </article>

      <details class="card">
        <summary class="cursor-pointer font-semibold text-slate-800">Assessment answers and rule details</summary>
        <p class="mt-3 text-sm leading-6 text-slate-600">{{ evaluation.summary }}</p>
        <dl class="mt-4 grid gap-3 sm:grid-cols-2">
          <div v-for="area in evaluation.identifiedAreas" :key="area.activity" class="rounded-xl border border-slate-200 p-4">
            <dt class="text-sm text-slate-500">{{ area.label }}</dt>
            <dd class="mt-1 font-semibold">{{ area.answerLabel }}</dd>
          </div>
        </dl>
        <div class="mt-4 space-y-3">
          <section v-for="area in evaluation.areaResults" :key="area.activity" class="rounded-xl border border-slate-200 p-4">
            <h3 class="font-semibold">{{ area.label }}</h3>
            <p class="mt-1 text-sm text-slate-600">Response: {{ getAnswerLabel(area.activity, area.answer) }}</p>
            <p class="mt-2 text-sm text-slate-700">{{ area.reason }}</p>
            <p class="mt-2 text-sm text-slate-700"><strong>IF–THEN rule:</strong> {{ area.rule }}</p>
            <ul class="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">
              <li v-for="condition in area.compatibilityConditions" :key="condition">{{ condition }}</li>
            </ul>
            <p class="mt-2 text-sm text-slate-700">
              <strong>Rule-matched exercises:</strong>
              {{ area.matchedExercises.length
                ? area.matchedExercises.map(exercise => `${exercise.name} (ID ${exercise.id})`).join('; ')
                : 'None.' }}
            </p>
            <p v-if="area.missingEvidence" class="mt-2 text-sm text-amber-900"><strong>Catalogue gap:</strong> {{ area.missingEvidence }}</p>
            <details v-if="area.excludedExercises.length" class="mt-3">
              <summary class="cursor-pointer text-sm font-semibold text-slate-700">Excluded exercises and reasons ({{ area.excludedExercises.length }})</summary>
              <ul class="mt-2 space-y-2 text-sm text-slate-600">
                <li v-for="exercise in area.excludedExercises" :key="exercise.id">
                  <strong>{{ exercise.name }}:</strong> {{ exercise.reason }}
                </li>
              </ul>
            </details>
          </section>
        </div>
      </details>

      <p class="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        StrokeGuard is a research prototype. It does not diagnose stroke, determine clinical improvement, or replace professional medical advice.
      </p>
    </template>
  </section>
  <section v-else class="card text-center">
    <h1 class="text-2xl font-bold">Assessment not found</h1>
    <p class="mt-2 text-sm text-slate-600">Start an assessment to get recommendations based on your responses.</p>
    <RouterLink to="/history" class="btn-primary mt-5">View history</RouterLink>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { evaluateAssessment } from '@/services/rulesEngine'
import {
  endRecommendationExerciseTimer,
  formatElapsedSessionTime,
  getElapsedRecommendationExerciseSeconds,
  getElapsedSessionSeconds,
  getOutstandingRecommendations,
  getRecommendationExerciseTimerState,
  getRecommendationSessionProgress,
  getRecommendationSessionState,
  pauseRecommendationExerciseTimer,
  startRecommendationExerciseTimer,
  startRecommendationSession,
  updateRecommendationSessionState
} from '@/services/recommendationSession'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useExerciseStore } from '@/stores/exercises'
import { getAnswerLabel } from '@/types'
import type { ExerciseFeedback, ExerciseOutcomeStatus, ExerciseSession } from '@/types'
import type { RecommendationExerciseTimerState } from '@/services/recommendationSession'
import { getErrorMessage } from '@/services/errorMessage'
import ExerciseFeedbackForm from '@/components/ExerciseFeedbackForm.vue'
import ExerciseMedia from '@/components/ExerciseMedia.vue'
import UiIcon from '@/components/UiIcon.vue'

const route = useRoute()
const store = useAppStore()
const auth = useAuthStore()
const exerciseStore = useExerciseStore()
const sessionReady = ref(false)
const pageError = ref('')
const savingOutcome = ref(false)
const savingFeedback = ref(false)
const actionError = ref('')
const actionNotice = ref('')
const pendingFeedbackSession = ref<ExerciseSession | null>(null)
const feedbackSafetyReminder = ref<ExerciseFeedback | null>(null)
const sessionState = ref<ReturnType<typeof getRecommendationSessionState>>(null)
const elapsedSeconds = ref(0)
const exerciseTimerState = ref<RecommendationExerciseTimerState | null>(null)
const exerciseElapsedSeconds = ref(0)
let timerInterval: ReturnType<typeof setInterval> | null = null
const assessment = computed(() => store.assessments.find(item => item.id === route.params.id) ?? (!route.params.id ? store.latestAssessment : null))
const evaluation = computed(() => evaluateAssessment(assessment.value?.input, exerciseStore.catalogue))
const eligibleRecommendations = computed(() => evaluation.value.recommendations.filter(
  recommendation => recommendation.exercise.eligibilityStatus === 'eligible'
))
const outstandingRecommendations = computed(() => getOutstandingRecommendations(
  eligibleRecommendations.value,
  store.sessions,
  assessment.value?.id ?? ''
))
const currentRecommendation = computed(() => outstandingRecommendations.value[0] ?? null)
const sessionProgress = computed(() => getRecommendationSessionProgress(
  eligibleRecommendations.value,
  store.sessions,
  assessment.value?.id ?? ''
))
const processedCount = computed(() => sessionProgress.value.completed + sessionProgress.value.skipped)
const progressPercent = computed(() => sessionProgress.value.percentage)
const elapsedTime = computed(() => sessionState.value
  ? formatElapsedSessionTime(elapsedSeconds.value)
  : '--:--')
const exerciseElapsedTime = computed(() => formatElapsedSessionTime(exerciseElapsedSeconds.value))
const exerciseTimerRunning = computed(() => exerciseTimerState.value?.runningSince != null)
const exerciseTimerEnded = computed(() => exerciseTimerState.value?.endedAt != null)
const exerciseTimerStatus = computed(() => {
  if (exerciseTimerEnded.value) return 'Ended'
  if (exerciseTimerRunning.value) return 'Running'
  return exerciseTimerState.value ? 'Paused' : 'Not started'
})
const sessionFinished = computed(() => !pendingFeedbackSession.value && (
  sessionProgress.value.total > 0 &&
  (sessionProgress.value.remaining === 0 || sessionState.value?.endedAt != null)
))
const sessionEndedEarly = computed(() => sessionState.value?.endedAt != null && sessionProgress.value.remaining > 0)
const feedbackSafetyMessage = computed(() => {
  switch (feedbackSafetyReminder.value) {
    case 'A little difficult':
      return 'If the exercise felt a little difficult, take your time, rest as needed, and stay within a comfortable range.'
    case 'Very difficult':
      return 'Do not force the movement. Stop and rest, and ask your healthcare professional for guidance before trying again.'
    case 'Experienced discomfort':
      return 'You reported discomfort. Stop the exercise and consult your healthcare professional. This self-reported feedback is not a clinical assessment.'
    default:
      return ''
  }
})

function formatDate(value: string) { return new Date(value).toLocaleDateString() }

function updateElapsedTime() {
  if (sessionState.value) elapsedSeconds.value = getElapsedSessionSeconds(sessionState.value)
  if (exerciseTimerState.value) {
    exerciseElapsedSeconds.value = getElapsedRecommendationExerciseSeconds(exerciseTimerState.value)
  }
}

function clearTimerInterval() {
  if (timerInterval !== null) {
    clearInterval(timerInterval)
    timerInterval = null
  }
}

function updateTimerState(update: { endedAt?: string | null; pendingFeedbackSessionId?: string | null }) {
  const currentAssessment = assessment.value
  const patientId = auth.profile?.id
  if (!currentAssessment || !patientId || !sessionState.value) return
  sessionState.value = updateRecommendationSessionState(patientId, currentAssessment.id, update)
  updateElapsedTime()
}

function loadCurrentExerciseTimer() {
  const selected = currentRecommendation.value
  const currentAssessment = assessment.value
  const patientId = auth.profile?.id
  if (!selected || !currentAssessment || !patientId) {
    exerciseTimerState.value = null
    exerciseElapsedSeconds.value = 0
    return
  }
  exerciseTimerState.value = getRecommendationExerciseTimerState(
    patientId,
    currentAssessment.id,
    selected.exercise.id
  )
  exerciseElapsedSeconds.value = exerciseTimerState.value
    ? getElapsedRecommendationExerciseSeconds(exerciseTimerState.value)
    : 0
}

function updateCurrentExerciseTimer(
  action: 'start' | 'pause' | 'end'
) {
  const selected = currentRecommendation.value
  const currentAssessment = assessment.value
  const patientId = auth.profile?.id
  if (!selected || !currentAssessment || !patientId) return

  if (action === 'start') {
    exerciseTimerState.value = startRecommendationExerciseTimer(
      patientId,
      currentAssessment.id,
      selected.exercise.id
    )
  } else if (action === 'pause') {
    exerciseTimerState.value = pauseRecommendationExerciseTimer(
      patientId,
      currentAssessment.id,
      selected.exercise.id
    )
  } else {
    exerciseTimerState.value = endRecommendationExerciseTimer(
      patientId,
      currentAssessment.id,
      selected.exercise.id
    )
  }
  updateElapsedTime()
}

function startExerciseTimer() {
  try {
    updateCurrentExerciseTimer('start')
  } catch (error) {
    actionError.value = getErrorMessage(error, 'The exercise timer could not be started.')
  }
}

function pauseExerciseTimer() {
  try {
    updateCurrentExerciseTimer('pause')
  } catch (error) {
    actionError.value = getErrorMessage(error, 'The exercise timer could not be paused.')
  }
}

function endExerciseTimer() {
  try {
    updateCurrentExerciseTimer('end')
  } catch (error) {
    actionError.value = getErrorMessage(error, 'The exercise timer could not be ended.')
  }
}

function endTimerForExercise(exerciseId: number) {
  const currentAssessment = assessment.value
  const patientId = auth.profile?.id
  if (!currentAssessment || !patientId) return
  endRecommendationExerciseTimer(patientId, currentAssessment.id, exerciseId)
}

function endSessionIfFinished() {
  if (sessionProgress.value.total && sessionProgress.value.remaining === 0 && sessionState.value && !sessionState.value.endedAt) {
    try {
      updateTimerState({ endedAt: new Date().toISOString() })
    } finally {
      clearTimerInterval()
    }
  }
}

async function loadPageData() {
  clearTimerInterval()
  sessionReady.value = false
  pageError.value = ''
  actionError.value = ''
  try {
    await Promise.all([exerciseStore.load(), store.refresh()])
    if (store.loadError) throw new Error(store.loadError)
    const currentAssessment = assessment.value
    const patientId = auth.profile?.id
    if (currentAssessment && patientId) {
      if (currentAssessment.patientId !== patientId) {
        throw new Error('This assessment does not belong to the signed-in patient.')
      }

      let savedState = getRecommendationSessionState(patientId, currentAssessment.id)
      if (sessionProgress.value.total > 0 && sessionProgress.value.remaining > 0) {
        savedState = startRecommendationSession(patientId, currentAssessment.id)
      }
      if (savedState && sessionProgress.value.remaining === 0 && !savedState.endedAt) {
        savedState = updateRecommendationSessionState(patientId, currentAssessment.id, {
          endedAt: new Date().toISOString()
        })
      }
      sessionState.value = savedState
      if (savedState?.pendingFeedbackSessionId) {
        const pending = store.sessions.find(item => item.id === savedState.pendingFeedbackSessionId)
        if (pending?.outcomeStatus === 'completed' && !pending.feedback) {
          pendingFeedbackSession.value = pending
        } else {
          sessionState.value = updateRecommendationSessionState(patientId, currentAssessment.id, {
            pendingFeedbackSessionId: null
          })
        }
      }
      updateElapsedTime()
      loadCurrentExerciseTimer()
      if (sessionState.value && !sessionState.value.endedAt) {
        timerInterval = setInterval(updateElapsedTime, 1000)
      }
    }
  } catch (error) {
    pageError.value = getErrorMessage(error, 'Recommendations could not be loaded.')
  } finally {
    sessionReady.value = true
  }
}

async function recordOutcome(outcomeStatus: ExerciseOutcomeStatus) {
  const selected = currentRecommendation.value
  const currentAssessment = assessment.value
  const patientId = auth.profile?.id
  if (savingOutcome.value || !selected || !currentAssessment) return
  if (!patientId || patientId !== currentAssessment.patientId) {
    actionError.value = 'Your patient profile could not be verified. Sign in again and retry.'
    return
  }
  if (selected.exercise.eligibilityStatus !== 'eligible') {
    actionError.value = 'This exercise is not marked eligible in the catalogue.'
    return
  }

  savingOutcome.value = true
  actionError.value = ''
  actionNotice.value = ''
  pendingFeedbackSession.value = null
  feedbackSafetyReminder.value = null
  try {
    const savedSession = await store.saveRecommendationOutcome({
      patientId,
      assessmentId: currentAssessment.id,
      exerciseId: selected.exercise.id,
      outcomeStatus
    })
    try {
      endTimerForExercise(selected.exercise.id)
    } catch (error) {
      actionError.value = getErrorMessage(error, 'The exercise was saved, but its timer could not be ended.')
    }
    loadCurrentExerciseTimer()
    if (outcomeStatus === 'completed') {
      pendingFeedbackSession.value = savedSession
      try {
        updateTimerState({ pendingFeedbackSessionId: savedSession.id })
      } catch (error) {
        actionError.value = getErrorMessage(error, 'The exercise was saved, but its feedback prompt could not be preserved.')
      }
    } else {
      actionNotice.value = 'Skipped and saved. This exercise was not marked completed.'
    }
    try {
      endSessionIfFinished()
    } catch (error) {
      actionError.value = getErrorMessage(error, 'The exercise was saved, but the session timer could not be stopped.')
    }
  } catch (error) {
    actionError.value = getErrorMessage(error, 'Your exercise response could not be saved.')
  } finally {
    savingOutcome.value = false
  }
}

async function saveFeedback(feedback: ExerciseFeedback, notes: string) {
  const session = pendingFeedbackSession.value
  if (savingFeedback.value || !session) return

  savingFeedback.value = true
  actionError.value = ''
  actionNotice.value = ''
  try {
    await store.saveExerciseFeedback({
      sessionId: session.id,
      feedback,
      notes
    })
    feedbackSafetyReminder.value = feedback === 'Comfortable' ? null : feedback
    pendingFeedbackSession.value = null
    actionNotice.value = feedback === 'Comfortable'
      ? 'Thank you. Your self-reported feedback was saved; it is not a clinical assessment.'
      : 'Your self-reported feedback was saved. Please review the safety reminder; recommendations have not been changed.'
    try {
      updateTimerState({ pendingFeedbackSessionId: null })
    } catch (error) {
      actionError.value = getErrorMessage(error, 'Your feedback was saved, but the session state could not be updated.')
    }
  } catch (error) {
    actionError.value = getErrorMessage(error, 'Your feedback could not be saved. You can retry or continue without it.')
  } finally {
    savingFeedback.value = false
  }
}

function continueWithoutFeedback(feedback: ExerciseFeedback | '') {
  if (savingFeedback.value) return
  try {
    updateTimerState({ pendingFeedbackSessionId: null })
    feedbackSafetyReminder.value = feedback || null
    pendingFeedbackSession.value = null
    endSessionIfFinished()
  } catch (error) {
    actionError.value = getErrorMessage(error, 'The exercise session state could not be saved.')
  }
}

function endSession() {
  if (savingOutcome.value || savingFeedback.value || !sessionState.value || sessionState.value.endedAt) return
  try {
    if (currentRecommendation.value) {
      endTimerForExercise(currentRecommendation.value.exercise.id)
      loadCurrentExerciseTimer()
    }
    updateTimerState({ endedAt: new Date().toISOString() })
    clearTimerInterval()
  } catch (error) {
    actionError.value = getErrorMessage(error, 'The exercise session could not be ended.')
  }
}

watch(currentRecommendation, loadCurrentExerciseTimer)

onMounted(loadPageData)
onUnmounted(clearTimerInterval)
</script>
