export type StrokeType = 'Ischemic' | 'Hemorrhagic' | 'Unknown'
export type AffectedSide = 'Left' | 'Right' | 'Both' | 'Unknown'

export interface UserProfile {
  id: string
  userId: string
  fullName: string
  email: string
  age: number | null
  sex: string
  onboardingComplete: boolean
  dateOfBirth?: string | null
  contactNumber?: string | null
  address?: string | null
  dateOfStroke?: string | null
  strokeType?: StrokeType | null
  affectedSide?: AffectedSide | null
  medicalConditions?: string | null
  currentMedications?: string | null
  allergies?: string | null
  otherMedicalInformation?: string | null
  profilePhotoPath?: string | null
  profilePhotoUrl?: string | null
}

export interface PatientProfileUpdate {
  fullName: string
  age: number
  sex: string
  dateOfBirth?: string | null
  contactNumber?: string
  address?: string
  dateOfStroke?: string | null
  strokeType?: StrokeType | null
  affectedSide?: AffectedSide | null
  medicalConditions?: string
  currentMedications?: string
  allergies?: string
  otherMedicalInformation?: string
}

export interface ProfilePhotoUpdateResult {
  profile: UserProfile
  cleanupWarning?: string
}

export interface AuthFormState {
  fullName: string
  email: string
  password: string
  confirmPassword: string
}
