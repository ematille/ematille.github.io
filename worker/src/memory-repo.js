// In-memory Repo with the same rules as d1-repo.js. Used by the tests.
export const SUGGESTION_LIMIT = 10;

export function createMemoryRepo(ideas) {
  const rows = ideas.map((i) => ({ id: i.id, name: i.name, color: i.color, sort: i.sort || 0, active: i.active !== false, votes: 0 }));
  const voters = new Map(); // hash -> created_at
  const suggestions = []; // {id, text, hash, created_at}

  return {
    async listIdeas() {
      return rows.filter((r) => r.active).sort((a, b) => a.sort - b.sort).map(({ id, name, color, votes }) => ({ id, name, color, votes }));
    },
    async voteOnce(ideaId, hash, at) {
      const idea = rows.find((r) => r.id === ideaId && r.active);
      if (!idea) return { status: 'unknown' };
      if (voters.has(hash)) return { status: 'duplicate', votes: idea.votes };
      voters.set(hash, at);
      idea.votes += 1;
      return { status: 'ok', votes: idea.votes };
    },
    async addSuggestion(text, hash, at) {
      if (suggestions.filter((s) => s.hash === hash).length >= SUGGESTION_LIMIT) return 'limited';
      suggestions.push({ id: suggestions.length + 1, text, hash, created_at: at });
      return 'ok';
    },
    async listSuggestions() {
      return suggestions.slice().reverse().map(({ id, text, created_at }) => ({ id, text, created_at }));
    },
    async prune(before) {
      for (const [h, at] of voters) if (at < before) voters.delete(h);
      for (const s of suggestions) if (s.created_at < before) s.hash = '';
    },
  };
}
