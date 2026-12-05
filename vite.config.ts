import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({plugins:[react(),tailwind()],server:{allowedHosts:['6b4be9ae6f9081919ed0c18b9c144dcb--3000--preview.chatgpt.site']}})
