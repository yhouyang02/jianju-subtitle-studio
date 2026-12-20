/* Pure text transformations; shared by the browser and Node's test runner. */
(function (root) {
  'use strict';
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }) : null;
  const chars = text => segmenter ? Array.from(segmenter.segment(text), x => x.segment) : Array.from(text);
  const normalize = text => String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const count = text => chars(text).filter(c => !/^[\s\p{P}]+$/u.test(c)).length;
  const symbols = text => new Set(Array.from(text).filter(c => !/\s/u.test(c)));
  const closers = new Set(Array.from('”’」』）》】〕〉〗〙〛"\''));

  function stripEnd(line, punctuation) {
    const set = symbols(punctuation);
    const a = Array.from(line.trimEnd());
    let end = a.length;
    while (end && closers.has(a[end - 1]) && !set.has(a[end - 1])) end--;
    let start = end;
    while (start && set.has(a[start - 1])) start--;
    return a.slice(0, start).join('') + a.slice(end).join('');
  }

  function removeRange(text, start, end) {
    let cursor = 0, output = '', removed = 0;
    while (cursor < text.length) {
      const left = text.indexOf(start, cursor);
      if (left < 0) break;
      const right = text.indexOf(end, left + start.length);
      if (right < 0) break;
      output += text.slice(cursor, left);
      cursor = right + end.length;
      removed++;
    }
    return { text: output + text.slice(cursor), removed };
  }

  function splitLine(line, punctuation, minimum, keep) {
    if (!line.trim()) return line;
    const set = symbols(punctuation), a = Array.from(line.trim()), chunks = [];
    let buffer = '';
    for (let i = 0; i < a.length; i++) {
      buffer += a[i];
      if (!set.has(a[i])) continue;
      while (i + 1 < a.length && (set.has(a[i + 1]) || closers.has(a[i + 1]))) buffer += a[++i];
      if (count(buffer) >= minimum) { chunks.push(buffer); buffer = ''; }
    }
    if (buffer) {
      if (count(buffer) < minimum && chunks.length) chunks[chunks.length - 1] += buffer;
      else chunks.push(buffer);
    }
    return chunks.map(chunk => keep ? chunk : stripEnd(chunk, punctuation)).join('\n');
  }

  // One call applies exactly one action; there is no pipeline API.
  function execute(input, action, options = {}) {
    let text = normalize(input);
    const warnings = [];
    switch (action) {
      case 'empty':
        text = text.split('\n').filter(l => l.trim()).join('\n');
        break;
      case 'prefix': {
        const prefix = normalize(options.values || '').trim();
        if (!prefix) throw new Error('请填写需要移除的行前缀。');
        if (/[\r\n]/.test(prefix)) throw new Error('行前缀仅支持单行输入，请每次填写一个前缀。');
        text = text.split('\n').filter(l => !(options.ignoreIndent ? l.trimStart() : l).startsWith(prefix)).join('\n');
        break;
      }
      case 'replace':
        if (!options.from) throw new Error('查找内容不能为空。');
        text = text.split(normalize(options.from)).join(normalize(options.to || ''));
        break;
      case 'range': {
        if (!options.start || !options.end) throw new Error('开始和结束标记都不能为空。');
        const result = removeRange(text, normalize(options.start), normalize(options.end));
        text = result.text;
        if (text.includes(normalize(options.start))) warnings.push('发现未配对的开始标记，相关内容已保留，请核对。');
        break;
      }
      case 'split': {
        const { punctuation, minimum, keep } = options;
        if (!symbols(punctuation || '').size) throw new Error('请填写切句标点。');
        if (!Number.isInteger(minimum) || minimum < 1 || minimum > 10000) throw new Error('最少字数请输入 1–10000 的整数。');
        text = text.split('\n').map(l => splitLine(l, punctuation, minimum, keep)).join('\n');
        break;
      }
      case 'strip':
        if (!symbols(options.punctuation || '').size) throw new Error('请填写需要去除的句末符号。');
        text = text.split('\n').map(l => stripEnd(l, options.punctuation)).join('\n');
        break;
      case 'affix': {
        const { prefix = '', suffix = '' } = options;
        if (!prefix && !suffix) throw new Error('请至少填写行首或行尾文字。');
        if (/[\r\n]/.test(prefix + suffix)) throw new Error('行首和行尾文字仅支持单行输入。');
        let size = text.length;
        text = text.split('\n').map(line => {
          const body = line.trim();
          if (!body) return line;
          size += prefix.length + suffix.length;
          if (size > 500000) throw new Error('添加后超过 50 万个 UTF-16 字符，请分段处理。');
          const start = line.length - line.trimStart().length;
          return line.slice(0, start) + prefix + body + suffix + line.slice(start + body.length);
        }).join('\n');
        break;
      }
      default: throw new Error('未知操作，请选择一项规则。');
    }
    return { text, changed: text !== input, warnings };
  }
  const api = { execute, count, normalize, splitLine, stripEnd, removeRange };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SubtitleEngine = api;
})(globalThis);
