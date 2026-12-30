const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Load the same TypeScript service used by the app without a native runtime.
require.extensions['.ts'] = (mod, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  mod._compile(output, filename);
};
const lv = require('../src/services/livestockLedger.ts');
const group = (id, headcount = 0) => ({
  id, species: 'cattle', purpose: 'dairy', housing: 'zero-grazing', headcount,
});
const animal = (tag, groupId) => ({ tag, groupId, species: 'cattle', sex: 'female' });

test('legacy counts can be identified without double counting', () => {
  const result = lv.registerAnimal([group('g', 3)], lv.emptyLedger(), animal('A', 'g'), true);
  assert.equal(result.groups[0].headcount, 3);
  assert.equal(result.groups[0].unregisteredCount, 2);
  assert.equal(lv.dashboard(result.groups, result.ledger).total, 3);
  assert.throws(() => lv.registerAnimal(result.groups, result.ledger, animal(' a ', 'g')), /tag/);
});

test('transfers and archives update counts while keeping records', () => {
  let state = lv.registerAnimal([group('a'), group('b')], lv.emptyLedger(), animal('A', 'a'));
  const id = state.ledger.animals[0].id;
  state.ledger = lv.appendEvent(state.groups, state.ledger, { kind: 'weight', date: lv.today(), animalId: id, quantity: 100 });
  state = lv.moveAnimal(state.groups, state.ledger, id, 'b');
  assert.deepEqual(state.groups.map(g => g.headcount), [0, 1]);
  state = lv.moveAnimal(state.groups, state.ledger, id, undefined, true);
  assert.equal(lv.dashboard(state.groups, state.ledger).total, 0);
  assert.ok(state.ledger.animals[0].archivedAt);
  assert.ok(state.ledger.events.some(e => e.kind === 'weight'));
  assert.ok(state.ledger.events.some(e => e.kind === 'groupTransfer' && e.fromGroupId === 'a' && e.toGroupId === 'b'));
});

test('group archive leaves identified animals active and preserves history', () => {
  const state = lv.registerAnimal([group('a', 2)], lv.emptyLedger(), animal('A', 'a'));
  const next = lv.archiveGroup(state.groups, state.ledger, 'a');
  assert.equal(next.ledger.animals[0].groupId, undefined);
  assert.equal(lv.dashboard(next.groups, next.ledger).total, 1);
  assert.ok(next.groups[0].archivedAt);
});

test('validates dates, species, targets and financial quantities', () => {
  const state = lv.registerAnimal([group('a')], lv.emptyLedger(), animal('A', 'a'));
  const id = state.ledger.animals[0].id;
  assert.equal(lv.validDate('2025-02-30'), false);
  assert.equal(lv.expectedBirth('goats', '2025-01-01'), '2025-05-31');
  assert.throws(() => lv.moveAnimal(state.groups, state.ledger, id, 'missing'), /group/);
  assert.throws(() => lv.appendEvent(state.groups, state.ledger, { kind: 'sale', date: lv.today(), animalId: id, amount: -1 }), /number/);
  assert.throws(() => lv.appendEvent(state.groups, state.ledger, { kind: 'weight', date: lv.today(), animalId: id }), /number/);
  const ledger = lv.appendEvent(state.groups, state.ledger, { kind: 'sale', date: lv.today(), animalId: id, amount: 500 });
  assert.equal(lv.dashboard(state.groups, ledger).profit, 500);
});
