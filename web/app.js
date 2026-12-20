function downloadTextFile(text, filename) {
  const anchor = document.createElement('a');
  anchor.download = filename;
  anchor.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
}

(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const editor = $('source'), engine = window.SubtitleEngine;
  const history = new window.TextHistory(view());
  const titles = { empty: '移除空行', prefix: '移除指定开头的行', replace: '替换文本', range: '移除指定片段', split: '按标点切分短句', strip: '去除句末标点', affix: '添加行首与行尾' };
  const initialNotice = $('notice').textContent;
  const tabs = [$('editorTab'), $('timingTab')];
  let editorScroll = 0, rulesScroll = 0;
  function switchTab(selected) {
    const editing = selected === tabs[0];
    if (editing === !$('editorPanel').hidden) return;
    if (!editing) {
      editorScroll = editor.scrollTop;
      rulesScroll = $('rulesPanel').scrollTop;
    }
    for (const tab of tabs) {
      tab.setAttribute('aria-selected', String(tab === selected));
      tab.tabIndex = tab === selected ? 0 : -1;
    }
    $('editorIntro').hidden = $('editorPanel').hidden = !editing;
    $('timingPanel').hidden = editing;
    if (editing) {
      editor.scrollTop = editorScroll;
      $('rulesPanel').scrollTop = rulesScroll;
    }
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => switchTab(tab));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[1] : tabs.find(t => t !== tab);
      switchTab(next);
      next.focus();
    });
  }
  let statsTimer, invalidField;
  const fields = {
    prefix: ['prefixes'],
    replace: ['replaceFrom'],
    range: ['rangeStart', 'rangeEnd'],
    split: ['splitPunctuation', 'minimum'],
    strip: ['stripPunctuation'],
    affix: ['linePrefix', 'lineSuffix']
  };
  function clearError() {
    if (!invalidField) return;
    invalidField.removeAttribute('aria-invalid');
    invalidField.removeAttribute('aria-describedby');
    invalidField = null;
  }
  function flagField(action) {
    const id = fields[action]?.find(name => {
      const value = $(name).value;
      if (action === 'affix') return !$('linePrefix').value && !$('lineSuffix').value;
      if (name === 'minimum') {
        const n = Number(value);
        return !Number.isInteger(n) || n < 1 || n > 10000;
      }
      if (['replaceFrom', 'rangeStart', 'rangeEnd'].includes(name)) return !value;
      return !value.trim();
    });
    if (!id) return;
    invalidField = $(id);
    invalidField.setAttribute('aria-invalid', 'true');
    invalidField.setAttribute('aria-describedby', 'notice');
    invalidField.focus();
  }
  for (const id of Object.values(fields).flat()) {
    $(id).addEventListener('input', () => {
      if (invalidField === $(id) || (invalidField === $('linePrefix') && id === 'lineSuffix')) notify(initialNotice);
    });
  }
  function view() { return { text: editor.value, start: editor.selectionStart, end: editor.selectionEnd, scroll: editor.scrollTop }; }
  function notify(message, type = '') {
    clearError();
    $('notice').textContent = message;
    $('notice').className = 'notice ' + type;
  }
  function refresh(immediate = false) {
    $('undo').disabled = !history.canUndo;
    $('redo').disabled = !history.canRedo;
    $('copy').disabled = !editor.value.length;
    $('downloadText').disabled = !editor.value.length;
    $('clear').disabled = !editor.value.length;
    document.querySelectorAll('[data-action]').forEach(button => { button.disabled = !editor.value.length; });
    clearTimeout(statsTimer);
    const updateStats = () => { $('textStats').textContent = `${engine.count(editor.value).toLocaleString('zh-CN')} 字 · ${editor.value ? engine.normalize(editor.value).split('\n').length.toLocaleString('zh-CN') : 0} 行`; };
    if (immediate) updateStats(); else statsTimer = setTimeout(updateStats, 120);
  }
  function restore(snapshot) {
    editor.value = snapshot.text;
    editor.focus();
    editor.setSelectionRange(snapshot.start, snapshot.end);
    editor.scrollTop = snapshot.scroll;
    refresh(true);
  }
  function changeText(text) {
    history.updateView(view());
    const oldView = view();
    const next = { text, start: Math.min(oldView.start, text.length), end: Math.min(oldView.end, text.length), scroll: oldView.scroll };
    const changed = history.commit(next);
    if (changed) restore(next);
    return changed;
  }
  function undo() {
    if (!history.canUndo) return;
    history.updateView(view()); restore(history.undo());
    $('historyStatus').textContent = '已撤销'; notify('已撤销上一次修改，可继续编辑或重做。');
  }
  function redo() {
    if (!history.canRedo) return;
    history.updateView(view()); restore(history.redo());
    $('historyStatus').textContent = '已重做'; notify('已恢复上一次修改。');
  }
  function options(action) {
    switch (action) {
      case 'prefix': return { values: $('prefixes').value, ignoreIndent: $('ignoreIndent').checked };
      case 'replace': return { from: $('replaceFrom').value, to: $('replaceTo').value };
      case 'range': return { start: $('rangeStart').value, end: $('rangeEnd').value };
      case 'split': return { punctuation: $('splitPunctuation').value, minimum: Number($('minimum').value), keep: $('keep').checked };
      case 'strip': return { punctuation: $('stripPunctuation').value };
      case 'affix': return { prefix: $('linePrefix').value, suffix: $('lineSuffix').value };
      default: return {};
    }
  }
  function execute(action) {
    if (!editor.value.length) { notify('请先粘贴或输入文案。', 'error'); editor.focus(); return; }
    if (editor.value.length > 500000) { notify('单次最多支持 50 万个 UTF-16 字符，请分段处理。', 'error'); return; }
    try {
      const result = engine.execute(editor.value, action, options(action));
      const changed = changeText(result.text);
      $('historyStatus').textContent = changed ? `最近操作：${titles[action]}` : '文本未变化';
      const message = changed ? `已执行「${titles[action]}」。${result.text ? '请检查并微调，再选择下一项操作。' : '当前文本已清空，可点击「撤销」恢复。'}` : `已执行「${titles[action]}」，没有需要修改的内容。`;
      notify(message + (result.warnings.length ? ' ' + result.warnings.join(' ') : ''), result.warnings.length ? 'warn' : '');
    } catch (error) {
      notify(error.message || '执行失败，请检查参数。', 'error');
      flagField(action);
    }
  }
  document.querySelectorAll('[data-action]').forEach(button => {
    const action = button.dataset.action;
    button.setAttribute('aria-label', titles[action] + '：执行');
    button.addEventListener('click', () => execute(action));
  });
  editor.addEventListener('beforeinput', event => {
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      // Also handles browser Edit-menu undo/redo when beforeinput is cancelable.
      if (event.cancelable) { event.preventDefault(); (event.inputType === 'historyUndo' ? undo : redo)(); }
    } else history.updateView(view());
  });
  editor.addEventListener('input', event => {
    const group = ['insertText', 'insertCompositionText', 'insertFromComposition', 'deleteContentBackward', 'deleteContentForward'].includes(event.inputType) ? (event.inputType.startsWith('insert') ? 'typing' : event.inputType) : '';
    history.commit(view(), group);
    $('historyStatus').textContent = '手动编辑';
    notify('可继续微调，或执行右侧任意一项操作。');
    refresh();
  });
  editor.addEventListener('select', () => history.updateView(view()));
  editor.addEventListener('blur', () => history.updateView(view()));
  $('undo').addEventListener('click', undo);
  $('redo').addEventListener('click', redo);
  $('clear').addEventListener('click', () => {
    if (changeText('')) { $('historyStatus').textContent = '已清空'; notify('文案已清空，可点击「撤销」恢复。'); }
  });
  $('downloadText').addEventListener('click', () => {
    if (!editor.value.length) return;
    try {
      downloadTextFile(editor.value, '简句文案.txt');
      notify('已发起 TXT 下载。');
    } catch {
      notify('无法下载 TXT，请复制全文后手动保存。', 'error');
    }
  });
  $('copy').addEventListener('click', async () => {
    if (!editor.value.length) return;
    const text = editor.value;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('fallback');
      await navigator.clipboard.writeText(text); notify('已复制当前全文。');
    } catch {
      const previous = view();
      editor.focus(); editor.select();
      if (document.execCommand('copy')) {
        editor.setSelectionRange(previous.start, previous.end); editor.scrollTop = previous.scroll;
        notify('已复制当前全文。');
      } else notify('自动复制未获允许，全文已选中，请按 ⌘C / Ctrl+C 复制。', 'warn');
    }
  });
  document.addEventListener('keydown', event => {
    if ($('editorPanel').hidden || !(event.metaKey || event.ctrlKey) || event.altKey || event.isComposing) return;
    const target = event.target;
    if (target !== editor && (target?.matches?.('input, textarea, [contenteditable="true"]'))) return;
    const key = event.key.toLowerCase();
    if (key === 'z' || (key === 'y' && event.ctrlKey)) {
      event.preventDefault();
      ((key === 'y' || event.shiftKey) ? redo : undo)();
    }
  });
  refresh(true);
})();
