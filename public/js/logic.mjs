import { LEVELS, TOOL_LABELS } from './levels.mjs';

/** حالت اولیه بازی. تمام تغییرها بدون جهش (immutable) انجام می‌شود. */
export function createState(levels = LEVELS) {
  return {
    levelIndex: 0,
    stepIndex: 0,
    selectedTool: null,
    taps: 0,
    waited: 0,
    mistakes: 0,
    starsByLevel: [],
    totalStars: 0,
    levelComplete: false,
    finished: levels.length === 0
  };
}

export function currentLevel(state, levels = LEVELS) {
  return levels[state.levelIndex] || null;
}

export function currentStep(state, levels = LEVELS) {
  const level = currentLevel(state, levels);
  return level?.steps[state.stepIndex] || null;
}

export function progress(state, levels = LEVELS) {
  const level = currentLevel(state, levels);
  return {
    levelNumber: Math.min(state.levelIndex + 1, levels.length),
    levelTotal: levels.length,
    stepNumber: (level?.steps.length ? state.stepIndex + 1 : 0),
    stepTotal: level?.steps.length || 0
  };
}

export function starsForMistakes(mistakes) {
  if (mistakes === 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}

function advance(state, levels) {
  const level = currentLevel(state, levels);
  const nextStep = state.stepIndex + 1;
  if (nextStep < level.steps.length) {
    return { ...state, stepIndex: nextStep, taps: 0, waited: 0 };
  }
  const stars = starsForMistakes(state.mistakes);
  return {
    ...state,
    levelComplete: true,
    starsByLevel: [...state.starsByLevel, stars],
    totalStars: state.totalStars + stars
  };
}

function mistake(state, message) {
  return {
    state: { ...state, mistakes: state.mistakes + 1 },
    ok: false,
    message,
    effect: 'error'
  };
}

/**
 * یک اقدام بازیکن را پردازش می‌کند.
 * actions: selectTool | tap | choose | tick
 */
export function dispatch(state, action, levels = LEVELS) {
  if (state.finished || state.levelComplete) {
    return { state, ok: false, message: 'مرحله تمام شده است', effect: null };
  }
  const step = currentStep(state, levels);
  if (!step) return { state, ok: false, message: 'گامی وجود ندارد', effect: null };

  if (action.type === 'selectTool') {
    if (step.type !== 'selectTool') {
      // Kids may pick up a tool early: allow it when it is the right one.
      if (step.type === 'tapTarget' && action.tool === step.tool) {
        return { state: { ...state, selectedTool: action.tool }, ok: true, message: 'ابزار انتخاب شد', effect: 'tap' };
      }
      return { state, ok: false, message: 'الان نیازی به انتخاب ابزار نیست', effect: null };
    }
    if (action.tool !== step.tool) {
      return mistake(state, `این ابزار مناسب نیست. ${step.hint}`);
    }
    return {
      state: advance({ ...state, selectedTool: action.tool }, levels),
      ok: true,
      message: `${TOOL_LABELS[action.tool] || 'ابزار'} انتخاب شد`,
      effect: 'success'
    };
  }

  if (action.type === 'tap') {
    if (step.type !== 'tapTarget') return mistake(state, 'الان جای مناسبی برای لمس نیست');
    if (state.selectedTool !== step.tool) {
      return mistake(state, `اول ${TOOL_LABELS[step.tool] || 'ابزار درست'} را انتخاب کن`);
    }
    if (action.target !== step.target) return mistake(state, 'این جای بدن نیست. دوباره امتحان کن');
    const taps = state.taps + 1;
    if (taps >= (step.count || 1)) {
      return {
        state: advance({ ...state, taps: 0 }, levels),
        ok: true,
        message: 'آفرین! درست انجام دادی',
        effect: 'success'
      };
    }
    return { state: { ...state, taps }, ok: true, message: `${taps}/${step.count} انجام شد`, effect: 'tap' };
  }

  if (action.type === 'choose') {
    if (step.type !== 'choose') return mistake(state, 'الان انتخابی لازم نیست');
    if (action.option !== step.correct) return mistake(state, step.hint || 'دوباره فکر کن');
    return {
      state: advance(state, levels),
      ok: true,
      message: 'عالی بود!',
      effect: 'success'
    };
  }

  if (action.type === 'tick') {
    if (step.type !== 'wait') return mistake(state, 'الان انتظاری لازم نیست');
    const waited = state.waited + Number(action.seconds || 0);
    if (waited >= step.seconds) {
      return {
        state: advance({ ...state, waited: 0 }, levels),
        ok: true,
        message: 'دما خوانده شد',
        effect: 'success'
      };
    }
    return { state: { ...state, waited }, ok: true, message: 'در حال اندازه‌گیری…', effect: 'wait' };
  }

  return mistake(state, 'اقدام ناشناخته');
}

/** رفتن به مرحله بعد پس از تکمیل مرحله فعلی. */
export function nextLevel(state, levels = LEVELS) {
  if (!state.levelComplete) return state;
  const levelIndex = state.levelIndex + 1;
  if (levelIndex >= levels.length) return { ...state, finished: true };
  return {
    ...state,
    levelIndex,
    stepIndex: 0,
    selectedTool: null,
    taps: 0,
    waited: 0,
    mistakes: 0,
    levelComplete: false
  };
}

export function restart(levels = LEVELS) {
  return createState(levels);
}
