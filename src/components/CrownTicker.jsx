import React, {useEffect, useState} from 'react';
import {Icon} from './Icon.jsx';
import {supabase} from '../lib/supabase.js';
import {loadDiscoveryPage} from '../lib/catalog.js';
import {publicRead} from '../lib/public-read.js';
import {gamePath} from '../lib/router.js';

export default function CrownTicker({onPlay}) {
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const page = await loadDiscoveryPage({order: 'popular', platform: 'all', limit: 12});
        const games = page.games || [];
        if (!games.length) return;
        const crowns = await publicRead(() => supabase.rpc('game_crowns', {p_games: games.map(g => g.slug)}), {timeoutMs: 6000}).catch(() => []);
        if (!alive || !Array.isArray(crowns)) return;
        const bySlug = new Map(games.map(g => [g.slug, g]));
        const entries = crowns
          .filter(row => row?.holder_username && Number.isSafeInteger(Number(row.score)) && Number(row.score) > 0 && bySlug.has(row.game_key))
          .map(row => ({
            slug: row.game_key,
            game: bySlug.get(row.game_key),
            holder: row.holder_username,
            score: Number(row.score),
            fresh: false,
          }));
        if (entries.length) setItems(entries);
      } catch {}
    }
    void load();

    // Listen for live new high-score events via Supabase Realtime if broadcast is active.
    let channel;
    try {
      channel = supabase.channel('slop-crown-ticker')
        .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'scores'}, () => {
          void load();
        })
        .subscribe();
    } catch {}

    return () => {
      alive = false;
      if (channel) { try { supabase.removeChannel(channel); } catch {} }
    };
  }, []);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => setIndex(v => (v + 1) % items.length), 5500);
    return () => clearInterval(timer);
  }, [items.length]);

  const active = items[index];
  if (!active) return null;

  const content = (
    <>
      <span className="crown-ticker-live" aria-hidden="true"/>
      <Icon name="crown" size={14}/>
      <span className="crown-ticker-text">
        <strong>@{active.holder}</strong> holds <b>{active.game.name}</b> · <em>{active.score.toLocaleString()}</em>
      </span>
      <span className="crown-ticker-cta">Steal it <Icon name="arrow" size={13}/></span>
    </>
  );

  return (
    <div className="crown-ticker" role="region" aria-label="Live crown holders">
      {onPlay ? (
        <button type="button" className="crown-ticker-link" onClick={() => onPlay(active.game)}>{content}</button>
      ) : (
        <a className="crown-ticker-link" href={gamePath(active.game)}>{content}</a>
      )}
    </div>
  );
}
