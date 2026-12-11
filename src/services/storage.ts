import type { AssessmentResult, Exercise, ExerciseFeedback, ExerciseSession } from '@/types'
import { evaluateAssessment } from '@/services/rulesEngine'
import { fetchExerciseCatalog } from '@/services/exerciseService'
import { isAssessmentAnswer } from '@/types'
import type { PatientProfileUpdate, ProfilePhotoUpdateResult, UserProfile } from '@/types/auth'
import { supabase, supabaseConfigured } from '@/services/supabase'
import { calculateAgeFromDateOfBirth, validateProfilePhoto } from '@/services/patientProfile'

const profilePhotoBucket = 'patient-profile-photos'
const patientProfileFields = [
  'id',
  'full_name',
  'age',
  'sex',
  'date_of_birth',
  'contact_number',
  'address',
  'date_of_stroke',
  'stroke_type',
  'affected_side',
  'medical_conditions',
  'current_medications',
  'allergies',
  'other_medical_information',
  'profile_photo_path'
].join(', ')

function requireOnlineSupabase() {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add the project URL and publishable/anon key.')
  }
  if (!navigator.onLine) {
    throw new Error('An internet connection is required to load or save patient records.')
  }
  return supabase
}

function nullableText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

async function getProfilePhotoUrl(path: string | null): Promise<string | null> {
  if (!path) return null
  const client = requireOnlineSupabase()
  const { data, error } = await client.storage.from(profilePhotoBucket).createSignedUrl(path, 60 * 60)
  if (error) throw error
  return data.signedUrl
}

async function profileFromDatabaseRow(row: any, userId: string, email: string): Promise<UserProfile> {
  const profilePhotoPath = nullableText(row.profile_photo_path)
  return {
    id: row.id,
    userId,
    fullName: row.full_name,
    email,
    age: typeof row.age === 'number' ? row.age : null,
    sex: row.sex,
    onboardingComplete: true,
    dateOfBirth: nullableText(row.date_of_birth),
    contactNumber: nullableText(row.contact_number),
    address: nullableText(row.address),
    dateOfStroke: nullableText(row.date_of_stroke),
    strokeType: row.stroke_type ?? null,
    affectedSide: row.affected_side ?? null,
    medicalConditions: nullableText(row.medical_conditions),
    currentMedications: nullableText(row.current_medications),
    allergies: nullableText(row.allergies),
    otherMedicalInformation: nullableText(row.other_medical_information),
    profilePhotoPath,
    profilePhotoUrl: await getProfilePhotoUrl(profilePhotoPath)
  }
}

function fromDatabaseRow(row: any, exerciseCatalog: Exercise[]): AssessmentResult {
  const functional = Array.isArray(row.functional_assessments) ? row.functional_assessments[0] : row.functional_assessments
  const input = {
    findings: {
      legMovement: isAssessmentAnswer('legMovement', functional?.leg_movement) ? functional.leg_movement : null,
      standing: isAssessmentAnswer('standing', functional?.standing) ? functional.standing : null,
      walking: isAssessmentAnswer('walking', functional?.walking) ? functional.walking : null,
      sittingToStanding: isAssessmentAnswer('sittingToStanding', functional?.sitting_to_standing) ? functional.sitting_to_standing : null
    },
    additionalNotes: functional?.additional_notes || functional?.notes || row.notes || ''
  }
  const evaluation = evaluateAssessment(input, exerciseCatalog)
  return {
    id: row.id,
    patientId: row.patient_id,
    date: row.assessment_date,
    input,
    recommendations: evaluation.recommendations
  }
}

function exerciseSessionFromDatabaseRow(row: any): ExerciseSession {
  if (row.outcome_status !== 'completed' && row.outcome_status !== 'skipped') {
    throw new Error('Supabase returned an unsupported exercise outcome status.')
  }
  return {
    id: row.id,
    patientId: row.patient_id,
    assessmentId: row.assessment_id ?? 'standalone',
    exerciseId: row.exercise_id,
    exerciseName: row.exercise_name,
    completedAt: row.completed_at ?? null,
    recordedAt: row.recorded_at ?? row.completed_at,
    recommendationSessionId: row.recommendation_session_id ?? null,
    outcomeStatus: row.outcome_status,
    feedback: row.feedback ?? undefined,
    notes: row.notes ?? undefined
  }
}

export const storage = {
  async getAssessments(patientId: string): Promise<AssessmentResult[]> {
    const client = requireOnlineSupabase()
    const [{ data, error }, exerciseCatalog] = await Promise.all([
      client
        .from('assessments')
        .select('*, functional_assessments(*)')
        .eq('patient_id', patientId)
        .order('assessment_date', { ascending: false }),
      fetchExerciseCatalog()
    ])
    if (error) throw error
    return (data ?? []).map(row => fromDatabaseRow(row, exerciseCatalog))
  },

  async saveAssessment(assessment: AssessmentResult): Promise<void> {
    const client = requireOnlineSupabase()
    const { error } = await client.rpc('save_assessment', { assessment })
    if (error) throw error
  },

  async deleteAssessmentHistory(assessmentId: string): Promise<void> {
    const client = requireOnlineSupabase()
    const { error } = await client.rpc('delete_assessment_history', {
      p_assessment_id: assessmentId
    })
    if (error) throw error
  },

  async getSessions(patientId: string): Promise<ExerciseSession[]> {
    const client = requireOnlineSupabase()
    const { data, error } = await client
      .from('exercise_sessions')
      .select('id, patient_id, assessment_id, exercise_id, exercise_name, completed_at, recorded_at, recommendation_session_id, outcome_status, feedback, notes')
      .eq('patient_id', patientId)
      .order('recorded_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map(exerciseSessionFromDatabaseRow)
  },

  async saveSession(session: ExerciseSession): Promise<void> {
    const client = requireOnlineSupabase()
    const { error } = await client.from('exercise_sessions').insert({
      id: session.id,
      patient_id: session.patientId,
      assessment_id: session.assessmentId === 'standalone' ? null : session.assessmentId,
      exercise_id: session.exerciseId,
      exercise_name: session.exerciseName,
      completed_at: session.completedAt,
      recorded_at: session.recordedAt ?? session.completedAt ?? new Date().toISOString(),
      outcome_status: session.outcomeStatus ?? 'completed',
      recommendation_session_id: session.recommendationSessionId ?? null,
      feedback: session.feedback ?? null,
      notes: session.notes ?? null
    })
    if (error) throw error
  },

  async saveRecommendationOutcome(input: {
    patientId: string
    assessmentId: string
    exerciseId: number
    outcomeStatus: 'completed' | 'skipped'
  }): Promise<ExerciseSession> {
    const client = requireOnlineSupabase()
    const { data: sessionId, error: saveError } = await client.rpc('save_recommendation_exercise_outcome', {
      p_patient_id: input.patientId,
      p_assessment_id: input.assessmentId,
      p_exercise_id: input.exerciseId,
      p_outcome_status: input.outcomeStatus
    })
    if (saveError) throw saveError
    if (typeof sessionId !== 'string') {
      throw new Error('Supabase returned an invalid exercise outcome record ID.')
    }

    const { data, error } = await client
      .from('exercise_sessions')
      .select('id, patient_id, assessment_id, exercise_id, exercise_name, completed_at, recorded_at, recommendation_session_id, outcome_status, feedback, notes')
      .eq('id', sessionId)
      .single()
    if (error) throw error
    return exerciseSessionFromDatabaseRow(data)
  },

  async saveExerciseFeedback(input: {
    sessionId: string
    feedback: ExerciseFeedback
    notes: string
  }): Promise<void> {
    const client = requireOnlineSupabase()
    const { error } = await client.rpc('save_exercise_session_feedback', {
      p_exercise_session_id: input.sessionId,
      p_feedback: input.feedback,
      p_notes: input.notes.trim() || null
    })
    if (error) throw error
  },

  async updatePatientInfo(user: UserProfile, patient: PatientProfileUpdate): Promise<UserProfile> {
    const client = requireOnlineSupabase()
    const dateOfBirth = Object.prototype.hasOwnProperty.call(patient, 'dateOfBirth')
      ? patient.dateOfBirth || null
      : user.dateOfBirth ?? null
    const age = dateOfBirth
      ? calculateAgeFromDateOfBirth(dateOfBirth)
      : patient.age
    if (age === null || age < 1 || age > 120) {
      throw new Error('Age must be between 1 and 120. Check the date of birth and try again.')
    }

    const getValue = <Key extends keyof PatientProfileUpdate>(
      key: Key,
      existing: UserProfile[Key]
    ): PatientProfileUpdate[Key] | UserProfile[Key] => (
      Object.prototype.hasOwnProperty.call(patient, key) ? patient[key] : existing
    )
    const patientValues = {
      user_id: user.userId,
      full_name: patient.fullName.trim(),
      age,
      sex: patient.sex,
      date_of_birth: dateOfBirth,
      contact_number: nullableText(getValue('contactNumber', user.contactNumber ?? null)),
      address: nullableText(getValue('address', user.address ?? null)),
      date_of_stroke: getValue('dateOfStroke', user.dateOfStroke ?? null) || null,
      stroke_type: getValue('strokeType', user.strokeType ?? null) || null,
      affected_side: getValue('affectedSide', user.affectedSide ?? null) || null,
      medical_conditions: nullableText(getValue('medicalConditions', user.medicalConditions ?? null)),
      current_medications: nullableText(getValue('currentMedications', user.currentMedications ?? null)),
      allergies: nullableText(getValue('allergies', user.allergies ?? null)),
      other_medical_information: nullableText(getValue('otherMedicalInformation', user.otherMedicalInformation ?? null)),
      profile_photo_path: user.profilePhotoPath ?? null
    }
    const { data, error } = user.id
      ? await client
        .from('patients')
        .update(patientValues)
        .eq('id', user.id)
        .eq('user_id', user.userId)
        .select(patientProfileFields)
        .single()
      : await client
        .from('patients')
        .insert(patientValues)
        .select(patientProfileFields)
        .single()
    if (error) throw error
    return profileFromDatabaseRow(data, user.userId, user.email)
  },

  async updatePatientPhoto(user: UserProfile, photo: File | null): Promise<ProfilePhotoUpdateResult> {
    const client = requireOnlineSupabase()
    if (!user.id) throw new Error('Complete your basic profile before adding a photo.')
    const validationError = photo ? validateProfilePhoto(photo) : null
    if (validationError) throw new Error(validationError)

    const bucket = client.storage.from(profilePhotoBucket)
    const previousPath = user.profilePhotoPath ?? null
    let nextPath: string | null = null
    let nextUrl: string | null = null

    if (photo) {
      const extensionByMimeType: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'
      }
      const extension = extensionByMimeType[photo.type]
      if (!extension) throw new Error('Choose a JPEG, PNG, or WebP image.')
      nextPath = `${user.userId}/${crypto.randomUUID()}.${extension}`
      const { error: uploadError } = await bucket.upload(nextPath, photo, {
        cacheControl: '3600',
        contentType: photo.type,
        upsert: false
      })
      if (uploadError) throw uploadError

      const { data: signedUrlData, error: signedUrlError } = await bucket.createSignedUrl(nextPath, 60 * 60)
      if (signedUrlError) {
        const { error: cleanupError } = await bucket.remove([nextPath])
        if (cleanupError) {
          throw new Error(`${signedUrlError.message} The uploaded photo could not be cleaned up: ${cleanupError.message}`)
        }
        throw signedUrlError
      }
      nextUrl = signedUrlData.signedUrl
    }

    const { error: updateError } = await client
      .from('patients')
      .update({ profile_photo_path: nextPath })
      .eq('id', user.id)
      .eq('user_id', user.userId)
      .select('id')
      .single()
    if (updateError) {
      if (nextPath) {
        const { error: cleanupError } = await bucket.remove([nextPath])
        if (cleanupError) {
          throw new Error(`${updateError.message} The uploaded photo could not be cleaned up: ${cleanupError.message}`)
        }
      }
      throw updateError
    }

    const profile: UserProfile = {
      ...user,
      profilePhotoPath: nextPath,
      profilePhotoUrl: nextUrl
    }
    if (previousPath && previousPath !== nextPath) {
      const { error: removeError } = await bucket.remove([previousPath])
      if (removeError) {
        return {
          profile,
          cleanupWarning: 'Your photo was updated, but the previous file could not be removed.'
        }
      }
    }
    return { profile }
  },

  async getPatient(userId: string, email: string): Promise<UserProfile> {
    const client = requireOnlineSupabase()
    const { data, error } = await client.from('patients')
      .select(patientProfileFields)
      .eq('user_id', userId)
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return { id: '', userId, fullName: '', email, age: null, sex: '', onboardingComplete: false }
    }
    return profileFromDatabaseRow(data, userId, email)
  }
}
