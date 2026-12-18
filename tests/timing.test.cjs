const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parse, check, repair } = require('../web/timing.js');

const sample = '\uFEFF[ti:测试]\r\n[offset:+20]\r\n\n[00:08.00] 甲 \r\n[00:10.00] \r\n' +
  '  [00:10.10]乙\n[00:12.000]\n[00:12.200]丙\n[00:13.55]\n[00:20.00]丁\n[00:21.00]\r\n';

test('等于或超过下限直接通过，不改字节；单句没有间隔', () => {
  const report = check(parse(sample), 100);
  assert.deepEqual(report.issues, []);
  assert.equal(repair(report, 'split'), sample);
  assert.deepEqual(check(parse('[00:00.00]甲\n[00:01.00] '), 200).issues, []);
  for (const n of [-1, 0.5, Infinity, NaN, '200']) assert.throws(() => check(parse(sample), n));
});

test('三种修正仅变动不合格的边界，保留 BOM、元数据、空格、换行和原有精度', () => {
  const report = check(parse(sample), 200);
  assert.deepEqual(report.issues, [{index: 1, gap: 100}]);
  for (const [method, end, start] of [
    ['earlier', '09.90', '10.10'], ['later', '10.00', '10.20'], ['split', '09.95', '10.15']
  ]) {
    const output = repair(report, method);
    assert.equal(output, sample.replace('10.00', end).replace('10.10', start));
    assert.deepEqual(check(parse(output), 200).issues, []);
  }
});

test('不足奇数毫秒时，均分的余量归下句，支持跨分钟与重叠', () => {
  const input = '[00:59.00]甲\n[01:00.00]\n[00:59.99]乙\n[01:01.00]';
  const report = check(parse(input), 201);
  assert.equal(report.issues[0].gap, -10);
  assert.equal(repair(report, 'split'), '[00:59.00]甲\n[00:59.895]\n[01:00.096]乙\n[01:01.00]');
  assert.equal(repair(check(parse(input), 0), 'later'), input.replace('00:59.99', '01:00.00'));
});

test('相邻两处修正会挤掉中间字幕时，整次停止，可改选其他方式', () => {
  const input = '[00:00.00]甲\n[00:01.00]\n[00:01.00]乙\n[00:01.20]\n[00:01.20]丙\n[00:03.00]';
  const report = check(parse(input), 200);
  for (const method of ['earlier', 'later', 'split']) assert.throws(() => repair(report, method), /第 3 行/);
  assert.equal(report.document.source, input);
  const shorter = check(report.document, 199);
  assert.equal(check(parse(repair(shorter, 'split')), 199).issues.length, 0);
});

test('无效格式、缺结束、错序、重复标签、部分损坏均拒绝处理', () => {
  for (const invalid of [
    '', '纯文本', '[ar:测试]', '[00:00.00]甲', '[00:01.00]', '[00:01.00]甲\n[00:02.00]乙',
    '[00:60.00]甲\n[01:02.00]', '[00:01.00][00:02.00]甲\n[00:03.00]',
    '[00:01.00]甲\n[00:00.00]', sample + '无效行', sample + '[00:01.00]错序\n[00:03.00]'
  ]) assert.throws(() => parse(invalid), /格式错误/);
});
