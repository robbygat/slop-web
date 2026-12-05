import React, {useMemo, useState} from 'react';
import {Icon} from './Icon.jsx';
import {previewVideo, trustedMedia} from '../lib/contracts.js';
import {dailyNumber, formatDailyShare, pickDailyGauntlet, readDailyProgress} from '../lib/daily-gauntlet.js';
import {primaryGenre} from '../lib/game-genres.js';

export default function DailyGauntlet({games, progressVersion = 0, onPlay}) {
  const [copied, setCopied] = useState(false);
  const picks = useMemo(() => pickDailyGauntlet(games), [games]);
  const progress = useMemo(() => readDailyProgress(), [progressVersion]);
  if (picks.length < 3) return null;

  const num = dailyNumber();
  const completed = picks.filter(g => progress[g.slug] != null).length;
  const totalScore = picks.reduce((sum, g) => sum + (Number(progress[g.slug]) || 0), 0);

  async function share() {
    const text = formatDailyShare({games: picks, progress});
    try {
      if (navigator.share) await navigator.share({title: `Slop Daily #${num}`, text});
      else await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {}
  }

  return (
    <section className="daily-gauntlet" aria-label={`Slop Daily #${num}`}>
      <div className="daily-gauntlet-head">
        <div className="daily-gauntlet-title">
          <span className="daily-badge"><Icon name="bolt" size={14}/>Slop Daily #{num}</span>
          <strong>3-game gauntlet</strong>
          <span className="daily-status">{completed}/3 done{totalScore > 0 ? ` · ${totalScore.toLocaleString()} pts` : ''}</span>
        </div>
        <button type="button" className="daily-share-btn" onClick={share}>
          <Icon name={copied ? 'check' : 'share'} size={14}/>
          <span>{copied ? 'Result copied' : 'Share'}</span>
        </button>
      </div>
      <div className="daily-gauntlet-slots">
        {picks.map((game, idx) => {
          const score = progress[game.slug];
          const done = score != null;
          const cover = previewVideo(game)?.poster || trustedMedia(game.thumb);
          const genre = primaryGenre(game);
          return (
            <button key={game.id} type="button" className={`daily-slot ${done ? 'is-done' : ''}`} onClick={() => onPlay(game)}>
              <span className="daily-slot-art">
                {cover ? <img src={cover} alt="" loading="lazy"/> : <Icon name="play" size={16}/>}
              </span>
              <span className="daily-slot-copy">
                <small>Stage {idx + 1} · {genre}</small>
                <strong>{game.name}</strong>
              </span>
              <span className="daily-slot-score">
                {done ? <><Icon name="check" size={13}/>{score.toLocaleString()}</> : <Icon name="play" fill="currentColor" size={13}/>}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
