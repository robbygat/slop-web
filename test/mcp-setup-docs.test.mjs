import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('McpSetup exposes 0.8.0 one-tap setup for Claude Code, Cursor, Codex, and Antigravity plus 4-Layer Avatar Engine & 3D World starter prompts', async () => {
  const src = await readFile(new URL('../src/components/McpSetup.jsx', import.meta.url), 'utf8');
  const connect = await readFile(new URL('../src/pages/Connect.jsx', import.meta.url), 'utf8');
  const readme = await readFile(new URL('../mcp/README.md', import.meta.url), 'utf8');

  for (const pat of [
    /https:\/\/slop\.game\/downloads\/slop-game-mcp-0\.8\.0\.tgz/,
    /Claude Code/,
    /Cursor/,
    /Codex/,
    /Antigravity/,
    /96 Mocap Clips/,
    /36 Blended Actions/,
    /onPose\('face'\)/,
    /GPU Hair|GPU Springs/,
    /slop_avatar_sdk/,
    /avatar_world:\s*true/,
    /\.swh-rotate/,
    /sunlit rooftop parkour/i
  ]) {
    assert.match(src, pat);
  }
  assert.match(connect, /Slop MCP 0\.8\.0/);
  assert.match(connect, /Antigravity/);
  assert.match(connect, /96 Mocap Clips/);
  assert.match(readme, /Antigravity/);
  assert.match(readme, /4-Layer Slop Avatar Animation Engine/);
});
