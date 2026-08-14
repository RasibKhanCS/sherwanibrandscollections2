import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { devApiPlugin } from './backend/dev-api.mjs'

export default defineConfig({
  base: './',
  plugins: [devApiPlugin(), react()],
})
