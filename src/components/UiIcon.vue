<template>
  <svg
    :class="sizeClass"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path v-for="(path, index) in iconPaths[icon]" :key="index" :d="path" />
  </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  icon: 'shield' | 'home' | 'assessment' | 'recommendations' | 'exercise' | 'history' | 'profile' | 'calendar' | 'check' | 'arrow' | 'leg' | 'standing' | 'walking' | 'transfer' | 'play' | 'pause' | 'stop'
  sizeClass?: string
}>(), {
  sizeClass: 'h-5 w-5'
})

const iconPaths = {
  shield: ['M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3Z', 'm9 12 2 2 4-4'],
  home: ['m3 10 9-7 9 7', 'M5 9v11h14V9', 'M9 20v-6h6v6'],
  assessment: ['M8 4H6a2 2 0 0 0-2 2v14h16V6a2 2 0 0 0-2-2h-2', 'M9 3h6v4H9z', 'm8 13 2 2 5-5'],
  recommendations: ['m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z', 'm19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z', 'm5 3 .7 1.3L7 5l-1.3.7L5 7l-.7-1.3L3 5l1.3-.7L5 3Z'],
  exercise: ['M6.5 6.5h11', 'M6.5 17.5h11', 'M4 4v16', 'M20 4v16', 'M2 8v8', 'M22 8v8'],
  history: ['M3 12a9 9 0 1 0 2.6-6.4L3 8', 'M3 3v5h5', 'M12 7v5l3 2'],
  profile: ['M20 21a8 8 0 0 0-16 0', 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
  calendar: ['M8 3v4', 'M16 3v4', 'M4 9h16', 'M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z', 'M8 13h3', 'M8 17h3'],
  check: ['m5 12 4 4L19 6'],
  arrow: ['M5 12h14', 'm13 6 6 6-6 6'],
  play: ['M8 5v14l11-7-11-7Z'],
  pause: ['M8 5h3v14H8z', 'M15 5h3v14h-3z'],
  stop: ['M6 6h12v12H6z'],
  leg: ['M9 3v7l3 3-2 8', 'M15 3v7l-3 3 2 8'],
  standing: ['M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', 'M12 7v7', 'm12 9-4 3', 'm12 9 4 3', 'm12 14-3 7', 'm12 14 3 7'],
  walking: ['M15 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', 'm14 7-3 5 4 2 3-3', 'm11 12-4 2-2 5', 'm15 14-1 7', 'm14 8 4 2'],
  transfer: ['M5 4v9h10', 'M5 13v7', 'M15 13v4h4', 'M13 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', 'm13 7-2 4 4 2']
} as const
</script>
