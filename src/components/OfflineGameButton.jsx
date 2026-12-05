import React, {useState} from 'react';
import {Icon} from './Icon.jsx';
import {downloadGameForOffline, formatBytes, removeOfflineGame, useOfflineVault} from '../lib/offline-vault.js';

export default function OfflineGameButton({game, compact = false, className = ''}) {
  const {items, slugs} = useOfflineVault();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!game?.slug || game.multiplayer_mode) return null;
  const saved = slugs.has(game.slug);
  const record = saved ? items.find(item => item.slug === game.slug) : null;

  async function toggle(event) {
    event?.stopPropagation?.();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (saved) await removeOfflineGame(game.slug);
      else await downloadGameForOffline(game);
    } catch (e) {
      setError(e?.message || 'Could not save offline');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`offline-save-btn ${saved ? 'is-saved' : ''} ${compact ? 'is-compact' : ''} ${className}`}
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${game.name} from offline library` : `Download ${game.name} for offline play`}
      title={error || (saved ? `Saved offline (${formatBytes(record?.bytes)}) · click to remove` : 'Download to play offline')}
    >
      <Icon name={saved ? 'check' : 'download'} size={compact ? 16 : 15}/>
      <span>{busy ? (saved ? 'Removing…' : 'Saving…') : saved ? (compact ? 'Saved' : `Saved · ${formatBytes(record?.bytes)}`) : (compact ? 'Offline' : 'Save offline')}</span>
    </button>
  );
}
