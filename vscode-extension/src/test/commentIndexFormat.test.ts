import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editCommentIndex } from '../commentIndexFormat';

test('leaves the original file alone when only the spelling or order differs', () => {
  const original = '{"files":["./src\\\\main.ts","src/main.ts"],"version":1}';
  assert.equal(editCommentIndex(original, (files) => files.add('src/main.ts')), undefined);
  assert.equal(editCommentIndex(undefined, (files) => files.delete('src/main.ts')), undefined);
});

test('preserves unknown fields and sorts unique paths when writing', () => {
  const original = '{"version":1,"files":["./src\\\\main.ts","src/main.ts","scripts/custom.rb"],"future":{"x":true}}';
  const next = editCommentIndex(original, (files) => files.add('App.java'));
  assert.equal(next, JSON.stringify({
    version: 1,
    files: ['App.java', 'scripts/custom.rb', 'src/main.ts'],
    future: { x: true },
  }, null, 2) + '\n');
});

test('rejects broken JSON, unsupported versions and unsafe paths before applying any changes', () => {
  const invalid = [
    '',
    '{"version":2,"files":[]}',
    '{"version":1}',
    ...['', '../main.ts', '/main.ts', './C:\\main.ts', '\\\\server\\main.ts', 'https://host/main.ts']
      .map((path) => JSON.stringify({ version: 1, files: [path] })),
  ];
  for (const text of invalid) {
    assert.throws(() => editCommentIndex(text, () => assert.fail('mutation ran before validation')),
      (error) => error instanceof Error && !(error instanceof assert.AssertionError));
  }
});
