import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import apiPlugin from './server/vite-api-plugin.js'

export default defineConfig(({ mode }) => {
  // Las funciones de api/ leen sus claves de process.env (como en Vercel).
  // En local las cargamos del .env. Ojo: esto NO las manda al navegador;
  // al navegador solo llegan las que empiezan por VITE_.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))

  return {
    plugins: [react(), apiPlugin()],
  }
})
