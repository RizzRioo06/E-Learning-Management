import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'
import react from '@vitejs/plugin-react'
import { resolveApiBaseUrl } from './src/api/urls.js'

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    // Catch missing deployment settings during both Docker and direct Vite builds.
    resolveApiBaseUrl(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE_URL)
  }
  return { plugins: [react()] }
})
