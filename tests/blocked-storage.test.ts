// Some browsers forbid a page inside another site's frame (a store's page, itch.io) even to ask for its storage: reading
// `localStorage` itself throws. The game plays on there, it only cannot save (platform.ts says so in the corner).
import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceStorage, popupsOn } from '../src/news-inbox.ts';
import { markRead, readIds } from '../src/news-board.ts';
import { noteWellAwake } from '../src/colossus.ts';

test('with the storage forbidden, Settings and News open and nothing throws', () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('Access is denied for this document.'); } });
  try {
    assert.equal(deviceStorage(), null); assert.equal(popupsOn(), false); assert.equal(readIds().size, 0);
    assert.doesNotThrow(() => markRead(['a'])); assert.doesNotThrow(() => noteWellAwake('0', 1.8e12));
  } finally { if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete (globalThis as { localStorage?: Storage }).localStorage; }
});
