import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(),tailwind()],
  server: {host:'127.0.0.1',port:5187},
  build:{target:'es2022',assetsInlineLimit:128000000,chunkSizeWarningLimit:12000,cssCodeSplit:false,modulePreload:false}
})
