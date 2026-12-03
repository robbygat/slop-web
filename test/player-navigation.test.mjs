import test from 'node:test';
import assert from 'node:assert/strict';
import {DESKTOP_TABS, PLAYER_TABS, isLegacyCreationRoute, playerRoutePath} from '../src/lib/player-navigation.js';
import {gameNameFromPath, validGameName, canonicalGameUrl} from '../src/lib/game-links.js';

test('mobile dock consolidates to 5 core tabs while desktop exposes Multiplayer and Quests', () => {
  assert.deepEqual(PLAYER_TABS.map(([id]) => id), ['home', 'social', 'feed', 'connect', 'you']);
  assert.equal(new Set(PLAYER_TABS.map(([id]) => id)).size, PLAYER_TABS.length);
  assert.deepEqual(DESKTOP_TABS.map(([id]) => id), ['home', 'feed', 'social', 'multiplayer', 'quests', 'connect']);
  assert.equal(new Set(DESKTOP_TABS.map(([id]) => id)).size, DESKTOP_TABS.length);
});

test('bookmarked creation and nested edit/remix routes hand off to MCP connections', () => {
  for (const path of ['build', 'build/creator', 'create', 'studio', 'studio/edit', 'agent/remix', 'agent/edit']) {
    assert.equal(isLegacyCreationRoute(path), true);
    assert.equal(playerRoutePath(path), 'connect');
  }
  for (const path of ['quests', 'feed', 'multiplayer', 'social', 'shop', 'you', 'connect', 'building-blocks']) {
    assert.equal(isLegacyCreationRoute(path), false);
    assert.equal(playerRoutePath(path), path);
  }
  assert.equal(playerRoutePath('play'), 'home');
  assert.equal(playerRoutePath(''), 'home');
});

test('quest and legacy creator routes cannot be mistaken for claimed game names', () => {
  for (const name of ['quests', 'build', 'studio']) {
    assert.equal(validGameName(name), false);
    assert.equal(gameNameFromPath(`/${name}`), null);
    assert.equal(canonicalGameUrl({slug:name}), `https://slop.game/g/${name}`);
  }
  assert.equal(gameNameFromPath('/quest-runner'), 'quest-runner');
});
