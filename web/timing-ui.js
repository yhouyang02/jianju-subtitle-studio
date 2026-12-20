(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const timing = window.SubtitleTiming;
  const fileInput = $('timingFile'), minimum = $('minGap'), check = $('checkTiming');
  const dialog = $('repairDialog'), status = $('timingStatus');
  const filePrompt = $('fileLabel').textContent;
  let parsed, report, corrected;

  function show(message, error = false) {
    status.textContent = message;
    status.classList.toggle('error', error);
    if (message) status.scrollIntoView({ block: 'nearest' });
  }

  function reset() {
    report = corrected = null;
    $('downloads').hidden = true;
    $('issueList').replaceChildren();
    minimum.removeAttribute('aria-invalid');
    show('');
  }

  fileInput.addEventListener('change', async () => {
    reset();
    parsed = null;
    const file = fileInput.files[0];
    $('fileLabel').textContent = file ? file.name : filePrompt;
    check.disabled = false;
    if (!file) return;
    if (fileInput.files.length !== 1) return show('请一次选择一个字幕文件。', true);
    if (!/\.(lrc|txt)$/i.test(file.name)) return show('格式错误：请选择 LRC 或 TXT 文件。', true);
    if (file.size > 5 * 1024 * 1024) return show('文件超过 5 MB，请分段校验。', true);
    check.disabled = true;
    try {
      const bytes = await file.arrayBuffer();
      if (fileInput.files[0] !== file) return;
      const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
      parsed = timing.parse(source);
      show(`已读取 ${parsed.cues.length} 句字幕。`);
    } catch (error) {
      if (fileInput.files[0] !== file) return;
      show(error instanceof TypeError ? '格式错误：请选择 UTF-8 编码的字幕文件。' : error.message, true);
    } finally {
      if (fileInput.files[0] === file) check.disabled = false;
    }
  });

  minimum.addEventListener('input', () => {
    if (parsed || !fileInput.files.length) reset();
  });

  check.addEventListener('click', () => {
    if (!parsed) {
      if (!fileInput.files.length) show('请先选择字幕文件。', true);
      fileInput.focus();
      return;
    }
    reset();
    if (!/^\d+$/.test(minimum.value) || !Number.isSafeInteger(Number(minimum.value))) {
      minimum.setAttribute('aria-invalid', 'true');
      minimum.focus();
      return show('最小间隔请输入非负整数（ms）。', true);
    }
    report = timing.check(parsed, Number(minimum.value));
    const count = parsed.cues.length - 1;
    if (!count) return show('只有一句字幕，无需校验间隔。');
    if (!report.issues.length) return show(`校验通过：${count} 处间隔均不小于 ${report.minimum} ms。未修改文件。`);
    const summary = `${count} 处间隔中有 ${report.issues.length} 处不足 ${report.minimum} ms。`;
    show(summary + '未修改文件。');
    $('repairSummary').textContent = summary + `仅将这些间隔补至 ${report.minimum} ms。`;
    $('repairError').textContent = '';
    dialog.querySelector('details').open = false;
    appendIssues();
    dialog.showModal();
  });

  // Prepare the first page before opening the dialog, then append as needed.
  const list = $('issueList');
  function appendIssues() {
    const offset = list.childElementCount;
    for (const { index, gap } of report.issues.slice(offset, offset + 100)) {
      const li = document.createElement('li');
      const duration = gap < 0 ? `重叠 ${-gap} ms` : `${gap} ms`;
      li.textContent = `第 ${index} 句 → 第 ${index + 1} 句：${duration}`;
      list.append(li);
    }
  }
  list.addEventListener('scroll', () => {
    if (report && list.scrollTop + list.clientHeight >= list.scrollHeight - 40) appendIssues();
  });

  dialog.addEventListener('change', () => { $('repairError').textContent = ''; });
  $('cancelRepair').addEventListener('click', () => dialog.close());
  $('applyRepair').addEventListener('click', () => {
    try {
      corrected = timing.repair(report, dialog.querySelector('input:checked').value);
      dialog.close();
      $('downloads').hidden = false;
      show(`已将 ${report.issues.length} 处间隔修正为 ${report.minimum} ms。请选择下载格式。`);
      $('saveLrc').focus();
    } catch (error) {
      $('repairError').textContent = error.message;
    }
  });

  for (const button of dialog.querySelectorAll('.help')) {
    button.addEventListener('click', () => {
      button.focus();
      button.classList.remove('dismissed');
    });
    button.addEventListener('pointerenter', () => button.classList.remove('dismissed'));
    button.addEventListener('blur', () => button.classList.remove('dismissed'));
  }
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const help = dialog.querySelector('.help:not(.dismissed):is(:focus, :hover)');
    if (help) {
      event.preventDefault();
      help.classList.add('dismissed');
    }
  });

  function download(extension) {
    if (!corrected) return;
    const anchor = document.createElement('a');
    anchor.download = fileInput.files[0].name.replace(/\.[^.]+$/, '') + '-修正.' + extension;
    anchor.href = URL.createObjectURL(new Blob([corrected], { type: 'text/plain;charset=utf-8' }));
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
  }
  $('saveLrc').addEventListener('click', () => download('lrc'));
  $('saveTxt').addEventListener('click', () => download('txt'));
})();
