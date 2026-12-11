import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { storage } from '@/services/storage'
import { getErrorMessage } from '@/services/errorMessage'
import { useAuthStore } from '@/stores/auth'
import type { AssessmentResult, ExerciseFeedback, ExerciseSession } from '@/types'

export const useAppStore = defineStore('app', () => {
  const auth = useAuthStore()
  const assessments = ref<AssessmentResult[]>([])
  const sessions = ref<ExerciseSession[]>([])
  const loadError = ref('')
  const latestAssessment = computed(() => assessments.value[0] ?? null)
  const completedCount = computed(() => assessments.value.length)

  async function refresh() {
    const patientId = auth.profile?.id
    const userId = auth.profile?.userId
    if (!patientId || !userId) {
      assessments.value = []
      sessions.value = []
      loadError.value = ''
      return
    }

    assessments.value = []
    sessions.value = []
    loadError.value = ''
    try {
      const [nextAssessments, nextSessions] = await Promise.all([
        storage.getAssessments(patientId),
        storage.getSessions(patientId)
      ])
      assessments.value = nextAssessments
      sessions.value = nextSessions
    } catch (error) {
      loadError.value = getErrorMessage(error, 'Patient records could not be loaded from Supabase.')
    }
  }

  async function saveAssessment(assessment: AssessmentResult) {
    await storage.saveAssessment(assessment)
    await refresh()
  }

  async function deleteAssessment(assessmentId: string) {
    await storage.deleteAssessmentHistory(assessmentId)
    assessments.value = assessments.value.filter(item => item.id !== assessmentId)
    sessions.value = sessions.value.filter(item => item.assessmentId !== assessmentId)
  }

  async function saveSession(session: ExerciseSession) {
    await storage.saveSession(session)
    await refresh()
  }

  async function saveRecommendationOutcome(input: {
    patientId: string
    assessmentId: string
    exerciseId: number
    outcomeStatus: 'completed' | 'skipped'
  }) {
    const session = await storage.saveRecommendationOutcome(input)
    const existingIndex = sessions.value.findIndex(item => item.id === session.id)
    if (existingIndex < 0) {
      sessions.value.unshift(session)
    } else {
      sessions.value[existingIndex] = session
    }
    return session
  }

  async function saveExerciseFeedback(input: {
    sessionId: string
    feedback: ExerciseFeedback
    notes: string
  }) {
    await storage.saveExerciseFeedback(input)
    const session = sessions.value.find(item => item.id === input.sessionId)
    if (session) {
      session.feedback = input.feedback
      session.notes = input.notes.trim() || undefined
    }
  }

  return {
    assessments,
    sessions,
    loadError,
    latestAssessment,
    completedCount,
    refresh,
    saveAssessment,
    deleteAssessment,
    saveSession,
    saveRecommendationOutcome,
    saveExerciseFeedback
  }
})
