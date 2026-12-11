<template>
  <section v-if="!exerciseStore.loaded && !exerciseStore.error" class="card" role="status">
    Loading the exercise catalogue from Supabase…
  </section>
  <section v-else-if="exerciseStore.error" class="card" role="alert">
    <h1 class="text-xl font-bold">Exercise catalogue unavailable</h1>
    <p class="mt-2 text-sm text-slate-600">{{ exerciseStore.error }}</p>
    <button class="btn-primary mt-4" @click="loadCatalogue">Retry</button>
  </section>
  <section v-else-if="!exerciseStore.catalogue.length" class="card">
    <h1 class="text-xl font-bold">No exercises available</h1>
    <p class="mt-2 text-sm text-slate-600">The Supabase exercise catalogue is empty.</p>
  </section>
  <section v-else class="space-y-5">
    <h1 class="text-3xl font-bold">Exercise catalogue</h1>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <article v-for="exercise in exerciseStore.catalogue" :key="exercise.id" class="card flex flex-col">
        <img
          v-if="catalogueImageUrl(exercise) && !failedImageIds.has(exercise.id)"
          :src="catalogueImageUrl(exercise) || undefined"
          :alt="`${exercise.name} demonstration`"
          class="aspect-video w-full rounded-xl bg-slate-100 object-cover"
          loading="lazy"
          @error="markImageUnavailable(exercise.id)"
        >
        <div
          v-else
          class="flex aspect-video w-full items-center justify-center rounded-xl bg-slate-100 text-slate-400"
          role="img"
          :aria-label="`No picture is available for ${exercise.name}`"
        >
          <UiIcon icon="exercise" size-class="h-10 w-10" />
        </div>
        <h2 class="mt-3 text-lg font-bold">{{ exercise.name }}</h2>
        <p class="mt-2 text-sm leading-6 text-slate-600">{{ exercise.description || 'Description not available.' }}</p>
        <RouterLink :to="`/exercise/${exercise.id}`" class="btn-secondary mt-4 w-full">
          See exercise
        </RouterLink>
      </article>
    </div>
  </section>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useExerciseStore } from '@/stores/exercises'
import { getYoutubeThumbnailUrl } from '@/services/youtubeEmbed'
import type { Exercise } from '@/types'
import UiIcon from '@/components/UiIcon.vue'

const exerciseStore = useExerciseStore()
const failedImageIds = ref(new Set<number>())

function catalogueImageUrl(exercise: Exercise): string | null {
  return exercise.demonstrationImageUrl || getYoutubeThumbnailUrl(exercise.demonstrationVideoUrl)
}

function markImageUnavailable(exerciseId: number) {
  failedImageIds.value = new Set(failedImageIds.value).add(exerciseId)
}

async function loadCatalogue() {
  try {
    await exerciseStore.load()
  } catch (error) {
    console.error('Exercise catalogue loading failed.', error)
  }
}

onMounted(loadCatalogue)
</script>
