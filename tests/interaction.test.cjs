// Exercise actual UI event handlers against a small DOM adapter; no browser needed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../web/engine.js');
const History = require('../web/history.js');
function setup() {
  const html = fs.readFileSync(path.join(__dirname, '../web/index.html'), 'utf8');
  let focused;
  class Element {
    constructor(tag, attrs) {
      this.tag = tag; this.attrs = attrs; this.value = attrs.value || ''; this.checked = 'checked' in attrs;
      this.selectionStart = this.selectionEnd = this.scrollTop = 0; this.events = {}; this.dataset = {}; this.disabled = false;
      if (attrs['data-action']) this.dataset.action = attrs['data-action'];
    }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    fire(type, event = {}) { for (const fn of this.events[type] || []) fn({ target: this, preventDefault() {}, ...event }); }
    setAttribute(key, value) { this.attrs[key] = value; }
    removeAttribute(key) { delete this.attrs[key]; }
    focus() { focused = this; }
    select() { this.setSelectionRange(0, this.value.length); }
    setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }
    matches() { return ['input', 'textarea'].includes(this.tag); }
  }
  const ids = {}, buttons = [];
  for (const match of html.matchAll(/<(\w+)\b([^>]*)>/g)) {
    const attrs = {};
    for (const a of match[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) attrs[a[1]] = a[2] ?? '';
    if (attrs.id || attrs['data-action']) {
      const el = new Element(match[1], attrs);
      if (attrs.id) ids[attrs.id] = el;
      if (attrs['data-action']) buttons.push(el);
    }
  }
  const doc = new Element('document', {});
  doc.getElementById = id => { assert.ok(ids[id], 'Missing DOM ID ' + id); return ids[id]; };
  doc.querySelectorAll = selector => { assert.equal(selector, '[data-action]'); return buttons; };
  doc.execCommand = () => false;
  const copied = [], downloads = [];
  doc.createElement = tag => {
    assert.equal(tag, 'a');
    return { click() { downloads.push({ name: this.download, blob: this.href }); } };
  };
  const context = {
    document: doc, window: { SubtitleEngine: E, TextHistory: History },
    navigator: { clipboard: { writeText: async text => { copied.push(text); } } },
    Blob, URL: { createObjectURL: blob => blob }, setTimeout: () => 1, clearTimeout() {}
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../web/app.js'), 'utf8'), context);
  const type = text => { ids.source.fire('beforeinput', { inputType: 'insertFromPaste' }); ids.source.value = text; ids.source.fire('input', { inputType: 'insertFromPaste' }); };
  const execute = action => buttons.find(b => b.dataset.action === action).fire('click');
  return { ids, doc, buttons, type, execute, copied, downloads, html, focused: () => focused };
}
test('七个独立文本操作，空编辑器也能校验字幕文件', () => {
  const ui = setup();
  assert.equal(ui.buttons.length, 7);
  assert.ok(ui.buttons.every(b => b.disabled));
  assert.equal(ui.ids.checkTiming.disabled, false);
  assert.equal(ui.ids.minGap.value, '200');
  assert.equal(ui.ids.prefixes.tag, 'input');
  assert.equal(ui.ids.prefixes.attrs.type, 'text');
  assert.ok(!ui.html.includes('整理一句，检查一句。'));
  const { version } = require('../package.json');
  assert.ok(ui.html.includes(`<span>无需登录 · 无需联网 · 不保存文案</span><span>字幕文案工作台v${version}</span>`));
  assert.equal(ui.ids.source.attrs.readonly, undefined);
  for (const id of ['output', 'example', 'process', 'prefixOn']) assert.equal(ui.ids[id], undefined);
  assert.ok(ui.html.indexOf('id="source"') < ui.html.indexOf('id="rules-title"'));
});
test('切换标签保留选区与滚动位置，校验页快捷键不触发文案撤销', () => {
  const { ids, doc, type, focused } = setup();
  type('长文');
  ids.rulesPanel.scrollTop = 410;
  ids.source.scrollTop = 230;
  ids.source.setSelectionRange(0, 1);
  ids.editorTab.fire('keydown', { key: 'ArrowRight' });
  assert.equal(focused(), ids.timingTab);
  assert.equal(ids.editorPanel.hidden, true);
  assert.equal(ids.timingPanel.hidden, false);
  doc.fire('keydown', { target: ids.checkTiming, key: 'z', metaKey: true });
  assert.equal(ids.source.value, '长文');
  ids.timingTab.fire('keydown', { key: 'Home' });
  assert.equal(ids.editorTab.attrs['aria-selected'], 'true');
  assert.equal(ids.source.selectionEnd, 1);
  assert.equal(ids.source.scrollTop, 230);
  assert.equal(ids.rulesPanel.scrollTop, 410);
  ids.undo.fire('click');
  assert.equal(ids.source.value, '');
});
test('行首行尾可单独填写，保留空白、缩进，整体撤销', () => {
  const { ids, type, execute } = setup();
  const original = '　甲  \n\t\n\n  乙\n';
  type(original);
  execute('affix');
  assert.equal(ids.linePrefix.attrs['aria-invalid'], 'true');
  ids.lineSuffix.value = '。';
  ids.lineSuffix.fire('input');
  assert.equal(ids.linePrefix.attrs['aria-invalid'], undefined);
  execute('affix');
  assert.equal(ids.source.value, '　甲。  \n\t\n\n  乙。\n');
  ids.undo.fire('click');
  assert.equal(ids.source.value, original);
  ids.linePrefix.value = '旁白：';
  ids.lineSuffix.value = '';
  execute('affix');
  assert.equal(ids.source.value, '　旁白：甲  \n\t\n\n  旁白：乙\n');
});
test('执行→手动微调→另一操作；每步直接更新，撤销重做准确', () => {
  const { ids, type, execute } = setup();
  type('旁白：不要\n\n老板：你好。世界。');
  ids.prefixes.value = '旁白：'; ids.replaceFrom.value = '老板：'; ids.replaceTo.value = '';
  execute('prefix'); assert.equal(ids.source.value, '\n老板：你好。世界。');
  type('\n老板：您好。世界。');
  execute('replace'); assert.equal(ids.source.value, '\n您好。世界。');
  ids.undo.fire('click'); assert.equal(ids.source.value, '\n老板：您好。世界。');
  ids.undo.fire('click'); assert.equal(ids.source.value, '\n老板：你好。世界。');
  ids.redo.fire('click'); assert.equal(ids.source.value, '\n老板：您好。世界。');
  execute('empty'); assert.equal(ids.source.value, '老板：您好。世界。');
});
test('未填写其他规则不阻止当前操作，参数错误不修改文本或历史', () => {
  const { ids, type, execute } = setup();
  type('【说明】\n甲。'); ids.rangeStart.value = '【'; ids.rangeEnd.value = '】';
  execute('range'); assert.equal(ids.source.value, '\n甲。');
  execute('replace'); assert.equal(ids.source.value, '\n甲。'); assert.equal(ids.notice.className, 'notice error');
  ids.undo.fire('click'); assert.equal(ids.source.value, '【说明】\n甲。');
});
test('切句和句末符号操作保持独立；可复制当前手调文本', async () => {
  const { ids, type, execute, copied } = setup();
  type('你好。世界。'); ids.minimum.value = '2';
  execute('split'); assert.equal(ids.source.value, '你好。\n世界。');
  execute('strip'); assert.equal(ids.source.value, '你好\n世界');
  type('你好\n世界呀'); ids.copy.fire('click');
  await Promise.resolve(); assert.equal(copied[0], '你好\n世界呀');
});
test('下载 TXT 包含手调后的完整文案，保留空白、选区和撤销历史', async () => {
  const { ids, type, downloads } = setup();
  assert.ok(ids.downloadText.disabled);
  const text = '　甲：你好！  \n\n\t乙：🌙\n';
  type('原文');
  type(text);
  ids.source.setSelectionRange(1, 3);
  assert.ok(!ids.downloadText.disabled);
  ids.downloadText.fire('click');
  assert.equal(downloads.length, 1);
  assert.match(downloads[0].name, /\.txt$/);
  assert.deepEqual(Buffer.from(await downloads[0].blob.arrayBuffer()), Buffer.from(text));
  assert.deepEqual([ids.source.selectionStart, ids.source.selectionEnd], [1, 3]);
  ids.undo.fire('click');
  assert.equal(ids.source.value, '原文');
  ids.clear.fire('click');
  assert.ok(ids.downloadText.disabled);
  ids.undo.fire('click');
  assert.ok(!ids.downloadText.disabled);
});
test('清空可撤销；文本编辑区快捷键由统一历史接管，参数输入保持原生撤销', () => {
  const { ids, doc, type } = setup();
  type('原文'); ids.clear.fire('click'); assert.equal(ids.source.value, '');
  doc.fire('keydown', { target: ids.source, key: 'z', metaKey: true }); assert.equal(ids.source.value, '原文');
  doc.fire('keydown', { target: ids.replaceFrom, key: 'z', metaKey: true }); assert.equal(ids.source.value, '原文');
  doc.fire('keydown', { target: ids.source, key: 'z', metaKey: true, shiftKey: true }); assert.equal(ids.source.value, '');
});

test('参数错误定位到相应输入框，修正后撤销错误标记，不改变正文', () => {
  const { ids, type, execute, focused } = setup();
  type('【说明】你好。');
  ids.rangeStart.value = '【';
  execute('range');
  assert.equal(focused(), ids.rangeEnd);
  assert.equal(ids.rangeEnd.attrs['aria-invalid'], 'true');
  assert.equal(ids.rangeEnd.attrs['aria-describedby'], 'notice');
  ids.rangeEnd.value = '】';
  ids.rangeEnd.fire('input');
  assert.equal(ids.rangeEnd.attrs['aria-invalid'], undefined);
  assert.equal(ids.rangeEnd.attrs['aria-describedby'], undefined);
  ids.minimum.value = '0';
  execute('split');
  assert.equal(focused(), ids.minimum);
  assert.equal(ids.source.value, '【说明】你好。');
  execute('range');
  assert.equal(ids.minimum.attrs['aria-invalid'], undefined);
  assert.equal(ids.source.value, '你好。');
});
