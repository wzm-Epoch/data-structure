(function (root) {
  'use strict';

  const esc = value => String(value ?? '—').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  const format = value => value !== null && typeof value === 'object' ? JSON.stringify(value) : value;
  const optionsOf = example => structuredClone(example.options);
  const initialText = value => typeof value === 'string' ? value : JSON.stringify(value);

  function readField(input, original) {
    if (typeof original === 'string') return input.value;
    if (typeof original === 'boolean') return input.checked;
    if (typeof original === 'number') {
      if (!/^[+-]?\d+$/.test(input.value.trim()) || !Number.isSafeInteger(Number(input.value))) {
        throw new Error(input.labels[0].textContent + '须填写整数。');
      }
      return Number(input.value);
    }
    let value;
    try { value = JSON.parse(input.value); }
    catch (_) { throw new Error(input.labels[0].textContent + '的 JSON 格式有误。'); }
    if (Array.isArray(original) ? !Array.isArray(value) : !value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(input.labels[0].textContent + (Array.isArray(original) ? '须为 JSON 数组。' : '须为 JSON 对象。'));
    }
    return value;
  }

  function diagram(rows) {
    return rows.map(([label, cells]) =>
      '<div class="cg-row"><strong>' + esc(label) + '</strong><div class="cg-strip">' +
      cells.map(cell => {
        const {key, value, note = '', states = []} = typeof cell === 'object' && cell !== null ? cell : {value: cell};
        return '<div class="cg-cell ' + states.map(s => 'cg-' + esc(s)).join(' ') + '">' +
          (key === undefined ? '' : '<small>' + esc(key) + '</small>') +
          '<span>' + esc(format(value)) + '</span>' +
          (note ? '<small>' + esc(note) + '</small>' : '') + '</div>';
      }).join('') + '</div></div>').join('');
  }

  function facts(items = []) {
    return items.length ? '<dl class="cg-facts">' + items.filter(([,v]) => v !== undefined).map(([k,v]) =>
      '<div><dt>' + esc(k) + '</dt><dd>' + esc(format(v)) + '</dd></div>').join('') + '</dl>' : '';
  }

  function saveFields(ids) {
    return ids.map(id => {
      const field = document.getElementById(id);
      return [field, field.type === 'checkbox' ? field.checked : field.value];
    });
  }

  function restoreFields(saved) {
    for (const [field, value] of saved) field[field.type === 'checkbox' ? 'checked' : 'value'] = value;
  }

  function mount(content, engine, handoff) {
    const panel = document.getElementById('view-concept');
    const $ = id => panel.querySelector('#cg-' + id);
    const old = document.createElement('details');
    old.className = 'cg-reference';
    const summary = document.createElement('summary');
    summary.textContent = '查阅原有概念与术语';
    old.append(summary, ...panel.childNodes);
    const guide = document.createElement('div');
    guide.className = 'concept-guide';
    guide.innerHTML =
      '<header class="cg-header"><div><h2>' + esc(content.title) + '</h2><p id="cg-location"></p></div><p id="cg-completed" aria-live="polite"></p></header>' +
      '<nav class="cg-toc" aria-label="导读目录">' + content.sections.map(([name], i) =>
        '<button type="button" data-part="' + i + '">' + esc(name) + '</button>').join('') + '</nav>' +
      content.sections.map(([name, text, visual], i) =>
        '<section class="cg-part" id="cg-part-' + i + '" aria-labelledby="cg-heading-' + i + '" hidden>' +
        '<h3 id="cg-heading-' + i + '" tabindex="-1">' + esc(name) + '</h3><div class="cg-reading">' +
        '<p>' + esc(text) + '</p>' + (visual ? '<div class="cg-visual" tabindex="0" aria-label="模型示意">' + diagram(visual) + '</div>' : '') +
        '</div><div id="cg-body-' + i + '"></div></section>').join('') +
      '<footer class="cg-nav"><button type="button" id="cg-back"></button><button type="button" id="cg-forward"></button></footer>';
    panel.replaceChildren(guide, old);
    const buttons = [...guide.querySelectorAll('[data-part]')];
    let part = 0, selected = 0, index = 0, trace, active, activeInput, draft;
    const completed = new Map();

    function updateProgress() {
      $('location').textContent = '第 ' + (part + 1) + ' / ' + buttons.length + ' 部分';
      $('completed').textContent = completed.size ? '本次导读已推演 ' + completed.size + ' 个案例' : '本次导读尚未推演到终态';
    }
    function go(next, focus = true) {
      part = next;
      buttons.forEach((button, i) => {
        $('part-' + i).hidden = i !== part;
        if (i === part) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      for (const [id, target, label] of [['back', part - 1, '上一节'], ['forward', part + 1, '下一节']]) {
        $(id).hidden = !content.sections[target];
        $(id).textContent = content.sections[target] ? label + ' · ' + content.sections[target][0] : '';
      }
      updateProgress();
      if (focus) $('heading-' + part).focus();
    }
    buttons.forEach((button, i) => button.onclick = () => go(i));
    $('back').onclick = () => go(part - 1);
    $('forward').onclick = () => go(part + 1);

    const entries = content.cases.map((example, i) => '<option value="' + i + '">' + esc(example.name) + '</option>').join('');
    $('body-3').innerHTML = '<label class="cg-case">实验案例<select id="cg-case">' + entries + '</select></label>' +
      '<p id="cg-observe"></p><form id="cg-form" novalidate><div id="cg-fields" class="cg-fields"></div>' +
      '<button type="submit" id="cg-apply">应用输入</button></form>' +
      '<p id="cg-error" class="cg-error" role="alert" hidden></p><p id="cg-dirty" hidden>还有输入未应用。步进与逐行入口沿用当前快照的输入。</p>' +
      '<div class="cg-controls"><button type="button" id="cg-prev">上一步</button><button type="button" id="cg-next">下一步</button>' +
      '<button type="button" id="cg-reset">重置</button></div><p id="cg-inputs" class="cg-inputs"></p>' +
      '<label class="cg-timeline">定位原始快照<input id="cg-timeline" type="range" min="0" value="0"></label><p id="cg-step" class="cg-step" aria-live="polite"></p><p id="cg-detail"></p>' +
      '<div id="cg-snapshot" class="cg-visual" tabindex="0" aria-label="当前执行后快照"></div><div id="cg-cost"></div>' +
      '<div class="cg-controls"><button type="button" id="cg-open">在逐行演示中打开</button>' +
      '<button type="button" id="cg-restore" hidden>恢复打开前的实验表单</button></div>';
    function render(animate = false) {
      const step = trace.steps[index];
      const observation = content.observe(trace, step);
      const state = index === 0 ? '尚未执行' : index === trace.steps.length - 1 ? '执行结束' : '执行后状态';
      $('step').textContent = index + ' / ' + (trace.steps.length - 1) + ' · ' + state +
        (step.line != null ? ' · C 第 ' + step.line + ' 行' : '') + ' · ' + (step.action || step.explanation);
      $('detail').textContent = [step.action ? step.explanation : '', step.detail, observation.note].filter(Boolean).join(' ');
      $('snapshot').innerHTML = diagram(observation.rows || []) + facts(observation.facts);
      if (animate && step.move && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const cell of $('snapshot').querySelectorAll('.cg-read,.cg-write')) {
          cell.animate([{outline:'3px solid currentColor',outlineOffset:'2px'}, {outline:'0 solid transparent',outlineOffset:'0'}], 280);
        }
      }
      $('timeline').value = index;
      $('timeline').setAttribute('aria-valuetext', index + ' / ' + (trace.steps.length - 1));
      $('prev').disabled = index === 0;
      $('next').disabled = index === trace.steps.length - 1;
      $('cost').replaceChildren();
      if (index && index === trace.steps.length - 1) {
        const text = typeof active.cost === 'function' ? active.cost(trace, step) : active.cost;
        const result = document.createElement('p');
        result.className = 'cg-result';
        result.textContent = text || '终态请对照上方输出和计数。';
        $('cost').append(result);
        completed.set(active.name, result.textContent);
        $('results').replaceChildren(...[...completed].map(([name, desc]) => {
          const li = document.createElement('li');
          li.textContent = name + ' · ' + desc;
          return li;
        }));
        $('seen').hidden = false;
        updateProgress();
      }
    }
    function generate(input, example) {
      const next = engine.generate(input);
      trace = next;
      active = example;
      const viewedInputs = example.fields?.map(([key, label]) => label + ' ' + initialText(input[key])).join(' · ') || '';
      $('inputs').textContent = '当前轨迹 · ' + example.name + (viewedInputs ? ' · ' + viewedInputs : '');
      $('error').hidden = true;
      $('dirty').hidden = true;
      index = 0;
      activeInput = input;
      $('timeline').max = trace.steps.length - 1;
      render();
    }
    function error(err) {
      $('error').textContent = err.message;
      $('error').hidden = false;
    }
    function choose(i) {
      const example = content.cases[i];
      try {
        selected = i;
        $('case').value = i;
        $('observe').textContent = example.observe;
        $('apply').hidden = !example.fields?.length;
        $('fields').replaceChildren(...(example.fields || []).map(([key, label]) => {
          const wrap = document.createElement('label');
          const value = example.options[key];
          const input = document.createElement(value && typeof value === 'object' ? 'textarea' : 'input');
          input.name = key;
          if (typeof value === 'boolean') { input.type = 'checkbox'; input.checked = value; }
          else {
            input.value = initialText(value);
            if (typeof value === 'number') input.inputMode = 'numeric';
            if (input.tagName === 'TEXTAREA') input.rows = 2;
          }
          wrap.append(document.createTextNode(label), input);
          return wrap;
        }));
        generate(optionsOf(example), example);
      } catch (err) {
        $('dirty').hidden = false;
        error(err);
      }
    }
    $('case').onchange = () => choose(Number($('case').value));
    $('form').oninput = () => { $('dirty').hidden = false; };
    $('form').onsubmit = event => {
      event.preventDefault();
      const example = content.cases[selected], input = optionsOf(example);
      try {
        for (const [key] of example.fields || []) input[key] = readField($('form').elements[key], input[key]);
        generate(input, example);
      } catch (err) { error(err); }
    };
    $('prev').onclick = () => { if (index > 0) { index--; render(); } };
    $('next').onclick = () => { if (index < trace.steps.length - 1) { index++; render(true); } };
    $('reset').onclick = () => { index = 0; render(); };
    $('timeline').oninput = () => { index = Number($('timeline').value); render(); };

    function open(input, view = 'demo', group) {
      const saved = saveFields(handoff.fields);
      const restoreState = handoff.save?.();
      const recover = () => { restoreState?.(); restoreFields(saved); handoff.restore?.(); };
      try {
        handoff.load(structuredClone(input));
        if (view === 'compare') handoff.compare?.(group, input);
        draft ??= recover;
        $('restore').hidden = false;
        const tab = document.getElementById('tab-' + view);
        tab.click();
        tab.focus();
      } catch (err) { recover(); error(err); }
    }
    $('open').onclick = () => open(activeInput);
    $('restore').onclick = () => {
      draft();
      draft = null;
      $('restore').hidden = true;
      $('open').focus();
    };

    for (const [i, prediction] of [[2, content.prediction], [4, content.transfer]]) {
      const host = $('body-' + i);
      for (const [question, choices, correct, reason] of prediction || []) {
        const h = document.createElement('h4');
        h.textContent = question;
        const group = document.createElement('div');
        group.className = 'cg-choices';
        const feedback = document.createElement('p');
        feedback.setAttribute('aria-live','polite');
        choices.forEach((choice, j) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = choice;
          button.setAttribute('aria-pressed','false');
          button.onclick = () => {
            for (const b of group.children) b.setAttribute('aria-pressed', String(b === button));
            feedback.textContent = (correct === j ? '判断正确。' : '再想一步。') + reason;
          };
          group.append(button);
        });
        host.append(h, group, feedback);
      }
    }
    const context = {
      diagram, facts, jump: go,
      showSnapshot(target, input, note) {
        const t = engine.generate(input);
        target.innerHTML = diagram(content.observe(t, t.steps[0]).rows) + (note ? '<p>' + esc(note) + '</p>' : '');
      }
    };
    content.decorate?.(context, $('body-1'), $('body-2'));
    $('body-4').insertAdjacentHTML('beforeend','<details id="cg-seen" hidden><summary>本次已观察的终态</summary><ul id="cg-results"></ul></details>');
    const nav = document.createElement('div');
    nav.className = 'cg-controls cg-follow';
    for (const [label, target] of content.links || []) {
      const link = document.createElement(typeof target === 'string' ? 'a' : 'button');
      link.textContent = label;
      if (typeof target === 'string') link.href = target;
      else {
        link.type = 'button';
        link.onclick = () => { go(3); choose(target.case); if (target.view && active === content.cases[target.case]) open(activeInput, target.view, target.group); };
      }
      nav.append(link);
    }
    $('body-4').append(nav);
    $('open').disabled = true;
    choose(0);
    $('open').disabled = !trace;
    go(0, false);
    const params = new URLSearchParams(location.search);
    const preset = params.get('guide-case');
    const i = content.cases.findIndex(example => example.id && example.id === preset);
    if (i >= 0) {
      choose(i);
      if (active === content.cases[i]) handoff.load(activeInput);
    } else if (location.hash === '#view-concept') document.getElementById('tab-concept').click();
  }
  root.ConceptGuide = {mount};
})(globalThis);
