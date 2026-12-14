import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import mkcert from "vite-plugin-mkcert";

export default defineConfig({
  plugins: [
    react(),
    mkcert({
      hosts: [
        "localhost",
        "127.0.0.1",
        "172.20.10.2",
      ],
    }),
  ],

  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,

    proxy: {
      "/api": {
        target: "http://127.0.0.1:5251",
        changeOrigin: true,
      },

      "/hubs": {
        target: "http://127.0.0.1:5251",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});