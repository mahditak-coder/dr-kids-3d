/** لایه رابط کاربری: HUD، راهنما، انتخاب پاسخ، پایان مرحله و پایان بازی. */
export function createUI(handlers = {}) {
  const $ = (id) => document.getElementById(id);
  const els = {
    levelPill: $('level-pill'),
    stars: $('stars'),
    dots: $('dots'),
    instruction: $('instruction'),
    toolHint: $('tool-hint'),
    sheet: $('sheet'),
    toast: $('toast'),
    waitBar: $('wait-bar'),
    waitFill: $('wait-fill'),
    start: $('start-screen'),
    startButton: $('start-button'),
    levelScreen: $('level-screen'),
    levelStars: $('level-stars'),
    nextButton: $('next-button'),
    finalScreen: $('final-screen'),
    finalStars: $('final-stars'),
    restartButton: $('restart-button'),
    mute: $('mute'),
    speak: $('speak')
  };

  let toastTimer = null;

  els.startButton?.addEventListener('click', () => handlers.onStart?.());
  els.nextButton?.addEventListener('click', () => handlers.onNext?.());
  els.restartButton?.addEventListener('click', () => handlers.onRestart?.());
  els.mute?.addEventListener('click', () => handlers.onMute?.());
  els.speak?.addEventListener('click', () => handlers.onSpeak?.());

  function setLevel(level, index, total) {
    if (els.levelPill) els.levelPill.textContent = `مرحله ${toFa(index + 1)} از ${toFa(total)}`;
    if (els.dots) {
      els.dots.innerHTML = '';
      for (let i = 0; i < level.steps.length; i += 1) {
        const dot = document.createElement('span');
        dot.className = 'dot';
        els.dots.appendChild(dot);
      }
    }
    document.title = `${level.emoji} ${level.title} | دکتر کوچک`;
  }

  function setStep(step, state) {
    if (!step) return;
    if (els.instruction) els.instruction.textContent = step.hint || '';
    if (els.dots) {
      [...els.dots.children].forEach((dot, index) => {
        dot.classList.toggle('done', index < state.stepIndex);
        dot.classList.toggle('current', index === state.stepIndex);
      });
    }
    if (els.toolHint) {
      els.toolHint.textContent = state.selectedTool ? `ابزار انتخاب‌شده: ${toolLabel(state.selectedTool)}` : '';
    }
    renderWait(step, state);
    renderChooser(step);
  }

  function renderWait(step, state) {
    if (!els.waitBar) return;
    const isWait = step.type === 'wait';
    els.waitBar.hidden = !isWait;
    if (isWait) {
      const ratio = Math.min(1, state.waited / step.seconds);
      if (els.waitFill) els.waitFill.style.width = `${Math.round(ratio * 100)}%`;
    }
  }

  function renderChooser(step) {
    if (!els.sheet) return;
    if (step.type !== 'choose') {
      els.sheet.hidden = true;
      els.sheet.innerHTML = '';
      return;
    }
    els.sheet.hidden = false;
    els.sheet.innerHTML = `<p class="sheet-question">${escapeHtml(step.question)}</p><div class="sheet-options"></div>`;
    const host = els.sheet.querySelector('.sheet-options');
    for (const option of step.options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sheet-option';
      button.textContent = option.label;
      button.addEventListener('click', () => handlers.onChoose?.(option.id));
      host.appendChild(button);
    }
  }

  function showHint(message, type = 'info') {
    if (!els.toast) return;
    els.toast.hidden = false;
    els.toast.textContent = message;
    els.toast.className = `toast ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2600);
  }

  function setStars(total) {
    if (els.stars) els.stars.textContent = `${'★'.repeat(Math.min(total, 15))}${'☆'.repeat(Math.max(0, 15 - total))}`;
  }

  function showLevelComplete(stars) {
    if (els.levelStars) els.levelStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    if (els.levelScreen) els.levelScreen.hidden = false;
    if (els.nextButton) els.nextButton.textContent = 'مرحله بعد →';
  }

  function showFinal(total) {
    if (els.finalStars) els.finalStars.textContent = `${toFa(total)} ستاره از ${toFa(15)}`;
    if (els.finalScreen) els.finalScreen.hidden = false;
  }

  function hideOverlays() {
    for (const overlay of [els.start, els.levelScreen, els.finalScreen]) if (overlay) overlay.hidden = true;
  }

  function setMuted(muted) {
    if (els.mute) {
      els.mute.textContent = muted ? '🔇' : '🎵';
      els.mute.setAttribute('aria-pressed', String(muted));
    }
  }

  return { setLevel, setStep, showHint, setStars, showLevelComplete, showFinal, hideOverlays, setMuted };
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export function toFa(value) {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

const TOOL_NAMES = {
  thermometer: 'دماسنج',
  cotton: 'پنبه',
  bandage: 'چسب زخم',
  otoscope: 'معاینه گوش',
  toothbrush: 'مسواک',
  cup: 'لیوان',
  stethoscope: 'گوشی پزشکی',
  syrup: 'شربت'
};

function toolLabel(id) {
  return TOOL_NAMES[id] || id;
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
