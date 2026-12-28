import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { handleApiRequest } from './backendApi.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function muhinziApiPlugin() {
  return {
    name: 'muhinzi-api-middleware',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api')) {
          next()
          return
        }
        handleApiRequest(req, res).then((handled) => {
          if (!handled) next()
        })
      })
    },
  }
}

export default defineConfig({
  root: path.resolve(__dirname, 'admin-dashboard'),
  publicDir: path.resolve(__dirname, 'admin-dashboard/public'),
  plugins: [react(), tailwindcss(), muhinziApiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
})
