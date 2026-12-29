import { handle, type Env } from "./handler";

/**
 * Cloudflare Workers entry point. Deploy with `npx wrangler deploy` and set
 * the key with `npx wrangler secret put COHERE_API_KEY`; see the README.
 */
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, env);
  },
};
