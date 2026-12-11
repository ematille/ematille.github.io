// Cloudflare Worker entry: the vote counter for ematille.com.
import { handle } from './logic.js';
import { createD1Repo } from './d1-repo.js';

const FORTY_DAYS = 40 * 24 * 60 * 60 * 1000;
const deps = (env) => ({
  repo: createD1Repo(env.DB),
  secret: env.VOTE_SECRET,
  adminToken: env.ADMIN_TOKEN,
  allowedOrigins: String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
});

export default {
  fetch(request, env) {
    return handle(request, deps(env), new Date());
  },
  scheduled(event, env, ctx) {
    ctx.waitUntil(createD1Repo(env.DB).prune(Date.now() - FORTY_DAYS));
  },
};
