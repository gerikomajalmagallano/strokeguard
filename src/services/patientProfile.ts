export const maxProfilePhotoSizeBytes = 5 * 1024 * 1024

export const profilePhotoMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const

export function validateProfilePhoto(file: Pick<File, 'type' | 'size'>): string | null {
  if (!profilePhotoMimeTypes.some(type => type === file.type)) {
    return 'Choose a JPEG, PNG, or WebP image.'
  }
  if (file.size > maxProfilePhotoSizeBytes) {
    return 'Choose an image smaller than 5 MB.'
  }
  if (file.size === 0) {
    return 'The selected image is empty.'
  }
  return null
}

export function calculateAgeFromDateOfBirth(dateOfBirth: string, today = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const birthDate = new Date(Date.UTC(year, month - 1, day))
  if (
    birthDate.getUTCFullYear() !== year ||
    birthDate.getUTCMonth() !== month - 1 ||
    birthDate.getUTCDate() !== day
  ) return null

  const currentYear = today.getFullYear()
  const currentMonth = today.getMonth() + 1
  const currentDay = today.getDate()
  if (
    year > currentYear ||
    (year === currentYear && (month > currentMonth || (month === currentMonth && day > currentDay)))
  ) return null

  return currentYear - year - (
    currentMonth < month || (currentMonth === month && currentDay < day) ? 1 : 0
  )
}
