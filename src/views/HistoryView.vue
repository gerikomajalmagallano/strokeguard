<template>
  <section class="space-y-5">
    <header>
      <p class="text-sm font-semibold uppercase text-blue-700">History</p>
      <h1 class="mt-1 text-3xl font-bold">Assessment history</h1>
      <p class="mt-2 text-slate-600">Your saved assessment answers, recommendations, and exercise activity.</p>
    </header>

    <p v-if="deleteError" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{{ deleteError }}</p>
    <p v-if="deleteNotice" role="status" class="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">{{ deleteNotice }}</p>

    <div v-if="store.assessments.length" class="space-y-4">
      <article v-for="item in store.assessments" :key="item.id" class="card space-y-5">
        <header class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-sm font-medium text-slate-500">Assessment date</p>
            <h2 class="mt-1 text-xl font-bold text-slate-900">{{ formatDate(item.date) }}</h2>
          </div>
          <div class="flex flex-wrap gap-2">
            <RouterLink :to="`/results/${item.id}`" class="btn-secondary">View details</RouterLink>
            <button
              type="button"
              class="btn-secondary border-red-200 text-red-700 hover:bg-red-50"
              :disabled="Boolean(deletingAssessmentId)"
              :aria-label="`Delete assessment from ${formatDate(item.date)}`"
              @click="deleteHistoryRecord(item)"
            >
              {{ deletingAssessmentId === item.id ? 'Deleting…' : 'Delete record' }}
            </button>
          </div>
        </header>

        <section class="flex flex-wrap items-center gap-3 rounded-xl bg-teal-50 p-4 text-teal-900" aria-label="Total session time">
          <UiIcon icon="history" size-class="h-6 w-6 shrink-0" />
          <div>
            <p class="text-sm font-semibold">Total session time</p>
            <p class="font-mono text-lg tabular-nums" role="timer" aria-live="off">
              {{ sessionDurations[item.id]?.label ?? 'Not recorded' }}
            </p>
            <p v-if="sessionDurations[item.id]?.error" role="alert" class="mt-1 text-sm">
              {{ sessionDurations[item.id]?.error }}
            </p>
          </div>
        </section>

        <section class="rounded-xl border border-slate-200 p-4">
          <h3 class="font-semibold text-slate-900">Initial assessment responses</h3>
          <dl class="mt-3 grid gap-3 sm:grid-cols-2">
            <div v-for="question in assessmentQuestions" :key="question.key">
              <dt class="text-sm text-slate-500">{{ question.label }}</dt>
              <dd class="mt-1 text-sm font-medium text-slate-800">{{ getAnswerLabel(question.key, item.input.findings[question.key]) }}</dd>
            </div>
          </dl>
        </section>

        <section class="rounded-xl border border-slate-200 p-4">
          <h3 class="font-semibold text-slate-900">Recommended exercises</h3>
          <ul v-if="item.recommendations.length" class="mt-3 flex flex-wrap gap-2">
            <li v-for="recommendation in item.recommendations" :key="recommendation.exercise.id" class="badge bg-blue-50 text-blue-800">
              {{ recommendation.exercise.name }}
            </li>
          </ul>
          <p v-else class="mt-2 text-sm text-slate-600">No exercises matched the existing rules for this assessment.</p>
        </section>

        <div class="grid gap-4 sm:grid-cols-2">
          <section class="rounded-xl border border-slate-200 p-4">
            <h3 class="font-semibold text-slate-900">Completed exercises</h3>
            <ul v-if="sessionsForAssessment(item.id, 'completed').length" class="mt-3 space-y-3">
              <li v-for="session in sessionsForAssessment(item.id, 'completed')" :key="session.id" class="rounded-lg bg-slate-50 p-3">
                <p class="font-medium text-slate-800">{{ session.exerciseName }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ formatDate(session.recordedAt ?? session.completedAt) }}</p>
                <p v-if="session.feedback" class="mt-2 text-sm text-slate-700">Self-reported feedback: {{ session.feedback }}</p>
                <p v-if="session.notes" class="mt-1 whitespace-pre-wrap text-sm text-slate-600">{{ session.notes }}</p>
              </li>
            </ul>
            <p v-else class="mt-2 text-sm text-slate-600">No completed exercises recorded.</p>
          </section>

          <section class="rounded-xl border border-slate-200 p-4">
            <h3 class="font-semibold text-slate-900">Skipped exercises</h3>
            <ul v-if="sessionsForAssessment(item.id, 'skipped').length" class="mt-3 space-y-3">
              <li v-for="session in sessionsForAssessment(item.id, 'skipped')" :key="session.id" class="rounded-lg bg-slate-50 p-3">
                <p class="font-medium text-slate-800">{{ session.exerciseName }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ formatDate(session.recordedAt ?? session.completedAt) }}</p>
                <p v-if="session.notes" class="mt-2 whitespace-pre-wrap text-sm text-slate-600">{{ session.notes }}</p>
              </li>
            </ul>
            <p v-else class="mt-2 text-sm text-slate-600">No skipped exercises recorded.</p>
          </section>
        </div>

        <section class="rounded-xl border border-slate-200 p-4">
          <h3 class="font-semibold text-slate-900">Follow-up assessment responses</h3>
          <p class="mt-2 text-sm text-slate-600">No follow-up assessment is recorded for this history item.</p>
        </section>

        <p v-if="sessionsForAssessment(item.id, 'completed').some(session => session.feedback || session.notes)" class="text-xs leading-5 text-slate-500">
          Exercise feedback is self-reported and is not a clinical assessment.
        </p>
      </article>
    </div>
    <div v-else class="card">
      <p class="text-slate-600">No assessments recorded yet.</p>
      <RouterLink to="/assessment" class="btn-primary mt-4">Start new assessment</RouterLink>
    </div>

    <section v-if="standaloneSessions.length" class="space-y-3">
      <div>
        <h2 class="text-xl font-bold">Standalone exercise activity</h2>
        <p class="mt-1 text-sm text-slate-600">Exercise activity not linked to an assessment record.</p>
      </div>
      <article v-for="session in standaloneSessions" :key="session.id" class="card flex flex-wrap items-center justify-between gap-3 text-sm">
        <div>
          <p class="font-semibold">{{ session.exerciseName }}</p>
          <p v-if="session.feedback" class="mt-1 text-slate-700">Self-reported feedback: {{ session.feedback }}</p>
          <p v-if="session.notes" class="mt-1 whitespace-pre-wrap text-slate-600">{{ session.notes }}</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="badge" :class="session.outcomeStatus === 'skipped' ? 'bg-slate-100 text-slate-700' : 'bg-teal-50 text-teal-800'">
            {{ session.outcomeStatus === 'skipped' ? 'Skipped' : 'Completed' }}
          </span>
          <span class="text-slate-500">{{ formatDate(session.recordedAt ?? session.completedAt) }}</span>
        </div>
      </article>
      <p class="text-xs leading-5 text-slate-500">Exercise feedback is self-reported and is not a clinical assessment.</p>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { getErrorMessage } from '@/services/errorMessage'
import {
  formatElapsedSessionTime,
  getElapsedSessionSeconds,
  getRecommendationSessionState
} from '@/services/recommendationSession'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { assessmentQuestions, getAnswerLabel } from '@/types'
import type { AssessmentResult, ExerciseOutcomeStatus } from '@/types'
import UiIcon from '@/components/UiIcon.vue'

const store = useAppStore()
const auth = useAuthStore()
const deletingAssessmentId = ref<string | null>(null)
const deleteError = ref('')
const deleteNotice = ref('')
const now = ref(new Date())
const standaloneSessions = computed(() => store.sessions.filter(session => session.assessmentId === 'standalone'))
const sessionDurations = computed<Record<string, { label: string; error: string | null }>>(() => {
  const durations: Record<string, { label: string; error: string | null }> = {}
  for (const item of store.assessments) {
    try {
      const patientId = auth.profile?.id
      const state = patientId ? getRecommendationSessionState(patientId, item.id) : null
      durations[item.id] = {
        label: state
          ? formatElapsedSessionTime(getElapsedSessionSeconds(state, now.value))
          : 'Not recorded',
        error: null
      }
    } catch (error) {
      durations[item.id] = {
        label: 'Unavailable',
        error: getErrorMessage(error, 'Saved session time could not be loaded.')
      }
    }
  }
  return durations
})

let clockInterval: ReturnType<typeof setInterval> | null = null

function formatDate(value: string | null | undefined) {
  if (!value) return 'Date unavailable'
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

function sessionsForAssessment(assessmentId: string, outcome: ExerciseOutcomeStatus) {
  return store.sessions.filter(session =>
    session.assessmentId === assessmentId && (session.outcomeStatus ?? 'completed') === outcome
  )
}

async function deleteHistoryRecord(item: AssessmentResult) {
  const confirmed = window.confirm(
    `Delete the assessment from ${formatDate(item.date)} and its linked answers, recommendations, exercise outcomes, and feedback? The patient profile, other assessments, and standalone exercise records will not be deleted. This cannot be undone.`
  )
  if (!confirmed) return

  deletingAssessmentId.value = item.id
  deleteError.value = ''
  deleteNotice.value = ''
  try {
    await store.deleteAssessment(item.id)
    deleteNotice.value = `The assessment from ${formatDate(item.date)} and its linked responses and exercise outcomes were deleted.`
  } catch (error) {
    deleteError.value = getErrorMessage(error, 'The assessment history record could not be deleted.')
  } finally {
    deletingAssessmentId.value = null
  }
}

onMounted(() => {
  clockInterval = setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (clockInterval !== null) clearInterval(clockInterval)
})
</script>
