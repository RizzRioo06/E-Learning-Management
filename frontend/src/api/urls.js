/** Resolve the API once; deployed bundles must never fall back to a visitor's localhost. */
export function resolveApiBaseUrl(configured, development = false) {
  const value = configured?.trim() || (development ? 'http://localhost:8080/api' : '')
  if (!value) throw new Error('Set VITE_API_BASE_URL to your public backend URL ending in /api before building.')
  let url
  try { url = new URL(value) } catch { throw new Error('VITE_API_BASE_URL must be an absolute HTTP(S) URL ending in /api.') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash
      || !url.pathname.replace(/\/+$/, '').endsWith('/api')) {
    throw new Error('VITE_API_BASE_URL must be an HTTP(S) URL ending in /api, without credentials, query parameters, or a fragment.')
  }
  return url.href.replace(/\/+$/, '')
}

export function courseFileUrl(apiBaseUrl, filePath) {
  const parts = typeof filePath === 'string' ? filePath.split('/') : []
  if (parts.length < 2 || parts.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) {
    throw new Error('Expected a relative course file path such as reading/lesson.pdf.')
  }
  return `${resolveApiBaseUrl(apiBaseUrl)}/course-contents/files/${parts.map(encodeURIComponent).join('/')}`
}
