<template>
  <section v-if="!exerciseStore.loaded && !exerciseStore.error" class="card" role="status">
    Loading exercise details from Supabase…
  </section>
  <section v-else-if="exerciseStore.error" class="card" role="alert">
    <h1 class="text-xl font-bold">Exercise unavailable</h1>
    <p class="mt-2 text-sm text-slate-600">{{ exerciseStore.error }}</p>
    <button class="btn-primary mt-4" @click="loadCatalogue">Retry</button>
  </section>
  <section v-else-if="exercise" class="mx-auto max-w-3xl space-y-5">
    <RouterLink :to="isSession ? `/exercise/${exercise.id}` : '/recommendations'" class="text-sm font-semibold text-blue-800">Back</RouterLink>
    <header class="card space-y-4">
      <div>
        <span class="badge bg-blue-50 text-blue-800">{{ exercise.category }}</span>
        <h1 class="mt-2 text-3xl font-bold">{{ exercise.name }}</h1>
        <p class="mt-1 text-sm text-slate-600">{{ exercise.targetArea }}</p>
      </div>
      <ExerciseMedia
        :exercise-name="exercise.name"
        :image-url="exercise.demonstrationImageUrl"
        :video-url="exercise.demonstrationVideoUrl"
      />
      <p v-if="exercise.description" class="text-sm leading-6 text-slate-600">{{ exercise.description }}</p>
    </header>
    <div class="grid gap-4 sm:grid-cols-2">
      <section class="card">
        <h2 class="font-bold text-slate-900">Starting position</h2>
        <p class="mt-2 text-sm leading-6 text-slate-700">{{ exercise.startingPosition ?? 'Not documented.' }}</p>
      </section>
      <section class="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h2 class="font-bold text-amber-900">Safety reminder</h2>
        <p class="mt-2 text-sm leading-6 text-amber-900">{{ exercise.safety ?? 'Safety precautions are not documented; ask a healthcare professional before starting.' }}</p>
      </section>
    </div>
    <section class="card">
      <h2 class="text-xl font-bold">Step-by-step instructions</h2>
      <ol v-if="exercise.instructions.length" class="mt-4 space-y-3">
        <li v-for="(instruction, index) in exercise.instructions" :key="`${index}-${instruction}`" class="flex gap-3">
          <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-800">{{ index + 1 }}</span>
          <span class="pt-1 text-sm leading-6 text-slate-700">{{ instruction }}</span>
        </li>
      </ol>
      <p v-else class="mt-3 text-sm text-amber-800">No exercise protocol is documented. Professional review is required before this catalogue item can be used.</p>
    </section>
    <details class="card">
      <summary class="cursor-pointer font-semibold text-slate-900">More exercise details</summary>
      <div class="mt-4 space-y-3 text-sm leading-6 text-slate-700">
        <p><strong>Functional goal:</strong> {{ exercise.functionalGoal }}</p>
        <p><strong>Difficulty:</strong> {{ exercise.difficulty ?? 'Not documented.' }} <span class="mx-1">·</span><strong>Duration:</strong> {{ exercise.duration ?? 'Not documented.' }} <span class="mx-1">·</span><strong>Repetitions:</strong> {{ exercise.repetitions ?? 'Not documented.' }}</p>
        <p><strong>Equipment or support:</strong> {{ exercise.equipmentOrSupport ?? 'Not documented in the current catalogue.' }}</p>
        <p><strong>Assistance:</strong> {{ exercise.assistanceRequirements ?? 'Not documented in the current catalogue.' }}</p>
        <p><strong>Contraindications:</strong> {{ exercise.contraindications ?? 'Not documented in the current catalogue.' }}</p>
        <p><strong>Stroke phase applicability:</strong> {{ exercise.strokePhaseApplicability ?? 'Not documented.' }}</p>
        <p><strong>Literature reference:</strong> {{ exercise.literatureReference ?? 'No literature reference is recorded.' }}</p>
        <a v-if="exercise.sourceUrl" class="inline-block font-semibold text-blue-800 underline" :href="exercise.sourceUrl" target="_blank" rel="noreferrer">Open source</a>
      </div>
    </details>
    <div v-if="isSession && exercise.eligibilityStatus === 'eligible'" class="card">
      <p class="text-sm text-slate-600">Progress</p><div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full w-full bg-teal-700"></div></div>
      <p v-if="saveError" role="alert" class="mt-3 text-sm text-red-700">{{ saveError }}</p>
      <div v-if="completed" class="mt-4"><p class="font-semibold text-teal-800">Exercise completed and saved based on your self-report.</p><RouterLink to="/history" class="btn-secondary mt-4">View history</RouterLink></div>
      <button v-else class="btn-primary mt-4 w-full py-3" :disabled="saving" @click="completeExercise">{{ saving ? 'Saving…' : 'Complete Exercise' }}</button>
    </div>
    <p v-if="feedbackError" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{{ feedbackError }}</p>
    <ExerciseFeedbackForm
      v-if="feedbackPending"
      :exercise-name="exercise.name"
      :saving="feedbackSaving"
      @save="saveFeedback"
      @continue="continueWithoutFeedback"
    />
    <p v-if="feedbackSafetyReminder" role="alert" class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
      You reported discomfort. Stop the exercise and consult your healthcare professional. This self-reported feedback is not a clinical assessment.
    </p>
    <p v-if="feedbackSaved" role="status" class="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">Your self-reported feedback was saved; it is not a clinical assessment.</p>
    <p v-if="isSession && exercise.eligibilityStatus !== 'eligible'" class="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">A guided exercise session is unavailable because eligibility has not been reviewed.</p>
    <RouterLink v-if="!isSession && exercise.eligibilityStatus === 'eligible'" :to="`/exercise/${exercise.id}/session`" class="btn-primary w-full py-3">Start Exercise</RouterLink>
  </section>
  <section v-else class="card text-center"><h1 class="text-2xl font-bold">Exercise not found</h1><RouterLink to="/exercises" class="btn-primary mt-5">Exercise library</RouterLink></section>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useExerciseStore } from '@/stores/exercises'
import { getErrorMessage } from '@/services/errorMessage'
import type { ExerciseFeedback } from '@/types'
import ExerciseFeedbackForm from '@/components/ExerciseFeedbackForm.vue'
import ExerciseMedia from '@/components/ExerciseMedia.vue'

const route = useRoute()
const store = useAppStore()
const auth = useAuthStore()
const exerciseStore = useExerciseStore()
const exercise = computed(() => exerciseStore.catalogue.find(item => item.id === Number(route.params.id)))
const isSession = computed(() => route.path.endsWith('/session'))
const saving = ref(false)
const completed = ref(false)
const saveError = ref('')
const completedSessionId = ref('')
const feedbackPending = ref(false)
const feedbackSaving = ref(false)
const feedbackError = ref('')
const feedbackSaved = ref(false)
const feedbackSafetyReminder = ref(false)

async function loadCatalogue() {
  try {
    await exerciseStore.load()
  } catch (error) {
    console.error('Exercise catalogue loading failed.', error)
  }
}

async function completeExercise() {
  const selectedExercise = exercise.value
  if (!selectedExercise || selectedExercise.eligibilityStatus !== 'eligible' || !auth.profile?.id) return
  saving.value = true
  saveError.value = ''
  try {
    completedSessionId.value = crypto.randomUUID()
    await store.saveSession({ id: completedSessionId.value, patientId: auth.profile.id, assessmentId: store.latestAssessment?.id ?? 'standalone', exerciseId: selectedExercise.id, exerciseName: selectedExercise.name, completedAt: new Date().toISOString() })
    completed.value = true
    feedbackPending.value = true
  } catch (error) {
    saveError.value = getErrorMessage(error, 'Session could not be saved.')
  } finally {
    saving.value = false
  }
}

async function saveFeedback(feedback: ExerciseFeedback, notes: string) {
  if (feedbackSaving.value || !completedSessionId.value) return
  feedbackSaving.value = true
  feedbackError.value = ''
  try {
    await store.saveExerciseFeedback({
      sessionId: completedSessionId.value,
      feedback,
      notes
    })
    feedbackPending.value = false
    feedbackSaved.value = true
    feedbackSafetyReminder.value = feedback === 'Experienced discomfort'
  } catch (error) {
    feedbackError.value = getErrorMessage(error, 'Your feedback could not be saved. You can retry or continue without it.')
  } finally {
    feedbackSaving.value = false
  }
}

function continueWithoutFeedback(feedback: ExerciseFeedback | '') {
  if (feedbackSaving.value) return
  feedbackPending.value = false
  feedbackSafetyReminder.value = feedback === 'Experienced discomfort'
}

onMounted(loadCatalogue)
</script>
