<template>
  <section class="space-y-7">
    <header class="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-blue-800 to-teal-800 px-5 py-7 text-white shadow-sm sm:px-8 sm:py-9">
      <div class="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <p class="text-sm font-semibold uppercase tracking-wide text-blue-100">Your dashboard</p>
          <h1 class="mt-2 text-3xl font-bold sm:text-4xl">Welcome, {{ auth.profile?.fullName || 'there' }}</h1>
          <p class="mt-3 max-w-2xl text-sm leading-6 text-blue-50 sm:text-base">Review your assessments and exercise guidance based on your responses.</p>
        </div>
        <RouterLink to="/assessment" class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-sm transition hover:bg-blue-50 focus-visible:outline-white">
          <UiIcon icon="assessment" />
          Start assessment
          <UiIcon icon="arrow" size-class="h-4 w-4" />
        </RouterLink>
      </div>
    </header>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <article class="dashboard-stat">
        <span class="dashboard-stat-icon bg-blue-50 text-blue-800"><UiIcon icon="calendar" /></span>
        <div class="min-w-0">
          <p class="text-sm font-medium text-slate-500">Last assessment</p>
          <p class="mt-1 font-bold text-slate-900">{{ latest ? formatDate(latest.date) : 'Not yet completed' }}</p>
        </div>
      </article>
      <article class="dashboard-stat">
        <span class="dashboard-stat-icon bg-teal-50 text-teal-800"><UiIcon icon="assessment" /></span>
        <div>
          <p class="text-sm font-medium text-slate-500">Assessments saved</p>
          <p class="mt-1 text-2xl font-bold text-slate-900">{{ store.assessments.length }}</p>
        </div>
      </article>
      <article class="dashboard-stat">
        <span class="dashboard-stat-icon bg-indigo-50 text-indigo-800"><UiIcon icon="check" /></span>
        <div>
          <p class="text-sm font-medium text-slate-500">Exercises completed</p>
          <p class="mt-1 text-2xl font-bold text-slate-900">{{ completedExercises }}</p>
        </div>
      </article>
      <article class="dashboard-stat">
        <span class="dashboard-stat-icon bg-amber-50 text-amber-800"><UiIcon icon="stop" /></span>
        <div>
          <p class="text-sm font-medium text-slate-500">Exercises skipped</p>
          <p class="mt-1 text-2xl font-bold text-slate-900">{{ skippedExercises }}</p>
        </div>
      </article>
    </div>

    <section v-if="latest && latestSessionProgress" class="card">
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
          <UiIcon icon="exercise" />
        </span>
        <div>
          <h2 class="text-xl font-bold">Latest exercise progress</h2>
          <p class="mt-1 text-sm text-slate-600">Outcomes from the recommendations for your latest assessment.</p>
        </div>
      </div>

      <div v-if="latestSessionProgress.total" class="mt-6 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
        <div class="relative mx-auto h-36 w-36">
          <svg
            class="h-full w-full -rotate-90"
            viewBox="0 0 36 36"
            role="img"
            :aria-label="`Exercise completion: ${latestSessionProgress.percentage}%`"
          >
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" stroke-width="3.2" pathLength="100" />
            <circle
              cx="18"
              cy="18"
              r="15.9"
              fill="none"
              stroke="#0f766e"
              stroke-width="3.2"
              stroke-linecap="round"
              pathLength="100"
              :stroke-dasharray="`${latestSessionProgress.percentage} 100`"
            />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-3xl font-bold text-slate-900">{{ latestSessionProgress.percentage }}%</span>
            <span class="text-xs font-medium text-slate-500">completed</span>
          </div>
        </div>
        <div>
          <div class="grid gap-3 sm:grid-cols-3">
            <div class="rounded-xl bg-teal-50 p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-teal-800">Completed</p>
              <p class="mt-1 text-2xl font-bold text-teal-900">{{ latestSessionProgress.completed }}</p>
            </div>
            <div class="rounded-xl bg-amber-50 p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-amber-800">Skipped</p>
              <p class="mt-1 text-2xl font-bold text-amber-900">{{ latestSessionProgress.skipped }}</p>
            </div>
            <div class="rounded-xl bg-slate-100 p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-600">Remaining</p>
              <p class="mt-1 text-2xl font-bold text-slate-800">{{ latestSessionProgress.remaining }}</p>
            </div>
          </div>
          <p class="mt-4 text-xs leading-5 text-slate-500">This reflects recorded exercise outcomes only; it is not a measure of physical recovery or clinical improvement.</p>
          <RouterLink :to="`/recommendations/${latest.id}`" class="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-800 hover:text-blue-900">
            View exercise session <UiIcon icon="arrow" size-class="h-4 w-4" />
          </RouterLink>
        </div>
      </div>
      <p v-else class="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No eligible exercise recommendations were recorded for your latest assessment.</p>
    </section>

    <section class="card">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-800"><UiIcon icon="assessment" /></span>
            <h2 class="text-xl font-bold">Latest assessment answers</h2>
          </div>
          <p class="mt-2 text-sm text-slate-600">Your four recorded responses.</p>
        </div>
        <RouterLink v-if="latest" :to="`/results/${latest.id}`" class="btn-secondary">View results</RouterLink>
      </div>
      <dl v-if="latest" class="mt-5 grid gap-3 sm:grid-cols-2">
        <div v-for="question in assessmentQuestions" :key="question.key" class="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-800 shadow-sm">
            <UiIcon :icon="assessmentIcons[question.key]" />
          </span>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ question.label }}</dt>
            <dd class="mt-1 text-sm font-semibold leading-5 text-slate-800">{{ getAnswerLabel(question.key, latest.input.findings[question.key]) }}</dd>
          </div>
        </div>
      </dl>
      <div v-else class="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
        <p>You have no saved assessments yet.</p>
        <RouterLink to="/assessment" class="mt-3 inline-flex items-center gap-2 font-semibold text-blue-800 hover:text-blue-900">
          Start your first assessment <UiIcon icon="arrow" size-class="h-4 w-4" />
        </RouterLink>
      </div>
    </section>

    <section class="card">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold">Recent assessments</h2>
          <p class="mt-1 text-sm text-slate-600">Your saved assessment history.</p>
        </div>
        <RouterLink to="/history" class="text-sm font-semibold text-blue-800 hover:text-blue-900">View all history</RouterLink>
      </div>
      <div v-if="recentAssessments.length" class="relative mt-5 space-y-4 before:absolute before:bottom-7 before:left-5 before:top-7 before:w-0.5 before:bg-blue-100">
        <article v-for="(entry, index) in recentAssessments" :key="entry.assessment.id" class="relative grid gap-3 sm:grid-cols-[44px_1fr]">
          <div class="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-800 shadow-sm">
            <span class="text-xs font-bold">{{ index + 1 }}</span>
          </div>
          <div class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex min-w-0 items-center gap-3">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
                  <UiIcon icon="calendar" />
                </span>
                <div class="min-w-0">
                  <p class="font-bold text-slate-900">{{ formatDate(entry.assessment.date) }}</p>
                  <p class="mt-1 text-xs text-slate-500">
                    {{ entry.progress.total }} eligible exercise{{ entry.progress.total === 1 ? '' : 's' }}
                  </p>
                </div>
              </div>
              <RouterLink
                :to="`/results/${entry.assessment.id}`"
                class="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 sm:self-center"
              >
                View results <UiIcon icon="arrow" size-class="h-4 w-4" />
              </RouterLink>
            </div>

            <dl class="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <div v-for="question in assessmentQuestions" :key="question.key" class="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-blue-800 shadow-sm">
                  <UiIcon :icon="assessmentIcons[question.key]" size-class="h-4 w-4" />
                </span>
                <div class="min-w-0">
                  <dt class="truncate text-xs text-slate-500">{{ question.label }}</dt>
                  <dd class="mt-0.5 truncate text-sm font-semibold text-slate-800">
                    {{ compactAnswer(entry.assessment.input.findings[question.key]) }}
                  </dd>
                </div>
              </div>
            </dl>

            <div v-if="entry.progress.total" class="mt-4 rounded-xl border border-slate-100 p-3">
              <div class="flex items-center justify-between gap-3 text-sm">
                <span class="font-medium text-slate-600">Exercise completion</span>
                <span class="font-bold text-teal-800">{{ entry.progress.percentage }}%</span>
              </div>
              <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" :aria-valuenow="entry.progress.percentage" aria-valuemin="0" aria-valuemax="100" :aria-label="`Exercise completion: ${entry.progress.percentage}%`">
                <div class="h-full rounded-full bg-teal-700 transition-all" :style="{ width: `${entry.progress.percentage}%` }"></div>
              </div>
              <p class="mt-2 text-xs text-slate-500">
                {{ entry.progress.completed }} completed · {{ entry.progress.skipped }} skipped · {{ entry.progress.remaining }} remaining
              </p>
            </div>
            <p v-else class="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No eligible exercise recommendations for this assessment.</p>
          </div>
        </article>
      </div>
      <p v-else class="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Start an assessment to create your first history record.</p>
    </section>
    <p v-if="latest" class="text-xs leading-5 text-slate-500">StrokeGuard provides research-prototype decision support. It does not diagnose stroke or replace professional medical advice.</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { getRecommendationSessionProgress } from '@/services/recommendationSession'
import { assessmentQuestions, getAnswerLabel } from '@/types'
import type { AssessmentActivity, AssessmentAnswer, AssessmentResult } from '@/types'
import UiIcon from '@/components/UiIcon.vue'

const store = useAppStore()
const auth = useAuthStore()
const latest = computed(() => store.latestAssessment)
const completedExercises = computed(() => store.sessions.filter(session => (session.outcomeStatus ?? 'completed') === 'completed').length)
const skippedExercises = computed(() => store.sessions.filter(session => session.outcomeStatus === 'skipped').length)
const latestSessionProgress = computed(() => {
  if (!latest.value) return null
  const eligibleRecommendations = latest.value.recommendations.filter(
    recommendation => recommendation.exercise.eligibilityStatus === 'eligible'
  )
  return getRecommendationSessionProgress(eligibleRecommendations, store.sessions, latest.value.id)
})
const assessmentIcons: Record<AssessmentActivity, 'leg' | 'standing' | 'walking' | 'transfer'> = {
  legMovement: 'leg',
  standing: 'standing',
  walking: 'walking',
  sittingToStanding: 'transfer'
}
const compactAnswerLabels: Record<AssessmentAnswer, string> = {
  leg_independent: 'Independent',
  leg_assistance: 'Assisted',
  leg_limited: 'Limited',
  leg_unable: 'Unable',
  standing_independent: 'Independent',
  standing_support: 'With support',
  standing_assistance: 'Assisted',
  standing_unable: 'Unable',
  walking_independent: 'Independent',
  walking_aid: 'Walking aid',
  walking_assistance: 'Assisted',
  walking_unable: 'Unable',
  sit_to_stand_independent: 'Independent',
  sit_to_stand_supported: 'Uses support',
  sit_to_stand_assistance: 'Assisted',
  sit_to_stand_unable: 'Unable'
}
const recentAssessments = computed(() => store.assessments.slice(0, 5).map(assessment => ({
  assessment,
  progress: getAssessmentProgress(assessment)
})))

function getAssessmentProgress(assessment: AssessmentResult) {
  const eligibleRecommendations = assessment.recommendations.filter(
    recommendation => recommendation.exercise.eligibilityStatus === 'eligible'
  )
  return getRecommendationSessionProgress(eligibleRecommendations, store.sessions, assessment.id)
}

function compactAnswer(answer: AssessmentAnswer | null) {
  return answer ? compactAnswerLabels[answer] : 'Not recorded'
}

function formatDate(value: string) { return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) }
</script>
