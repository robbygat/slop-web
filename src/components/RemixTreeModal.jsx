import React, {useEffect, useState} from 'react';
import {Button, Loading, Modal, Notice} from './ui.jsx';
import {Icon} from './Icon.jsx';
import {supabase} from '../lib/supabase.js';
import {publicRead} from '../lib/public-read.js';
import {previewVideo, trustedMedia} from '../lib/contracts.js';
import {gamePath, navigate} from '../lib/router.js';
import {REMIX_MUTATORS, buildMutatorPrompt, savePendingRemix} from '../lib/remix-mutators.js';

const TREE_COLS = 'id,slug,name,description,thumb,play_count,qualified_play_count,remix_of,status,profiles(username),preview_video:game_preview_videos(video_path,poster_path,width,height,duration_ms)';

export default function RemixTreeModal({game, onClose}) {
  const [parent, setParent] = useState(null);
  const [forks, setForks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const lineageKeys = [...new Set([game.slug, game.remix_of].filter(Boolean))];
        const [parentRow, forkRows] = await Promise.all([
          game.remix_of
            ? publicRead(() => supabase.from('games').select(TREE_COLS).eq('slug', game.remix_of).eq('status', 'published').eq('media_delete_authorized', false).maybeSingle(), {retries: 1}).catch(() => null)
            : Promise.resolve(null),
          publicRead(() => supabase.from('games').select(TREE_COLS).in('remix_of', lineageKeys).eq('status', 'published').eq('media_delete_authorized', false).eq('has_slop_sdk', true).order('qualified_play_count', {ascending: false}).limit(16), {retries: 1}),
        ]);
        if (!alive) return;
        setParent(parentRow || null);
        setForks((forkRows || []).filter(row => row.slug !== game.slug));
      } catch (e) {
        if (alive) setError(e);
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, [game.slug, game.remix_of]);

  function launchMutator(mutator) {
    savePendingRemix({
      slug: game.slug,
      name: game.name,
      description: game.description || '',
      prompt: buildMutatorPrompt(game, mutator),
      mutatorId: mutator.id,
    });
    onClose?.();
    navigate('/create');
  }

  function openNode(target) {
    onClose?.();
    navigate(gamePath(target));
  }

  const renderNode = (item, roleLabel, isCurrent = false) => {
    const cover = previewVideo(item)?.poster || trustedMedia(item.thumb);
    return (
      <div key={item.slug} className={`remix-tree-node ${isCurrent ? 'is-current' : ''}`}>
        <span className="remix-node-cover">
          {cover ? <img src={cover} alt="" loading="lazy"/> : <Icon name="play" size={16}/>}
        </span>
        <div className="remix-node-body">
          <small>{roleLabel}</small>
          <strong>{item.name}</strong>
          {item.profiles?.username && <span>by @{item.profiles.username}</span>}
        </div>
        {!isCurrent && (
          <Button variant="small secondary" onClick={() => openNode(item)}>Play</Button>
        )}
      </div>
    );
  };

  return (
    <Modal title="Remix lineage" onClose={onClose} className="remix-tree-modal">
      <p className="remix-tree-intro">Trace how <strong>{game.name}</strong> evolved or fork your own mutated version in one click.</p>
      <Notice error={error}/>
      {loading ? (
        <Loading label="Loading remix tree…"/>
      ) : (
        <div className="remix-tree-stack">
          {parent && (
            <>
              {renderNode(parent, 'Original game')}
              <span className="remix-tree-connector" aria-hidden="true"/>
            </>
          )}
          {renderNode(game, parent ? 'Current remix' : 'Original game', true)}
          {forks.length > 0 && (
            <>
              <span className="remix-tree-connector" aria-hidden="true"/>
              <div className="remix-tree-forks">
                <h4>Community remixes ({forks.length})</h4>
                <div className="remix-tree-fork-grid">
                  {forks.map(fork => renderNode(fork, 'Remix'))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <div className="remix-mutator-section">
        <h4>Fork with an instant mutator</h4>
        <div className="remix-mutator-row">
          {REMIX_MUTATORS.map(mutator => (
            <button key={mutator.id} type="button" className="mutator-chip" onClick={() => launchMutator(mutator)}>
              <Icon name="remix" size={13}/>
              <span>{mutator.label}</span>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
