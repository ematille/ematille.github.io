// Repo backed by Cloudflare D1 (schema.sql). Same rules as memory-repo.js.
import { SUGGESTION_LIMIT } from './memory-repo.js';

export function createD1Repo(db) {
  return {
    async listIdeas() {
      const { results } = await db.prepare('SELECT id, name, color, votes FROM ideas WHERE active = 1 ORDER BY sort, id').all();
      return results;
    },
    async voteOnce(ideaId, hash, at) {
      const idea = await db.prepare('SELECT id FROM ideas WHERE id = ?1 AND active = 1').bind(ideaId).first();
      if (!idea) return { status: 'unknown' };
      const [ins, , sel] = await db.batch([
        db.prepare('INSERT INTO voters (hash, created_at) VALUES (?1, ?2) ON CONFLICT(hash) DO NOTHING').bind(hash, at),
        db.prepare('UPDATE ideas SET votes = votes + 1 WHERE id = ?1 AND changes() = 1').bind(ideaId),
        db.prepare('SELECT votes FROM ideas WHERE id = ?1').bind(ideaId),
      ]);
      const votes = sel.results[0].votes;
      return ins.meta.changes === 1 ? { status: 'ok', votes } : { status: 'duplicate', votes };
    },
    async addSuggestion(text, hash, at) {
      const row = await db.prepare('SELECT COUNT(*) AS n FROM suggestions WHERE hash = ?1').bind(hash).first();
      if (row.n >= SUGGESTION_LIMIT) return 'limited';
      await db.prepare('INSERT INTO suggestions (text, hash, created_at) VALUES (?1, ?2, ?3)').bind(text, hash, at).run();
      return 'ok';
    },
    async listSuggestions() {
      const { results } = await db.prepare('SELECT id, text, created_at FROM suggestions ORDER BY id DESC LIMIT 500').all();
      return results;
    },
    async prune(before) {
      await db.batch([
        db.prepare('DELETE FROM voters WHERE created_at < ?1').bind(before),
        db.prepare("UPDATE suggestions SET hash = '' WHERE created_at < ?1").bind(before),
      ]);
    },
  };
}
