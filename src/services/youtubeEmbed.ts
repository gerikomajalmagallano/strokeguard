const youtubeHosts = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be'
])

const videoIdPattern = /^[A-Za-z0-9_-]{11}$/

function getYoutubeVideoId(videoUrl: string | null | undefined): string | null {
  if (!videoUrl) return null

  let url: URL
  try {
    url = new URL(videoUrl)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || !youtubeHosts.has(url.hostname.toLowerCase())) return null

  let videoId: string | null = null
  if (url.hostname.toLowerCase() === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0] ?? null
  } else if (url.pathname === '/watch') {
    videoId = url.searchParams.get('v')
  } else {
    videoId = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)\/?$/)?.[1] ?? null
  }

  return videoId && videoIdPattern.test(videoId) ? videoId : null
}

export function getYoutubeEmbedUrl(videoUrl: string | null | undefined): string | null {
  const videoId = getYoutubeVideoId(videoUrl)
  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null
}

export function getYoutubeThumbnailUrl(videoUrl: string | null | undefined): string | null {
  const videoId = getYoutubeVideoId(videoUrl)
  return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null
}
