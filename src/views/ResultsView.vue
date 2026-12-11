<template>
  <section v-if="!exerciseStore.loaded && !exerciseStore.error" class="card" role="status">
    Loading the exercise catalogue before evaluating results…
  </section>
  <section v-else-if="exerciseStore.error" class="card" role="alert">
    <h1 class="text-xl font-bold">Results unavailable</h1>
    <p class="mt-2 text-sm text-slate-600">{{ exerciseStore.error }}</p>
    <button class="btn-primary mt-4" @click="loadCatalogue">Retry</button>
  </section>
  <section v-else-if="!exerciseStore.catalogue.length" class="card">
    <h1 class="text-xl font-bold">No exercises available</h1>
    <p class="mt-2 text-sm text-slate-600">Assessment results cannot be re-evaluated because the Supabase exercise catalogue is empty.</p>
  </section>
  <section v-else-if="assessment" class="mx-auto max-w-4xl space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-4">
        <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
          <UiIcon icon="check" size-class="h-7 w-7" />
        </span>
        <div>
          <p class="text-sm font-semibold uppercase text-blue-700">Assessment saved</p>
          <h1 class="mt-1 text-3xl font-bold">Your results</h1>
          <p class="mt-1 text-sm text-slate-600">{{ formatDate(assessment.date) }}</p>
        </div>
      </div>
      <RouterLink :to="`/recommendations/${assessment.id}`" class="btn-primary">
        View exercise session
        <UiIcon icon="arrow" size-class="ml-2 h-4 w-4" />
      </RouterLink>
    </header>

    <article class="card flex items-center gap-4">
      <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
        <UiIcon icon="recommendations" size-class="h-6 w-6" />
      </span>
      <div>
        <h2 class="text-lg font-bold">
          {{ eligibleRecommendations.length
            ? `${eligibleRecommendations.length} exercise${eligibleRecommendations.length === 1 ? '' : 's'} available`
            : evaluation.recommendations.length
              ? 'Matched exercises need review'
              : 'No guided exercises available' }}
        </h2>
        <p class="mt-1 text-sm text-slate-600">
          {{ evaluation.missingAnswers.length
            ? 'Some answers are missing from this record, so recommendations could not be re-evaluated.'
            : eligibleRecommendations.length
              ? 'These options match the recorded answers and current exercise eligibility rules.'
              : evaluation.recommendations.length
                ? 'These options require professional review before they can be used in a session.'
                : 'No exercise matched the current rules and eligibility requirements.' }}
        </p>
      </div>
    </article>

    <section>
      <h2 class="mb-3 text-xl font-bold">Your activity snapshot</h2>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article v-for="finding in recordedFindings" :key="finding.key" class="card">
          <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
            <UiIcon :icon="activityIcon(finding.key)" size-class="h-5 w-5" />
          </span>
          <h3 class="mt-3 text-sm font-semibold text-slate-600">{{ finding.label }}</h3>
          <p class="mt-1 font-bold text-slate-900">{{ compactAnswer(finding.answer) }}</p>
        </article>
      </div>
    </section>

    <section v-if="evaluation.recommendations.length">
      <h2 class="mb-3 text-xl font-bold">Matched exercises</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <article v-for="recommendation in evaluation.recommendations" :key="recommendation.exercise.id" class="card flex gap-4">
          <img
            v-if="exerciseImageUrl(recommendation.exercise) && !failedImageIds.has(recommendation.exercise.id)"
            :src="exerciseImageUrl(recommendation.exercise) || undefined"
            :alt="`${recommendation.exercise.name} demonstration`"
            class="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover"
            loading="lazy"
            @error="markImageUnavailable(recommendation.exercise.id)"
          >
          <span
            v-else
            class="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500"
            role="img"
            :aria-label="`No picture is available for ${recommendation.exercise.name}`"
          >
            <UiIcon icon="exercise" size-class="h-8 w-8" />
          </span>
          <div class="min-w-0">
            <h3 class="font-bold">{{ recommendation.exercise.name }}</h3>
            <span
              class="mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="recommendation.exercise.eligibilityStatus === 'eligible' ? 'bg-teal-50 text-teal-800' : 'bg-amber-50 text-amber-900'"
            >
              {{ recommendation.exercise.eligibilityStatus === 'eligible' ? 'Available in session' : 'Professional review required' }}
            </span>
          </div>
        </article>
      </div>
    </section>

    <div class="flex flex-wrap gap-3">
      <RouterLink :to="`/recommendations/${assessment.id}`" class="btn-primary">Continue to exercise session</RouterLink>
      <RouterLink to="/assessment" class="btn-secondary">Start another assessment</RouterLink>
    </div>

    <div class="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
      <UiIcon icon="shield" size-class="mt-0.5 h-5 w-5 shrink-0" />
      <p>{{ assessmentDisclaimer }} StrokeGuard does not diagnose stroke or replace professional rehabilitation advice.</p>
    </div>

    <details class="card">
      <summary class="cursor-pointer font-semibold text-slate-900">View full answers and rule details</summary>
      <div class="mt-4 space-y-5">
        <section>
          <h3 class="font-bold">Recorded answers</h3>
          <dl class="mt-3 grid gap-3 sm:grid-cols-2">
            <div v-for="finding in recordedFindings" :key="finding.key" class="rounded-xl border border-slate-200 p-4">
              <dt class="text-sm text-slate-500">{{ finding.label }}</dt>
              <dd class="mt-1 text-sm font-semibold">{{ getAnswerLabel(finding.key, finding.answer) }}</dd>
            </div>
          </dl>
          <p v-if="assessment.input.additionalNotes" class="mt-3 text-sm text-slate-600">
            <strong>Notes:</strong> {{ assessment.input.additionalNotes }}
          </p>
        </section>

        <section>
          <h3 class="font-bold">Rule summary</h3>
          <p class="mt-2 text-sm leading-6 text-slate-600">{{ evaluation.summary }}</p>
          <p v-if="evaluation.missingAnswers.length" class="mt-2 text-sm text-amber-800">
            This historical record does not contain all four answers. Recommendations cannot be re-evaluated for missing answers.
          </p>
          <ul v-if="evaluation.areaResults.length" class="mt-3 space-y-4">
            <li v-for="area in evaluation.areaResults" :key="area.activity" class="rounded-xl border border-slate-200 p-4">
              <h4 class="font-semibold">{{ area.label }}</h4>
              <p class="mt-2 text-sm leading-6 text-slate-700">{{ area.reason }}</p>
              <p class="mt-2 text-sm text-slate-600"><strong>IF–THEN rule:</strong> {{ area.rule }}</p>
              <ul v-if="area.compatibilityConditions.length" class="mt-2 list-inside list-disc text-sm text-slate-600">
                <li v-for="condition in area.compatibilityConditions" :key="condition">{{ condition }}</li>
              </ul>
              <p class="mt-2 text-sm text-slate-600">
                <strong>Matched exercises:</strong>
                {{ area.matchedExercises.length
                  ? area.matchedExercises.map(exercise => `${exercise.name} (ID ${exercise.id})`).join('; ')
                  : 'None.' }}
              </p>
              <p v-if="area.missingEvidence" class="mt-2 text-sm text-amber-900">
                <strong>Evidence or catalogue gap:</strong> {{ area.missingEvidence }}
              </p>
              <details v-if="area.excludedExercises.length" class="mt-3 text-sm">
                <summary class="cursor-pointer font-semibold">
                  Excluded exercises and reasons ({{ area.excludedExercises.length }})
                </summary>
                <ul class="mt-2 list-inside list-disc space-y-1 text-slate-600">
                  <li v-for="exercise in area.excludedExercises" :key="exercise.id">
                    {{ exercise.name }} (ID {{ exercise.id }}): {{ exercise.reason }}
                  </li>
                </ul>
              </details>
            </li>
          </ul>
        </section>

        <section v-if="evaluation.recommendations.length">
          <h3 class="font-bold">Recommendation reasons and safety notes</h3>
          <ul class="mt-3 space-y-3">
            <li
              v-for="recommendation in evaluation.recommendations"
              :key="recommendation.exercise.id"
              class="rounded-xl border border-slate-200 p-4"
            >
              <h4 class="font-semibold">{{ recommendation.exercise.name }}</h4>
              <p class="mt-1 text-sm text-slate-600">{{ recommendation.exercise.functionalGoal }}</p>
              <p v-for="reason in recommendation.reasons" :key="reason" class="mt-2 text-sm text-slate-600">{{ reason }}</p>
              <p class="mt-2 text-sm text-amber-900">
                <strong>Available safety information:</strong>
                {{ recommendation.exercise.safety ?? 'Not documented; a rule match is not safety clearance.' }}
              </p>
            </li>
          </ul>
        </section>
      </div>
    </details>
  </section>
  <section v-else class="card text-center">
    <h1 class="text-2xl font-bold">Assessment not found</h1>
    <p class="mt-2 text-slate-600">This record may not belong to the signed-in patient.</p>
    <RouterLink to="/history" class="btn-primary mt-5">Return to history</RouterLink>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { evaluateAssessment } from '@/services/rulesEngine'
import { useAppStore } from '@/stores/app'
import { useExerciseStore } from '@/stores/exercises'
import { assessmentDisclaimer, getAnswerLabel, type AssessmentActivity, type AssessmentAnswer } from '@/types'
import { getYoutubeThumbnailUrl } from '@/services/youtubeEmbed'
import UiIcon from '@/components/UiIcon.vue'

const route = useRoute()
const store = useAppStore()
const exerciseStore = useExerciseStore()
const assessment = computed(() => store.assessments.find(item => item.id === route.params.id))
const evaluation = computed(() => evaluateAssessment(assessment.value?.input, exerciseStore.catalogue))
const eligibleRecommendations = computed(() => evaluation.value.recommendations.filter(
  recommendation => recommendation.exercise.eligibilityStatus === 'eligible'
))
const failedImageIds = ref(new Set<number>())
const recordedFindings = computed(() => {
  if (!assessment.value) return []
  const findings = assessment.value.input.findings
  return [
    { key: 'legMovement' as const, label: 'Leg movement', answer: findings.legMovement },
    { key: 'standing' as const, label: 'Standing', answer: findings.standing },
    { key: 'walking' as const, label: 'Walking', answer: findings.walking },
    { key: 'sittingToStanding' as const, label: 'Sit-to-stand', answer: findings.sittingToStanding }
  ]
})

const compactAnswerLabels: Record<AssessmentAnswer, string> = {
  leg_independent: 'Moves independently',
  leg_assistance: 'Some assistance',
  leg_limited: 'Limited movement',
  leg_unable: 'Unable to move',
  standing_independent: 'Stands independently',
  standing_support: 'Uses support',
  standing_assistance: 'Needs assistance',
  standing_unable: 'Unable to stand',
  walking_independent: 'Walks independently',
  walking_aid: 'Uses a walking aid',
  walking_assistance: 'Needs assistance',
  walking_unable: 'Unable to walk',
  sit_to_stand_independent: 'Rises independently',
  sit_to_stand_supported: 'Uses support',
  sit_to_stand_assistance: 'Needs assistance',
  sit_to_stand_unable: 'Unable to rise'
}

function compactAnswer(answer: AssessmentAnswer | null): string {
  return answer ? compactAnswerLabels[answer] : 'Not recorded'
}

function activityIcon(activity: AssessmentActivity): 'leg' | 'standing' | 'walking' | 'transfer' {
  switch (activity) {
    case 'legMovement':
      return 'leg'
    case 'standing':
      return 'standing'
    case 'walking':
      return 'walking'
    case 'sittingToStanding':
      return 'transfer'
  }
}

function exerciseImageUrl(exercise: (typeof evaluation.value.recommendations)[number]['exercise']): string | null {
  return exercise.demonstrationImageUrl || getYoutubeThumbnailUrl(exercise.demonstrationVideoUrl)
}

function markImageUnavailable(exerciseId: number) {
  failedImageIds.value = new Set(failedImageIds.value).add(exerciseId)
}

function formatDate(value: string) { return new Date(value).toLocaleDateString() }
async function loadCatalogue() {
  try {
    await exerciseStore.load()
  } catch (error) {
    console.error('Exercise catalogue loading failed.', error)
  }
}
onMounted(() => {
  void loadCatalogue()
  if (!assessment.value) void store.refresh()
})
</script>
