import React, {useEffect, useState} from 'react';
import {Button, Notice} from './ui.jsx';
import {Icon} from './Icon.jsx';
import {loadDiscoveryPage} from '../lib/catalog.js';
import {clearOfflineVault, downloadOfflinePack, formatBytes, removeOfflineGame, useOfflineVault} from '../lib/offline-vault.js';
import {listOfflineScores, subscribeOfflineScores} from '../lib/offline-scores.js';
import {useInstallPrompt, useOnlineStatus} from '../lib/pwa.js';
import {gamePath} from '../lib/router.js';

export default function OfflineLibraryPanel({onPlay, compact = false}) {
  const {items, count, totalBytes} = useOfflineVault();
  const online = useOnlineStatus();
  const pwa = useInstallPrompt();
  const [packProgress, setPackProgress] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(null);
  const [queuedScores, setQueuedScores] = useState(() => listOfflineScores().length);

  useEffect(() => subscribeOfflineScores(() => setQueuedScores(listOfflineScores().length)), []);

  async function downloadTopTen() {
    if (packProgress || !online) return;
    setError(null);
    setStatus('');
    setPackProgress({done: 0, total: 10, current: 'Loading top games…'});
    try {
      const page = await loadDiscoveryPage({order: 'popular', platform: 'all', limit: 24});
      const result = await downloadOfflinePack(page.games || [], {
        count: 10,
        onProgress: p => setPackProgress(p),
      });
      setStatus(result.saved > 0
        ? `Saved ${result.saved} ${result.saved === 1 ? 'game' : 'games'} for offline play.`
        : 'Top 10 popular games are already saved on this device.');
    } catch (e) {
      setError(e);
    } finally {
      setPackProgress(null);
    }
  }

  async function installWebApp() {
    const res = await pwa.install();
    if (res?.outcome === 'accepted') setStatus('Slop installed on your device.');
  }

  return (
    <section className={`offline-vault-panel ${compact ? 'is-compact' : ''}`} aria-labelledby="offline-vault-heading">
      <div className="offline-vault-head">
        <div>
          <h2 id="offline-vault-heading">Play offline anywhere</h2>
          <p>Download games directly to this device for flights, subways, and zero-signal sessions. Offline scores sync automatically when you reconnect.</p>
        </div>
        <div className="offline-vault-stats">
          <span><strong>{count}</strong> saved</span>
          <span><strong>{formatBytes(totalBytes)}</strong> stored</span>
          {queuedScores > 0 && <span className="offline-queued-pill"><strong>{queuedScores}</strong> pending sync</span>}
        </div>
      </div>

      <div className="offline-vault-actions">
        <Button onClick={downloadTopTen} disabled={!online || !!packProgress} icon="download">
          {packProgress ? `Saving ${packProgress.done}/${packProgress.total}…` : 'Download Top 10 for Offline'}
        </Button>
        {pwa.available && (
          <Button variant="secondary" onClick={installWebApp} icon="plus">Install Slop Web App</Button>
        )}
        {count > 0 && (
          <button type="button" className="offline-clear-btn" onClick={() => { void clearOfflineVault(); setStatus('Offline library cleared.'); }}>
            Clear storage
          </button>
        )}
      </div>

      {packProgress && (
        <div className="offline-pack-progress" role="status">
          <progress value={packProgress.done} max={Math.max(1, packProgress.total)}/>
          <span>{packProgress.current} ({packProgress.done}/{packProgress.total})</span>
        </div>
      )}
      {status && <p className="success" role="status">{status}</p>}
      <Notice error={error}/>

      {items.length > 0 ? (
        <div className="offline-saved-grid">
          {items.map(item => (
            <article className="offline-saved-card" key={item.slug}>
              <div className="offline-saved-cover">
                {(item.coverDataUrl || item.thumb) ? (
                  <img src={item.coverDataUrl || item.thumb} alt="" loading="lazy"/>
                ) : (
                  <span className="offline-saved-fallback"><Icon name="play" size={22}/></span>
                )}
              </div>
              <div className="offline-saved-meta">
                <strong>{item.name}</strong>
                <span>{formatBytes(item.bytes)} · Ready offline</span>
              </div>
              <div className="offline-saved-controls">
                {onPlay ? (
                  <button type="button" className="offline-play-pill" onClick={() => onPlay(item)}>
                    <Icon name="play" fill="currentColor" size={13}/>Play
                  </button>
                ) : (
                  <a className="offline-play-pill" href={gamePath(item)}>
                    <Icon name="play" fill="currentColor" size={13}/>Play
                  </a>
                )}
                <button type="button" className="offline-remove-btn" onClick={() => void removeOfflineGame(item.slug)} aria-label={`Remove ${item.name} from offline storage`}>
                  <Icon name="close" size={14}/>
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="offline-empty-note">No games downloaded yet. Tap <strong>Download Top 10 for Offline</strong> or save any individual game while playing.</p>
      )}
    </section>
  );
}
