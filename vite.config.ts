import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// Set VITE_BASE="/<repo-name>/" before `npm run build` for GitHub Pages
// deploys at https://<user>.github.io/<repo-name>/ .  Defaults to "/".
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/',
})
