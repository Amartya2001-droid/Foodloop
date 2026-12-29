import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { nodeHandler } from "./server/node-adapter";

/**
 * In `npm run dev`, serve the AI proxy at /api/ai using COHERE_API_KEY from
 * .env.local (or the shell). The key stays in the Node process and is never
 * bundled: only VITE_-prefixed variables reach the browser.
 */
function aiProxy(env: Record<string, string>): Plugin {
  return {
    name: "foodloop-ai-proxy",
    configureServer(server) {
      server.middlewares.use("/api/ai", (req, res) => {
        void nodeHandler(req, res, {
          COHERE_API_KEY: env.COHERE_API_KEY,
          COHERE_CHAT_MODEL: env.COHERE_CHAT_MODEL,
          COHERE_RERANK_MODEL: env.COHERE_RERANK_MODEL,
        });
      });
    },
  };
}

// BASE_PATH lets the same build run at the domain root or under a
// GitHub Pages project path such as /Foodloop/.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    base: process.env.BASE_PATH ?? "/",
    plugins: [react(), aiProxy(env)],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
  };
});
