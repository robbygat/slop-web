import React, {useMemo, useState} from 'react';
import {Icon} from './Icon.jsx';
import {previewVideo, trustedMedia} from '../lib/contracts.js';
import {dailyNumber, formatDailyShare, pickDailyGauntlet, readDailyProgress} from '../lib/daily-gauntlet.js';

export default function DailyGauntlet({games, progressVersion = 0, onPlay}) {
  const [copied, setCopied] = useState(false);
  const picks = useMemo(() => pickDailyGauntlet(games), [games]);
  const progress = useMemo(() => readDailyProgress(), [progressVersion]);
  if (picks.length < 3) return null;

  const num = dailyNumber();
  const completed = picks.filter(g => progress[g.slug] != null).length;

  async function share() {
    const text = formatDailyShare({games: picks, progress});
    try {
      if (navigator.share) await navigator.share({title: `Slop Daily #${num}`, text});
      else await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {}
  }

  return (
    <section className="daily-ribbon" aria-label={`Slop Daily #${num}`}>
      <div className="daily-ribbon-lead">
        <span className="daily-badge"><Icon name="bolt" size={12}/>Daily #{num}</span>
        <span className="daily-count">{completed}/3</span>
      </div>
      <div className="daily-ribbon-rail">
        {picks.map((game, idx) => {
          const score = progress[game.slug];
          const done = score != null;
          const cover = previewVideo(game)?.poster || trustedMedia(game.thumb);
          return (
            <button key={game.id} type="button" className={`daily-pill ${done ? 'is-done' : ''}`} onClick={() => onPlay(game)}>
              <span className="daily-pill-art">
                {cover ? <img src={cover} alt="" loading="lazy"/> : <Icon name="play" size={12}/>}
              </span>
              <span className="daily-pill-name"><b>{idx + 1}</b>{game.name}</span>
              <span className="daily-pill-state">
                {done ? <Icon name="check" size={12}/> : <Icon name="play" fill="currentColor" size={11}/>}
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className="daily-share-icon" onClick={share} aria-label={copied ? 'Daily result copied' : 'Share Daily challenge'} title={copied ? 'Copied' : 'Share Daily'}>
        <Icon name={copied ? 'check' : 'share'} size={14}/>
      </button>
    </section>
  );
}
