import React from 'react';
import {loadGame} from '../lib/catalog.js';
import {gameEntry, previewVideo} from '../lib/contracts.js';
import {canonicalGameUrl} from '../lib/game-links.js';
import {Loading, Notice, useAsync} from '../components/ui.jsx';
import {GamePlayer} from '../components/GamePlayer.jsx';
import SlopMark from '../components/SlopMark.jsx';

export default function Embed({params}) {
  const slug = params?.get('game') || '';
  const state = useAsync(() => slug ? loadGame(slug) : Promise.reject(new Error('Missing game link.')), [slug]);
  const game = state.data;

  return (
    <div className="embed-shell">
      {state.loading ? (
        <Loading label="Loading game…"/>
      ) : state.error || !game ? (
        <div className="embed-error">
          <Notice error={state.error || new Error('Game unavailable.')} onRetry={state.refresh}/>
        </div>
      ) : (
        <>
          <div className="embed-stage">
            <GamePlayer game={game} url={gameEntry(game)} title={game.name} previewVideo={previewVideo(game)} requireInteraction={false} theater/>
          </div>
          <a className="embed-badge" href={canonicalGameUrl(game)} target="_blank" rel="noopener noreferrer">
            <SlopMark/>
            <span>Play on Slop</span>
          </a>
        </>
      )}
    </div>
  );
}
