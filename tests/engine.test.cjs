const { test } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../web/engine.js');
const run = (text, action, options) => E.execute(text, action, options).text;
test('空行、BOM、CRLF、全角空格及原文空格保留', () => {
  assert.equal(run('\uFEFF甲\r\n \r\n\t\r\n　\r\n 乙 ', 'empty'), '甲\n 乙 ');
});
test('单行前缀、忽略缩进及区分大小写', () => {
  assert.equal(run(' 旁白：甲\n场景：乙\n对白：丙\nabc', 'prefix', { values: '旁白：', ignoreIndent: true }), '场景：乙\n对白：丙\nabc');
  assert.equal(run('abc', 'prefix', { values: 'ABC' }), 'abc');
  assert.throws(() => run('甲', 'prefix', { values: '甲\n乙' }));
  assert.equal(run(' 旁白：甲', 'prefix', { values: '旁白：', ignoreIndent: false }), ' 旁白：甲');
});
test('普通文本全量替换，无正则或替换模板语义', () => {
  assert.equal(run('a.b a.b', 'replace', { from: 'a.b', to: '$&' }), '$& $&');
  assert.equal(run('a.b a.b', 'replace', { from: 'a.b', to: '' }), ' ');
});
test('片段删除：多处、跨行、相同标记、未配对保留', () => {
  assert.equal(E.removeRange('甲【乙\n丙】丁【戊】己【尾', '【', '】').text, '甲丁己【尾');
  assert.equal(E.removeRange('甲|乙|丙', '|', '|').text, '甲丙');
  const result = E.execute('甲【未结束', 'range', { start: '【', end: '】' });
  assert.equal(result.text, '甲【未结束'); assert.equal(result.warnings.length, 1);
});
test('切句达到阈值后在标点切分，内部标点保留', () => {
  assert.equal(E.splitLine('你好，世界。再见，朋友。', '，。', 4, true), '你好，世界。\n再见，朋友。');
  assert.equal(E.splitLine('你好，世界。再见，朋友。', '，。', 4, false), '你好，世界\n再见，朋友');
});
test('短尾并回、没有标点不硬切、保留原换行', () => {
  assert.equal(E.splitLine('一二三四。五六。', '。', 4, true), '一二三四。五六。');
  assert.equal(E.splitLine('一二三四。五六。', '。', 4, false), '一二三四。五六');
  assert.equal(E.splitLine('一二三四五六', '。', 2, false), '一二三四五六');
  assert.equal(run('你好。\n世界。', 'split', { punctuation: '。', minimum: 10, keep: true }), '你好。\n世界。');
});
test('连续标点、中文右引号与自定义符号', () => {
  assert.equal(E.splitLine('“你好！？”世界。', '！？。', 2, true), '“你好！？”\n世界。');
  assert.equal(E.splitLine('“你好！？”世界。', '！？。', 2, false), '“你好”\n世界');
  assert.equal(E.splitLine('ab|cd|', '|', 2, false), 'ab\ncd');
});
test('句末符号只删除结尾符号组，保留引号和内部标点', () => {
  assert.equal(E.stripEnd('他说：“你好，世界！！”  ', '，。！？'), '他说：“你好，世界”');
  assert.equal(E.stripEnd('甲，乙。', '，'), '甲，乙。');
  assert.equal(E.stripEnd('“你好。”', '。'), '“你好”');
  assert.equal(E.stripEnd('“你好。”', '。”'), '“你好');
});
test('Unicode 字数：汉字、字母、数字、组合 emoji；空白标点不计', () => {
  assert.equal(E.count('你 好，ab12！👨‍👩‍👧‍👦'), 7);
  assert.equal(E.count('e\u0301'), 1);
});
test('仅执行指定操作，其他参数不生效，不自动清理新空行', () => {
  assert.equal(run('旁白：删掉\n【说明】\n老板：你好。世界。', 'range', { start: '【', end: '】', empty: true, prefix: '旁白', minimum: 2 }), '旁白：删掉\n\n老板：你好。世界。');
  assert.equal(E.process, undefined);
  assert.throws(() => E.execute('甲', ['empty', 'strip']));
});
test('行首行尾按字面量插入，超限或包含换行时拒绝执行', () => {
  assert.equal(run(' 甲\n\t乙\t', 'affix', {prefix: '$& ', suffix: '！'}), ' $& 甲！\n\t$& 乙！\t');
  assert.throws(() => run('甲', 'affix', {suffix: '。\n'}), /单行/);
  assert.throws(() => run('甲\n'.repeat(1000), 'affix', {prefix: '字'.repeat(500)}), /分段/);
});
test('重复执行无匹配时报告文本未变化', () => {
  assert.equal(E.execute('甲\n乙', 'empty').changed, false);
  assert.equal(E.execute('甲\n\n乙', 'empty').changed, true);
});
test('HTML及脚本保持普通文本', () => { assert.equal(run('<script>alert(1)</script>', 'empty'), '<script>alert(1)</script>'); });
test('空参数和无效数字必须明确报错', () => {
  for (const minimum of [0, -1, NaN, 1.5, Infinity, 10001]) assert.throws(() => run('你好', 'split', { punctuation: '。', minimum }));
  assert.throws(() => run('你好', 'split', { punctuation: '', minimum: 1 }));
  assert.throws(() => run('你好', 'prefix', { values: '' }));
  assert.throws(() => run('你好', 'replace', { from: '', to: 'x' }));
  assert.throws(() => run('你好', 'range', { start: '【', end: '' }));
  assert.throws(() => run('你好', 'strip', { punctuation: ' ' }));
});
