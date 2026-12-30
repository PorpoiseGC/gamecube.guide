import test from 'node:test';
import assert from 'node:assert/strict';
import { isTree, tree } from '../scripts/tree.mjs';

test('draws a folder tree', () => {
  const text = 'game/\n├── Cargo.toml  # The packages\n└── src/\n    └── lib.rs';
  assert.ok(isTree(text) && !isTree('one | two'));
  const html = tree(text);
  assert.equal(html.match(/<details/g).length, 2);
  assert.match(html, /<code>Cargo\.toml<\/code><\/span><span class="note">The packages<\/span>/);
});
test('says which line of a tree is wrong', () => assert.throws(() => tree('game/\n    │   └── lost.rs'), /lost\.rs/));
