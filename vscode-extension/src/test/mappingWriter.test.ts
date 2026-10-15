import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editMapping, sameLink } from '../mapping/mappingWriter';

test('mapping editing preserves unknown metadata and malformed individual entries', () => {
  const original = JSON.stringify({ version: 1, custom: true, links: [{ spec: 'SPEC-1', file: 'a.py', tag: 3 }, null] });
  const link = { spec: 'SPEC-2', file: 'b.py', symbol: 'run' };
  const added = JSON.parse(editMapping(original, (links) => [...links, link]));
  assert.equal(added.custom, true);
  assert.equal(added.links.find((l: unknown) => sameLink(l, { spec: 'SPEC-1', file: 'a.py' })).tag, 3);
  assert.ok(added.links.includes(null));
  const removed = JSON.parse(editMapping(JSON.stringify(added), (links) => links.filter((l) => !sameLink(l, link))));
  assert.equal(removed.links.length, 2);
});

test('mapping editing rejects malformed roots and future versions', () => {
  for (const text of ['{broken', 'null', '[]', '{"version":2}', '{"links":{}}']) {
    assert.throws(() => editMapping(text, (links) => links));
  }
});
