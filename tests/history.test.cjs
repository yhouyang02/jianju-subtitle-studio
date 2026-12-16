const { test } = require('node:test');
const assert = require('node:assert/strict');
const History = require('../web/history.js');
const view = (text, start = 0) => ({ text, start, end: start, scroll: 10 });
test('规则前后及手动修改可逐次撤销重做，含光标位置', () => {
  const h = new History(view('原文', 1));
  h.commit(view('规则后', 2)); h.commit(view('手调后', 3));
  assert.deepEqual(h.undo(), view('规则后', 2));
  assert.deepEqual(h.undo(), view('原文', 1));
  assert.equal(h.canUndo, false);
  assert.deepEqual(h.redo(), view('规则后', 2));
});
test('新编辑截断重做分支，无变化操作不产生撤销步骤', () => {
  const h = new History(view('a')); h.commit(view('b')); h.undo();
  assert.equal(h.commit(view('a')), false); assert.equal(h.canRedo, true);
  h.commit(view('c')); assert.equal(h.canRedo, false);
  assert.equal(h.undo().text, 'a');
});
test('连续输入合并，规则操作与后续输入分开', () => {
  const h = new History(view(''));
  h.commit(view('a'), 'typing', 1000); h.commit(view('ab'), 'typing', 1100);
  h.commit(view('AB'), '', 1200); h.commit(view('ABC'), 'typing', 1300);
  assert.equal(h.undo().text, 'AB'); assert.equal(h.undo().text, 'ab'); assert.equal(h.undo().text, '');
});
test('历史容量限制仍保留最近操作的撤销能力', () => {
  const h = new History(view(''), { maxEntries: 3, maxChars: 100 });
  for (const text of ['a', 'b', 'c', 'd']) h.commit(view(text));
  assert.equal(h.items.length, 3); assert.equal(h.undo().text, 'c'); assert.equal(h.undo().text, 'b');
});
