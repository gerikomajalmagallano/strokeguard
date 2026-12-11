<template>
  <section class="card space-y-5">
    <div>
      <p class="text-sm font-semibold text-teal-800">Exercise marked completed</p>
      <h2 class="mt-1 text-2xl font-bold">{{ exerciseName }}</h2>
    </div>
    <form class="space-y-4" @submit.prevent="submitFeedback">
      <fieldset>
        <legend class="text-lg font-semibold">How did you feel after this exercise?</legend>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <label
            v-for="option in exerciseFeedbackOptions"
            :key="option"
            class="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 transition"
            :class="selectedFeedback === option ? 'border-blue-700 bg-blue-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
          >
            <input v-model="selectedFeedback" type="radio" name="exercise-feedback" :value="option">
            <span class="text-sm font-medium text-slate-800">{{ option }}</span>
          </label>
        </div>
      </fieldset>
      <label class="block text-sm font-medium text-slate-800" :for="commentId">
        Optional comment
        <textarea
          :id="commentId"
          v-model="feedbackComment"
          class="field mt-2 min-h-24"
          maxlength="1000"
          rows="3"
          placeholder="Share anything else you would like to note."
        ></textarea>
      </label>
      <p class="text-xs leading-5 text-slate-500">Your feedback is self-reported and is not a clinical assessment.</p>
      <p
        v-if="selectedFeedback === 'A little difficult'"
        role="status"
        class="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900"
      >
        It’s okay to take your time and rest as needed. Stay within a comfortable range of movement.
      </p>
      <p
        v-if="selectedFeedback === 'Very difficult'"
        role="alert"
        class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
      >
        Do not force the movement. Stop and rest, and ask your healthcare professional for guidance before trying again.
      </p>
      <p
        v-if="selectedFeedback === 'Experienced discomfort'"
        role="alert"
        class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
      >
        Stop the exercise and consult your healthcare professional.
      </p>
      <div class="grid gap-3 sm:grid-cols-2">
        <button class="btn-primary w-full py-3" type="submit" :disabled="saving || !selectedFeedback">
          {{ saving ? 'Saving feedback…' : 'Save feedback' }}
        </button>
        <button class="btn-secondary w-full py-3" type="button" :disabled="saving" @click="continueWithoutFeedback">
          Continue without feedback
        </button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { exerciseFeedbackOptions } from '@/types'
import type { ExerciseFeedback } from '@/types'

defineProps<{
  exerciseName: string
  saving: boolean
}>()
const emit = defineEmits<{
  save: [feedback: ExerciseFeedback, notes: string]
  continue: [feedback: ExerciseFeedback | '']
}>()
const commentId = 'exercise-feedback-comment'
const selectedFeedback = ref<ExerciseFeedback | ''>('')
const feedbackComment = ref('')

function submitFeedback() {
  if (selectedFeedback.value) {
    emit('save', selectedFeedback.value, feedbackComment.value)
  }
}

function continueWithoutFeedback() {
  emit('continue', selectedFeedback.value)
}
</script>
