const schemaErrorCodes = new Set(['42703', '42P01', '42883', 'PGRST202', 'PGRST204', 'PGRST205'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function getErrorMessage(error: unknown, fallback: string): string {
  const record = isRecord(error) ? error : null
  const message = error instanceof Error
    ? error.message
    : typeof record?.message === 'string'
      ? record.message
      : ''

  if (!message) return fallback

  const code = typeof record?.code === 'string' ? record.code : ''
  if (schemaErrorCodes.has(code)) {
    return `The Supabase database may be missing required updates. Apply the pending SQL migrations and reload the app. Details: ${message}`
  }
  return message
}
