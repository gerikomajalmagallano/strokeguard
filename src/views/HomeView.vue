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

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      <article class="dashboard-stat sm:col-span-2 lg:col-span-1">
        <span class="dashboard-stat-icon bg-indigo-50 text-indigo-800"><UiIcon icon="check" /></span>
        <div>
          <p class="text-sm font-medium text-slate-500">Exercises marked complete</p>
          <p class="mt-1 text-2xl font-bold text-slate-900">{{ store.sessions.length }}</p>
        </div>
      </article>
    </div>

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
        <div v-for="question in assessmentQuestions" :key="question.key" class="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ question.label }}</dt>
          <dd class="mt-1 text-sm font-semibold leading-5 text-slate-800">{{ getAnswerLabel(question.key, latest.input.findings[question.key]) }}</dd>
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
      <div v-if="store.assessments.length" class="mt-4 space-y-3">
        <article v-for="item in store.assessments.slice(0, 5)" :key="item.id" class="rounded-xl border border-slate-200 p-4">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex min-w-0 items-start gap-3">
              <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"><UiIcon icon="calendar" size-class="h-4 w-4" /></span>
              <div class="min-w-0">
                <p class="font-semibold text-slate-900">{{ formatDate(item.date) }}</p>
                <p class="mt-1 text-xs text-slate-500">Four functional responses recorded</p>
              </div>
            </div>
            <RouterLink :to="`/results/${item.id}`" class="inline-flex shrink-0 items-center gap-2 self-start text-sm font-semibold text-blue-800 hover:text-blue-900 sm:self-center">
              View results <UiIcon icon="arrow" size-class="h-4 w-4" />
            </RouterLink>
          </div>
          <dl class="mt-4 grid gap-2 sm:grid-cols-2">
            <div v-for="question in assessmentQuestions" :key="question.key" class="rounded-lg bg-slate-50 px-3 py-2">
              <dt class="text-xs text-slate-500">{{ question.label }}</dt>
              <dd class="mt-0.5 text-sm font-medium leading-5 text-slate-800">{{ getAnswerLabel(question.key, item.input.findings[question.key]) }}</dd>
            </div>
          </dl>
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
import { assessmentQuestions, getAnswerLabel } from '@/types'
import UiIcon from '@/components/UiIcon.vue'

const store = useAppStore()
const auth = useAuthStore()
const latest = computed(() => store.latestAssessment)
function formatDate(value: string) { return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) }
</script>
