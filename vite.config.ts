import path from "path"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/canteen": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/items": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/orders": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/reports": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/auditlogs": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
      "/import": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
  },
})
