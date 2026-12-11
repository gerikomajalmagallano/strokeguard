<template>
  <div v-if="youtubeEmbedUrl" class="overflow-hidden rounded-2xl bg-slate-100">
    <iframe
      class="aspect-video w-full"
      :src="youtubeEmbedUrl"
      :title="`${exerciseName} demonstration video`"
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen
    ></iframe>
    <a
      class="block px-3 py-2 text-sm font-semibold text-blue-800 underline"
      :href="videoUrl || undefined"
      target="_blank"
      rel="noreferrer"
    >
      Watch on YouTube
    </a>
  </div>
  <div v-else-if="videoUrl && !videoError" class="overflow-hidden rounded-2xl bg-slate-100">
    <video
      class="aspect-video w-full object-contain"
      controls
      playsinline
      preload="metadata"
      :poster="imageUrl || undefined"
      :aria-label="`${exerciseName} demonstration video`"
      @error="videoError = true"
    >
      <source :src="videoUrl">
      Your browser does not support video playback.
    </video>
  </div>
  <img
    v-else-if="imageUrl && !imageError"
    :src="imageUrl"
    :alt="`${exerciseName} demonstration`"
    class="aspect-video w-full rounded-2xl bg-slate-100 object-contain"
    loading="lazy"
    @error="imageError = true"
  >
  <div
    v-else
    class="flex aspect-video flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center"
    role="img"
    :aria-label="`No verified demonstration media is available for ${exerciseName}`"
  >
    <span class="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-800">
      <UiIcon icon="exercise" size-class="h-6 w-6" />
    </span>
    <p class="font-semibold text-slate-700">Demonstration coming soon</p>
    <p class="text-sm text-slate-500">No verified picture or video is available for this exercise.</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import UiIcon from '@/components/UiIcon.vue'
import { getYoutubeEmbedUrl } from '@/services/youtubeEmbed'

const props = defineProps<{
  exerciseName: string
  imageUrl?: string | null
  videoUrl?: string | null
}>()
const youtubeEmbedUrl = computed(() => getYoutubeEmbedUrl(props.videoUrl))
const videoError = ref(false)
const imageError = ref(false)

watch(() => [props.imageUrl, props.videoUrl], () => {
  videoError.value = false
  imageError.value = false
})
</script>
