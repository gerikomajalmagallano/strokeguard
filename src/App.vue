<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <header v-if="!route.meta.hideHeader" class="border-b border-slate-200 bg-white">
      <div class="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6">
        <div class="flex items-center justify-between gap-3">
          <RouterLink to="/dashboard" class="flex shrink-0 items-center gap-2 text-xl font-bold text-slate-900">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-800 text-white">
              <UiIcon icon="shield" />
            </span>
            StrokeGuard
          </RouterLink>
          <button type="button" class="btn-secondary shrink-0" @click="handleLogout">Log out</button>
        </div>
        <nav class="-mx-1 flex max-w-full items-center gap-1 overflow-x-auto px-1 pb-1 sm:flex-wrap" aria-label="Main navigation">
          <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="nav-link">
            <UiIcon :icon="item.icon" size-class="h-4 w-4 shrink-0" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </nav>
        <p v-if="logoutError" role="alert" class="text-sm text-red-700">{{ logoutError }}</p>
      </div>
    </header>
    <main class="mx-auto min-h-[calc(100vh-180px)] max-w-6xl px-4 py-6 sm:px-6 sm:py-8"><RouterView /></main>
    <p v-if="store.loadError" role="alert" class="mx-auto max-w-6xl px-4 pb-4 text-sm text-red-700 sm:px-6">{{ store.loadError }}</p>
    <footer class="border-t border-slate-200 bg-white">
      <div class="mx-auto max-w-6xl px-4 py-5 text-xs leading-5 text-slate-600 sm:px-6"><strong class="text-slate-800">Research prototype:</strong> StrokeGuard provides assessment-based decision support and exercise guidance. It does not diagnose stroke or replace professional medical advice.</div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import UiIcon from '@/components/UiIcon.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const store = useAppStore()
const logoutError = ref('')
const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: 'home' as const },
  { to: '/assessment', label: 'Assessment', icon: 'assessment' as const },
  { to: '/recommendations', label: 'Recommendations', icon: 'recommendations' as const },
  { to: '/exercises', label: 'Exercises', icon: 'exercise' as const },
  { to: '/history', label: 'History', icon: 'history' as const },
  { to: '/profile', label: 'My profile', icon: 'profile' as const }
]

watch(() => auth.profile?.id, () => { void store.refresh() }, { immediate: true })

async function handleLogout() {
  logoutError.value = ''
  try {
    await auth.signOut()
    await router.push('/login')
  } catch (error) {
    logoutError.value = error instanceof Error ? error.message : 'Logout could not be completed.'
  }
}
</script>
