// Explicit start/end LRC pairs. Retain source offsets so only edited tags change.
(function (root) {
  'use strict';
  const tag = /^\[(\d{2,6}):([0-5]\d)\.(\d{2,3})\]/;
  const metadata = /^\[(?:ar|al|ti|au|by|re|ve|length|la|id|tool|kana|artist|title):[^\[\]]*\]$|^\[offset:[+-]?\d+\]$/i;

  function parse(source) {
    const cues = [];
    let start;
    const lines = source.split(/(\r\n|\n|\r)/);
    let offset = 0;
    for (let i = 0; i < lines.length; i += 2) {
      const line = lines[i], number = i / 2 + 1;
      const raw = line.trimStart();
      const position = offset + line.length - raw.length;
      offset += line.length + (lines[i + 1] || '').length;
      if (!raw || (!start && !cues.length && metadata.test(raw.trimEnd()))) continue;
      const fail = reason => { throw new Error(`格式错误：第 ${number} 行${reason}。`); };
      const match = tag.exec(raw);
      if (!match || raw.includes('\0')) fail('需要 [分:秒.百分秒] 或 [分:秒.毫秒] 时间戳');
      const [stamp, minutes, seconds, fraction] = match;
      const ms = Number(minutes) * 60000 + Number(seconds) * 1000 + Number(fraction.padEnd(3, '0'));
      const mark = { ms, position, stamp, number };
      const content = raw.slice(stamp.length).trim();
      if (/\[\d+:/.test(content)) fail('含多个时间戳，请将起止时间分行');
      if (content) {
        if (start) fail('之前缺少独立的结束时间戳，无法推算句间隔');
        if (cues.length && ms < cues.at(-1).start.ms) fail('的开始时间早于上一句的开始时间');
        start = mark;
      } else {
        if (!start) fail('的结束时间戳没有对应的字幕');
        if (ms <= start.ms) fail('的结束时间必须晚于本句开始时间');
        cues.push({ start, end: mark });
        start = null;
      }
    }
    if (start) throw new Error(`格式错误：第 ${start.number} 行的字幕缺少结束时间戳。`);
    if (!cues.length) throw new Error('格式错误：没有找到带起止时间的字幕。');
    return { source, cues };
  }

  function check(document, minimum) {
    if (!Number.isSafeInteger(minimum) || minimum < 0) throw new Error('最小间隔请输入非负整数（ms）。');
    const { cues } = document;
    const issues = [];
    for (let i = 1; i < cues.length; i++) {
      const gap = cues[i].start.ms - cues[i - 1].end.ms;
      if (gap < minimum) issues.push({ index: i, gap });
    }
    return { document, minimum, issues };
  }

  function format(ms, stamp) {
    const minutes = String(Math.floor(ms / 60000)).padStart(stamp.indexOf(':') - 1, '0');
    const seconds = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    const fraction = String(ms % 1000).padStart(3, '0');
    const digits = ms % 10 || /\.\d{3}\]/.test(stamp) ? 3 : 2;
    return `[${minutes}:${seconds}.${fraction.slice(0, digits)}]`;
  }

  function repair({ document, minimum, issues }, method) {
    if (!['earlier', 'later', 'split'].includes(method)) throw new Error('请选择修正方式。');
    const { source, cues } = document;
    const changes = new Map();
    for (const { index, gap } of issues) {
      const missing = minimum - gap;
      const advance = method === 'earlier' ? missing : method === 'later' ? 0 : Math.floor(missing / 2);
      const end = cues[index - 1].end, start = cues[index].start;
      if (advance) changes.set(end, end.ms - advance);
      if (missing > advance) changes.set(start, start.ms + (missing - advance));
    }
    // A short middle cue can be shortened at both ends by adjacent repairs.
    for (const { start, end } of cues) {
      if ((changes.get(start) ?? start.ms) >= (changes.get(end) ?? end.ms)) {
        throw new Error(`修正会使第 ${start.number} 行字幕的时长不足 1 ms。请换一种方式或调低最小间隔。`);
      }
    }
    let cursor = 0;
    const output = [];
    for (const [mark, ms] of changes) {
      output.push(source.slice(cursor, mark.position), format(ms, mark.stamp));
      cursor = mark.position + mark.stamp.length;
    }
    return output.join('') + source.slice(cursor);
  }

  const api = { parse, check, repair };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SubtitleTiming = api;
})(globalThis);
