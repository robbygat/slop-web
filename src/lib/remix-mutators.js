export const REMIX_MUTATORS = Object.freeze([
  {
    id: 'chaos-speed',
    label: '2× Chaos Speed',
    short: '2× Speed',
    twist: 'Double the base speed, tighten reaction windows, add speed lines and an escalating fever combo multiplier.',
  },
  {
    id: 'low-gravity',
    label: 'Low Gravity',
    short: 'Low Gravity',
    twist: 'Give the world moon-like low gravity with floaty arcs, mid-air boosts, and higher vertical sightlines.',
  },
  {
    id: 'neon-night',
    label: 'Neon Night Mode',
    short: 'Neon Night',
    twist: 'Transform the palette into a deep midnight neon world with glowing trails, pulsing highlights, and electric impacts.',
  },
  {
    id: 'reverse-controls',
    label: 'Mirror Flip',
    short: 'Mirror Flip',
    twist: 'Flip the world orientation and steering polarity with crisp visual telegraphing and bonus points for clean streaks.',
  },
]);

export function buildMutatorPrompt(game, mutator) {
  const name = String(game?.name || 'this game').trim();
  const desc = game?.description ? ` (${String(game.description).trim().slice(0, 160)})` : '';
  return `Remix "${name}"${desc} with the "${mutator.label}" mutator: ${mutator.twist}`;
}

export const PENDING_REMIX_KEY = 'slop.remix-target.v1';

export function savePendingRemix({slug, name, description, prompt, mutatorId = null}) {
  try {
    sessionStorage.setItem(PENDING_REMIX_KEY, JSON.stringify({
      slug: slug || null,
      name: name || '',
      description: description || '',
      prompt: prompt || '',
      mutatorId,
      at: Date.now(),
    }));
    if (prompt) sessionStorage.setItem('slop.remix-idea.v1', prompt);
  } catch {}
}

export function consumePendingRemix() {
  try {
    const raw = sessionStorage.getItem(PENDING_REMIX_KEY);
    if (raw) {
      sessionStorage.removeItem(PENDING_REMIX_KEY);
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
    const legacy = sessionStorage.getItem('slop.remix-idea.v1');
    if (legacy) {
      sessionStorage.removeItem('slop.remix-idea.v1');
      return {slug: null, name: '', description: '', prompt: legacy, mutatorId: null};
    }
  } catch {}
  return null;
}
