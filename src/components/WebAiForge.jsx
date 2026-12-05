import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useAuth} from '../auth.jsx';
import {Button, CopyButton, Notice} from './ui.jsx';
import {Icon} from './Icon.jsx';
import {GamePlayer} from './GamePlayer.jsx';
import {creator, privatePreview} from '../lib/creator.js';
import {createBuildPrompt, nextRandomIdea} from '../lib/create-brief.js';
import {REMIX_MUTATORS, buildMutatorPrompt, consumePendingRemix} from '../lib/remix-mutators.js';
import {SlopError} from '../lib/contracts.js';

const TERMINAL = new Set(['ready', 'failed', 'cancelled', 'uncertain']);

export default function WebAiForge({connected = false, onOpenCodingApps}) {
  const {user, signIn} = useAuth();
  const [seed] = useState(() => consumePendingRemix());
  const [idea, setIdea] = useState(seed?.prompt || '');
  const [remixTarget, setRemixTarget] = useState(seed?.slug ? {slug: seed.slug, name: seed.name || seed.slug, description: seed.description || ''} : null);
  const [dimension, setDimension] = useState('auto');
  const [model, setModel] = useState('gpt-6-astra');
  const [caps, setCaps] = useState(null);
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [activeRevision, setActiveRevision] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [run, setRun] = useState(null);
  const [followUp, setFollowUp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fallbackTarget, setFallbackTarget] = useState('cross-platform');

  const inputRef = useRef(null);
  const mounted = useRef(true);
  const activeRunId = useRef(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; activeRunId.current = null; };
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!user) { setCaps(null); setProjects([]); return; }
    try {
      const [capData, projData] = await Promise.all([
        creator('/capabilities').catch(() => null),
        creator('/projects').catch(() => null),
      ]);
      if (!mounted.current) return;
      if (capData) {
        setCaps(capData);
        const free = capData.models?.find(m => m.id === 'gpt-6-astra' && m.available);
        const paid = capData.models?.find(m => m.id === 'gpt-6-sol' && m.available);
        if (free) setModel('gpt-6-astra');
        else if (paid) setModel('gpt-6-sol');
      }
      if (Array.isArray(projData?.projects)) setProjects(projData.projects.slice(0, 8));
    } catch {}
  }, [user?.id]);

  useEffect(() => { void loadWorkspace(); }, [loadWorkspace]);

  const openProjectPreview = useCallback(async (projectId) => {
    setError(null);
    try {
      const detail = await creator(`/projects/${projectId}`);
      if (!mounted.current) return;
      setActiveProject(detail.project || null);
      const revId = detail.project?.head_revision_id || detail.revisions?.at(-1)?.id;
      if (revId) {
        const rev = await creator(`/revisions/${revId}`);
        if (!mounted.current) return;
        setActiveRevision(rev.revision || rev);
        const prepared = await privatePreview(detail.project, rev.revision || rev);
        if (mounted.current) setPreviewUrl(prepared.url);
      }
    } catch (e) {
      if (mounted.current) setError(e);
    }
  }, []);

  const driveRun = useCallback(async (initialRun) => {
    let current = initialRun;
    activeRunId.current = current.id;
    setRun(current);
    let safetySteps = 0;
    while (mounted.current && activeRunId.current === current.id && !TERMINAL.has(current.state) && safetySteps < 60) {
      safetySteps++;
      try {
        const res = await creator(`/runs/${current.id}/advance`, {expected_version: current.version}, {timeout: 90_000});
        if (!mounted.current || activeRunId.current !== current.id) return;
        current = res.run;
        setRun(current);
        if (!TERMINAL.has(current.state)) {
          await new Promise(resolve => setTimeout(resolve, 900));
        }
      } catch (e) {
        if (!mounted.current) return;
        setError(e);
        break;
      }
    }
    if (mounted.current && current.state === 'ready' && current.project_id) {
      await openProjectPreview(current.project_id);
      void loadWorkspace();
    } else if (mounted.current && current.state === 'failed') {
      setError(new Error(current.error_message || 'That build hit a snag. Try tweaking the idea or building again.'));
    }
    if (mounted.current) setBusy(false);
  }, [openProjectPreview, loadWorkspace]);

  async function startBuild({promptText, iterate = false} = {}) {
    const prompt = (promptText ?? idea).trim();
    if (!prompt) { inputRef.current?.focus(); return; }
    if (!user) {
      try {
        sessionStorage.setItem('slop.remix-idea.v1', prompt);
      } catch {}
      signIn();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        request_id: crypto.randomUUID(),
        prompt,
        model,
        dimension,
        ...(iterate && activeProject?.id
          ? {project_id: activeProject.id, ...(activeRevision?.id ? {base_revision_id: activeRevision.id} : {})}
          : remixTarget?.slug
            ? {remix_game_id: remixTarget.slug}
            : {}),
      };
      const started = await creator('/runs', payload, {timeout: 45_000});
      if (!mounted.current) return;
      if (iterate) setFollowUp('');
      await driveRun(started.run);
    } catch (e) {
      if (mounted.current) {
        setError(e instanceof SlopError ? e : new Error(e?.message || 'Could not start the build. Try again in a moment.'));
        setBusy(false);
      }
    }
  }

  async function cancelBuild() {
    if (!run || TERMINAL.has(run.state)) return;
    activeRunId.current = null;
    try {
      const res = await creator(`/runs/${run.id}/cancel`, {expected_version: run.version});
      if (mounted.current) setRun(res.run);
    } catch {}
    if (mounted.current) setBusy(false);
  }

  function applyMutator(mutator) {
    if (remixTarget) {
      setIdea(buildMutatorPrompt(remixTarget, mutator));
    } else {
      const cleaned = idea.replace(/\n\nTwist \([^)]+\):[\s\S]*$/m, '').trim();
      setIdea(cleaned ? `${cleaned}\n\nTwist (${mutator.label}): ${mutator.twist}` : `Build a crisp arcade game with the "${mutator.label}" mutator: ${mutator.twist}`);
    }
    inputRef.current?.focus();
  }

  const astra = caps?.models?.find(m => m.id === 'gpt-6-astra');
  const sol = caps?.models?.find(m => m.id === 'gpt-6-sol');
  const cliPrompt = createBuildPrompt({idea, target: fallbackTarget});
  const latestEvents = (run?.events || []).slice(-4);

  return (
    <section className="web-forge" id="create-launchpad" aria-labelledby="web-forge-title">
      <div className="create-launchpad-top">
        <div>
          <h2 id="web-forge-title" tabIndex={-1}>
            {remixTarget ? `Remix ${remixTarget.name}` : 'Build a game right here'}
          </h2>
          {remixTarget && (
            <div className="forge-remix-banner">
              <Icon name="remix" size={14}/>
              <span>Remixing <strong>{remixTarget.name}</strong></span>
              <button type="button" onClick={() => setRemixTarget(null)}>Start fresh</button>
            </div>
          )}
        </div>
        <div className="create-launchpad-tools">
          <button type="button" className="create-shuffle-btn" onClick={() => { setRemixTarget(null); setIdea(cur => nextRandomIdea(cur)); inputRef.current?.focus(); }}>
            <Icon name="shuffle" size={15}/>
            <span>Shuffle idea</span>
          </button>
          {idea.trim() && (
            <button type="button" className="create-clear-btn" onClick={() => { setIdea(''); inputRef.current?.focus(); }}>Clear</button>
          )}
        </div>
      </div>

      <div className="create-launchpad-grid">
        <div className="create-idea">
          <label htmlFor="create-game-idea">What should players do?
            <textarea
              ref={inputRef}
              id="create-game-idea"
              value={idea}
              maxLength={2400}
              rows={4}
              disabled={busy}
              onChange={e => setIdea(e.target.value)}
              placeholder="Describe the core mechanic, vibe, and twist — or tap Shuffle idea for a fresh concept…"
            />
          </label>

          <div className="forge-mutators" aria-label="Instant game mutators">
            <span>Quick twist:</span>
            {REMIX_MUTATORS.map(m => (
              <button key={m.id} type="button" className="mutator-chip" disabled={busy} onClick={() => applyMutator(m)}>
                <Icon name="remix" size={12}/>
                <span>{m.short}</span>
              </button>
            ))}
          </div>
        </div>

        <aside className="create-handoff">
          <fieldset className="create-target">
            <legend>Style</legend>
            <div role="group" aria-label="Game dimension">
              {[['auto', 'Auto'], ['2d', '2D'], ['3d', '3D']].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={dimension === id} disabled={busy} onClick={() => setDimension(id)}>{label}</button>
              ))}
            </div>
          </fieldset>

          {user && caps?.available && (
            <fieldset className="create-target">
              <legend>Builder engine</legend>
              <div className="forge-model-picker" role="group" aria-label="AI builder model">
                <button type="button" aria-pressed={model === 'gpt-6-astra'} disabled={busy || !astra?.available} onClick={() => setModel('gpt-6-astra')}>
                  Free daily {astra?.remaining_today != null ? `(${astra.remaining_today})` : ''}
                </button>
                <button type="button" aria-pressed={model === 'gpt-6-sol'} disabled={busy || !sol?.available} onClick={() => setModel('gpt-6-sol')}>
                  Pro {sol?.coin_cost ? `· ${sol.coin_cost} coins` : ''}
                </button>
              </div>
            </fieldset>
          )}

          <div className="create-handoff-actions">
            {busy ? (
              <Button variant="secondary" onClick={cancelBuild} icon="close">Cancel build</Button>
            ) : (
              <Button onClick={() => startBuild()} disabled={!idea.trim()} icon="play">
                {user ? (remixTarget ? 'Build remix now' : 'Build game now') : 'Sign in to build here'}
              </Button>
            )}
            <details className="create-prompt-preview">
              <summary>Or copy prompt for Claude / Codex / Cursor</summary>
              <div className="forge-cli-target" role="group" aria-label="Coding app platform">
                {[['mobile', 'Phone'], ['desktop', 'Desktop'], ['cross-platform', 'Both']].map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={fallbackTarget === id} onClick={() => setFallbackTarget(id)}>{label}</button>
                ))}
              </div>
              <pre>{cliPrompt || 'Write an idea or tap Shuffle idea first.'}</pre>
              {cliPrompt && <CopyButton value={cliPrompt} label="Copy build prompt"/>}
              {!connected && onOpenCodingApps && (
                <button type="button" className="create-setup-link" onClick={onOpenCodingApps}>
                  Connect external coding app <Icon name="arrow" size={14}/>
                </button>
              )}
            </details>
          </div>
        </aside>
      </div>

      <Notice error={error}/>

      {run && !TERMINAL.has(run.state) && (
        <div className="forge-live-status" role="status">
          <span className="forge-pulse" aria-hidden="true"/>
          <div>
            <strong>Building your playable game…</strong>
            <p>{latestEvents.at(-1)?.text || 'Designing gameplay loop and writing code…'}</p>
          </div>
        </div>
      )}

      {previewUrl && activeProject && (
        <div className="forge-sandbox">
          <div className="forge-sandbox-head">
            <div>
              <strong>{activeProject.title || 'Live preview'}</strong>
              <span>Playable private draft · tweak it below</span>
            </div>
            <button type="button" className="forge-close-preview" onClick={() => setPreviewUrl(null)}>Close preview</button>
          </div>
          <div className="forge-sandbox-stage">
            <GamePlayer url={previewUrl} title={activeProject.title || 'AI draft'} preview requireInteraction={false}/>
          </div>
          <form className="forge-iterate-form" onSubmit={e => { e.preventDefault(); void startBuild({promptText: followUp, iterate: true}); }}>
            <input
              value={followUp}
              onChange={e => setFollowUp(e.target.value)}
              disabled={busy}
              maxLength={1000}
              placeholder="Ask for a tweak — e.g. “make the jump snappier and add combo particles”"
            />
            <Button type="submit" disabled={busy || !followUp.trim()}>Update game</Button>
          </form>
        </div>
      )}

      {user && projects.length > 0 && (
        <div className="forge-projects">
          <h3>Your browser studio projects</h3>
          <div className="forge-project-chips">
            {projects.map(p => (
              <button key={p.id} type="button" className={activeProject?.id === p.id ? 'is-active' : ''} onClick={() => void openProjectPreview(p.id)}>
                <Icon name="play" size={13}/>
                <span>{p.title || 'Untitled game'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
