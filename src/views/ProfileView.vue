<template>
  <section class="mx-auto max-w-4xl space-y-6">
    <header>
      <p class="text-sm font-semibold uppercase tracking-wide text-blue-700">Patient information</p>
      <h1 class="mt-1 text-3xl font-bold">Your profile</h1>
      <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Manage your personal details and any health information you choose to share.</p>
    </header>

    <section class="card">
      <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div class="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-slate-500">
          <img
            v-if="photoSource && !photoLoadError"
            :src="photoSource"
            alt="Your profile photo"
            class="h-full w-full object-cover"
            @error="photoLoadError = true"
          >
          <svg v-else class="h-12 w-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-label="Default profile avatar" role="img">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
          </svg>
        </div>
        <div class="min-w-0 flex-1">
          <h2 class="text-lg font-bold">Profile photo</h2>
          <p class="mt-1 text-sm leading-5 text-slate-600">Choose a JPEG, PNG, or WebP image up to 5 MB.</p>
          <div class="mt-4 flex flex-wrap gap-2">
            <button type="button" class="btn-secondary" :disabled="photoSaving || saving" @click="photoInput?.click()">
              {{ photoFile ? 'Choose a different photo' : 'Choose photo' }}
            </button>
            <button v-if="photoFile" type="button" class="btn-primary" :disabled="photoSaving || saving" @click="savePhoto">
              {{ photoSaving ? 'Saving…' : 'Save photo' }}
            </button>
            <button v-if="photoFile" type="button" class="btn-secondary" :disabled="photoSaving || saving" @click="cancelPhotoChange">Cancel</button>
            <button v-else-if="auth.profile?.profilePhotoPath" type="button" class="btn-secondary text-red-700" :disabled="photoSaving || saving" @click="removePhoto">
              {{ photoSaving ? 'Removing…' : 'Remove photo' }}
            </button>
          </div>
          <input
            ref="photoInput"
            class="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            :disabled="photoSaving || saving"
            aria-label="Choose a profile photo"
            @change="handlePhotoChange"
          >
          <p v-if="photoMessage" role="status" class="mt-3 text-sm text-teal-800">{{ photoMessage }}</p>
          <p v-if="photoError" role="alert" class="mt-3 text-sm text-red-700">{{ photoError }}</p>
        </div>
      </div>
    </section>

    <form class="space-y-5" @submit.prevent="saveProfile">
      <section class="card space-y-5">
        <div class="flex items-start gap-3">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
            </svg>
          </span>
          <div>
            <h2 class="text-xl font-bold">Personal information</h2>
            <p class="mt-1 text-sm text-slate-600">Your age is calculated from your date of birth.</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label for="patient-name" class="label">Full name</label>
            <input id="patient-name" v-model="form.fullName" class="field" autocomplete="name" required>
          </div>
          <div>
            <label for="patient-dob" class="label">Date of birth <span class="font-normal text-slate-500">(optional)</span></label>
            <input id="patient-dob" v-model="form.dateOfBirth" type="date" :max="today" class="field" autocomplete="bday">
          </div>
          <div>
            <span class="label">Age</span>
            <div class="field flex min-h-11 items-center bg-slate-50 text-slate-700" aria-live="polite">
              {{ ageDisplay }}
            </div>
            <p class="mt-1 text-xs text-slate-500">{{ form.dateOfBirth ? 'Calculated from your date of birth.' : 'Add your date of birth to calculate your age.' }}</p>
          </div>
          <div>
            <label for="patient-sex" class="label">Sex</label>
            <select id="patient-sex" v-model="form.sex" class="field" required>
              <option disabled value="">Select</option>
              <option>Female</option>
              <option>Male</option>
              <option>Prefer not to say</option>
            </select>
          </div>
          <div>
            <label for="patient-phone" class="label">Contact number <span class="font-normal text-slate-500">(optional)</span></label>
            <input id="patient-phone" v-model="form.contactNumber" class="field" type="tel" autocomplete="tel">
          </div>
          <div class="sm:col-span-2">
            <label for="patient-address" class="label">Address <span class="font-normal text-slate-500">(optional)</span></label>
            <textarea id="patient-address" v-model="form.address" class="field" rows="2" autocomplete="street-address"></textarea>
          </div>
          <div class="sm:col-span-2">
            <span class="label">Account email</span>
            <p class="rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-700">{{ auth.profile?.email }}</p>
          </div>
        </div>
      </section>

      <section class="card space-y-5">
        <div class="flex items-start gap-3">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <div>
            <h2 class="text-xl font-bold">Medical history</h2>
            <p class="mt-1 text-sm leading-5 text-slate-600">Self-reported information. Optional details are not used to diagnose you or change exercise recommendations.</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="stroke-date" class="label">Date of stroke <span class="font-normal text-slate-500">(optional)</span></label>
            <input id="stroke-date" v-model="form.dateOfStroke" type="date" :max="today" class="field">
          </div>
          <div>
            <label for="stroke-type" class="label">Type of stroke <span class="font-normal text-slate-500">(optional)</span></label>
            <select id="stroke-type" v-model="form.strokeType" class="field">
              <option value="">Not provided</option>
              <option>Ischemic</option>
              <option>Hemorrhagic</option>
              <option>Unknown</option>
            </select>
          </div>
          <div>
            <label for="affected-side" class="label">Affected side <span class="font-normal text-slate-500">(optional)</span></label>
            <select id="affected-side" v-model="form.affectedSide" class="field">
              <option value="">Not provided</option>
              <option>Left</option>
              <option>Right</option>
              <option>Both</option>
              <option>Unknown</option>
            </select>
          </div>
          <div>
            <label for="medical-conditions" class="label">Existing medical conditions <span class="font-normal text-slate-500">(optional)</span></label>
            <textarea id="medical-conditions" v-model="form.medicalConditions" class="field" rows="3"></textarea>
          </div>
          <div>
            <label for="current-medications" class="label">Current medications <span class="font-normal text-slate-500">(optional)</span></label>
            <textarea id="current-medications" v-model="form.currentMedications" class="field" rows="3"></textarea>
          </div>
          <div>
            <label for="allergies" class="label">Allergies <span class="font-normal text-slate-500">(optional)</span></label>
            <textarea id="allergies" v-model="form.allergies" class="field" rows="3"></textarea>
          </div>
          <div class="sm:col-span-2">
            <label for="other-medical-information" class="label">Other relevant information <span class="font-normal text-slate-500">(optional)</span></label>
            <textarea id="other-medical-information" v-model="form.otherMedicalInformation" class="field" rows="3"></textarea>
          </div>
        </div>
      </section>

      <p v-if="saved" role="status" class="text-sm text-teal-800">Your information was saved.</p>
      <p v-if="error" role="alert" class="text-sm text-red-700">{{ error }}</p>
      <div class="flex flex-col-reverse justify-between gap-3 sm:flex-row">
        <RouterLink to="/dashboard" class="btn-secondary">Back to dashboard</RouterLink>
        <button class="btn-primary" type="submit" :disabled="saving || photoSaving">{{ saving ? 'Saving…' : 'Save information' }}</button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/services/errorMessage'
import { calculateAgeFromDateOfBirth, validateProfilePhoto } from '@/services/patientProfile'
import type { AffectedSide, PatientProfileUpdate, StrokeType } from '@/types/auth'

const auth = useAuthStore()
const form = reactive({
  fullName: auth.profile?.fullName ?? '',
  dateOfBirth: auth.profile?.dateOfBirth ?? '',
  sex: auth.profile?.sex ?? '',
  contactNumber: auth.profile?.contactNumber ?? '',
  address: auth.profile?.address ?? '',
  dateOfStroke: auth.profile?.dateOfStroke ?? '',
  strokeType: auth.profile?.strokeType ?? '',
  affectedSide: auth.profile?.affectedSide ?? '',
  medicalConditions: auth.profile?.medicalConditions ?? '',
  currentMedications: auth.profile?.currentMedications ?? '',
  allergies: auth.profile?.allergies ?? '',
  otherMedicalInformation: auth.profile?.otherMedicalInformation ?? ''
})
const saving = ref(false)
const saved = ref(false)
const error = ref('')
const photoInput = ref<HTMLInputElement | null>(null)
const photoFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const photoSaving = ref(false)
const photoMessage = ref('')
const photoError = ref('')
const photoLoadError = ref(false)
const now = new Date()
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const calculatedAge = computed(() => form.dateOfBirth
  ? calculateAgeFromDateOfBirth(form.dateOfBirth)
  : null)
const ageDisplay = computed(() => {
  if (form.dateOfBirth) return calculatedAge.value === null ? 'Check date of birth' : `${calculatedAge.value} years`
  return auth.profile?.age === null || auth.profile?.age === undefined
    ? 'Not available'
    : `${auth.profile.age} years`
})
const photoSource = computed(() => previewUrl.value ?? auth.profile?.profilePhotoUrl ?? null)

watch(photoSource, () => { photoLoadError.value = false })

function clearSelectedPhoto() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = null
  photoFile.value = null
  if (photoInput.value) photoInput.value.value = ''
}

function handlePhotoChange(event: Event) {
  photoError.value = ''
  photoMessage.value = ''
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const validationError = validateProfilePhoto(file)
  if (validationError) {
    photoError.value = validationError
    input.value = ''
    return
  }
  clearSelectedPhoto()
  photoFile.value = file
  previewUrl.value = URL.createObjectURL(file)
}

function getStrokeType(value: string): StrokeType | null {
  return value === 'Ischemic' || value === 'Hemorrhagic' || value === 'Unknown' ? value : null
}

function getAffectedSide(value: string): AffectedSide | null {
  return value === 'Left' || value === 'Right' || value === 'Both' || value === 'Unknown' ? value : null
}

function cancelPhotoChange() {
  clearSelectedPhoto()
  photoError.value = ''
  photoMessage.value = ''
}

async function savePhoto() {
  if (!photoFile.value) return
  photoSaving.value = true
  photoError.value = ''
  photoMessage.value = ''
  try {
    const result = await auth.updatePatientPhoto(photoFile.value)
    clearSelectedPhoto()
    photoMessage.value = result.cleanupWarning ?? 'Your profile photo was updated.'
  } catch (reason) {
    photoError.value = reason instanceof Error ? reason.message : 'The profile photo could not be saved.'
  } finally {
    photoSaving.value = false
  }
}

async function removePhoto() {
  photoSaving.value = true
  photoError.value = ''
  photoMessage.value = ''
  try {
    const result = await auth.updatePatientPhoto(null)
    photoMessage.value = result.cleanupWarning ?? 'Your profile photo was removed.'
  } catch (reason) {
    photoError.value = reason instanceof Error ? reason.message : 'The profile photo could not be removed.'
  } finally {
    photoSaving.value = false
  }
}

async function saveProfile() {
  saved.value = false
  error.value = ''
  const fullName = form.fullName.trim()
  if (!fullName) {
    error.value = 'Enter your full name.'
    return
  }
  if (!form.sex) {
    error.value = 'Select a sex or choose “Prefer not to say”.'
    return
  }
  if (form.dateOfBirth && calculatedAge.value === null) {
    error.value = 'Enter a valid date of birth that is not in the future.'
    return
  }
  const age = form.dateOfBirth
    ? calculatedAge.value
    : auth.profile?.age ?? null
  if (age === null || age < 1 || age > 120) {
    error.value = 'Age must be between 1 and 120. Add or check your date of birth.'
    return
  }
  if (form.dateOfStroke && form.dateOfStroke > today) {
    error.value = 'The date of stroke cannot be in the future.'
    return
  }

  saving.value = true
  try {
    const update: PatientProfileUpdate = {
      fullName,
      age,
      sex: form.sex,
      dateOfBirth: form.dateOfBirth || null,
      contactNumber: form.contactNumber,
      address: form.address,
      dateOfStroke: form.dateOfStroke || null,
      strokeType: getStrokeType(form.strokeType),
      affectedSide: getAffectedSide(form.affectedSide),
      medicalConditions: form.medicalConditions,
      currentMedications: form.currentMedications,
      allergies: form.allergies,
      otherMedicalInformation: form.otherMedicalInformation
    }
    await auth.updatePatientInfo(update)
    saved.value = true
  } catch (reason) {
    error.value = getErrorMessage(reason, 'Your information could not be saved.')
  } finally {
    saving.value = false
  }
}

onBeforeUnmount(clearSelectedPhoto)
</script>
