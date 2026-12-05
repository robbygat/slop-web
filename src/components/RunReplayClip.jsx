import React, {useEffect, useState} from 'react';
import {Icon} from './Icon.jsx';
import {encodeCapture} from '../lib/capture.js';

export default function RunReplayClip({clip, gameName = 'slop-run'}) {
  const [open, setOpen] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const frames = clip?.frames || [];
  useEffect(() => {
    if (!open || frames.length < 2) return;
    const timer = setInterval(() => {
      setFrameIndex(i => (i + 1) % frames.length);
    }, 220);
    return () => clearInterval(timer);
  }, [open, frames.length]);

  if (frames.length < 3) return null;

  async function downloadGif() {
    if (saving) return;
    setSaving(true);
    try {
      const encoded = await encodeCapture(frames, null, {background: clip.background});
      const blob = new Blob([encoded.gif], {type: 'image/gif'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${String(gameName).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'slop'}-highlight.gif`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setSaved(true);
    } catch {}
    finally { setSaving(false); }
  }

  return (
    <div className="run-replay-clip">
      {!open ? (
        <button type="button" className="run-replay-toggle" onClick={() => setOpen(true)}>
          <Icon name="play" fill="currentColor" size={13}/>
          <span>Watch run highlight ({frames.length} frames)</span>
        </button>
      ) : (
        <div className="run-replay-box">
          <img src={frames[frameIndex % frames.length].data} alt="Your highlight replay"/>
          <div className="run-replay-bar">
            <span>Run highlight</span>
            <div>
              <button type="button" onClick={downloadGif} disabled={saving}>
                <Icon name={saved ? 'check' : 'download'} size={13}/>
                <span>{saving ? 'Encoding…' : saved ? 'Saved GIF' : 'Save GIF'}</span>
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close highlight">
                <Icon name="close" size={13}/>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
