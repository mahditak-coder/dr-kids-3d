import { LEVELS } from './levels.mjs';
import * as logic from './logic.mjs';
import { createWorld } from './scene.mjs';
import { createUI } from './ui.mjs';
import { playSound, speak, toggleMute, isMuted } from './audio.mjs';

const stage = document.getElementById('stage');
let state = logic.createState(LEVELS);
let playing = false;
let waitTimer = null;
let waitKey = null;

const ui = createUI({ onStart, onNext, onRestart, onChoose, onMute, onSpeak });

let world;
try {
  world = createWorld(stage, { onPick: handlePick });
} catch (error) {
  world = { setTools() {}, setSelectedTool() {}, react() {}, dispose() {} };
  ui.showHint('مرورگر شما نمایش سه‌بعدی را پشتیبانی نمی‌کند؛ از Chrome یا Firefox جدید استفاده کنید.', 'error');
  console.error('[game] WebGL failed:', error);
}

function levelTools(level) {
  const ids = [];
  for (const step of level.steps) if (step.tool) ids.push(step.tool);
  return ids;
}

function refresh({ resetTools = false } = {}) {
  const level = logic.currentLevel(state, LEVELS);
  const step = logic.currentStep(state, LEVELS);
  ui.setLevel(level, state.levelIndex, LEVELS.length);
  ui.setStars(state.totalStars);
  if (resetTools) world.setTools(levelTools(level));
  world.setSelectedTool(state.selectedTool);
  ui.setStep(step, state);
  scheduleWait();
  writeDebug({ action: 'refresh' });
}

const params = new URLSearchParams(window.location.search);
const debugMode = params.get('debug') === '1';

function writeDebug(extra = {}) {
  if (!debugMode) return;
  let output = document.getElementById('debug-output');
  if (!output) {
    output = document.createElement('pre');
    output.id = 'debug-output';
    output.hidden = true;
    document.body.appendChild(output);
  }
  output.textContent = JSON.stringify({
    level: state.levelIndex + 1,
    step: state.stepIndex,
    selectedTool: state.selectedTool,
    levelComplete: state.levelComplete,
    finished: state.finished,
    tools: world.debugTools ? world.debugTools() : [],
    ...extra
  });
}

function scheduleWait() {
  const step = logic.currentStep(state, LEVELS);
  const key = playing && step?.type === 'wait' ? `${state.levelIndex}:${state.stepIndex}` : null;
  if (key === waitKey) return;
  clearInterval(waitTimer);
  waitTimer = null;
  waitKey = key;
  if (!key) return;
  waitTimer = setInterval(() => {
    apply(logic.dispatch(state, { type: 'tick', seconds: 0.25 }, LEVELS), { quiet: true });
  }, 250);
}

function apply(result, { quiet = false } = {}) {
  state = result.state;
  if (result.effect) {
    playSound(result.effect);
    world.react(result.effect);
  }
  if (!result.ok && !quiet) ui.showHint(result.message, 'error');
  if (state.levelComplete) {
    clearInterval(waitTimer);
    waitTimer = null;
    waitKey = null;
    playSound('levelup');
    ui.showLevelComplete(state.starsByLevel[state.starsByLevel.length - 1]);
    return;
  }
  ui.setStars(state.totalStars);
  world.setSelectedTool(state.selectedTool);
  ui.setStep(logic.currentStep(state, LEVELS), state);
  scheduleWait();
  writeDebug({ action: 'apply', ok: result.ok, message: result.message });
}

function handlePick(pick) {
  if (!playing || state.levelComplete || state.finished) return;
  if (pick.type === 'tool') apply(logic.dispatch(state, { type: 'selectTool', tool: pick.id }, LEVELS));
  else if (pick.type === 'target') apply(logic.dispatch(state, { type: 'tap', target: pick.id }, LEVELS));
}

function onStart() {
  playing = true;
  ui.hideOverlays();
  playSound('click');
  refresh({ resetTools: true });
  const level = logic.currentLevel(state, LEVELS);
  speak(level.intro);
}

function onNext() {
  state = logic.nextLevel(state, LEVELS);
  if (state.finished) {
    playing = false;
    ui.showFinal(state.totalStars);
    playSound('levelup');
    return;
  }
  ui.hideOverlays();
  refresh({ resetTools: true });
  speak(logic.currentLevel(state, LEVELS).intro);
}

function onRestart() {
  state = logic.restart(LEVELS);
  ui.hideOverlays();
  playing = true;
  refresh({ resetTools: true });
}

function onChoose(option) {
  if (!playing) return;
  apply(logic.dispatch(state, { type: 'choose', option }, LEVELS));
}

function onMute() {
  ui.setMuted(toggleMute());
}

function onSpeak() {
  const step = logic.currentStep(state, LEVELS);
  speak(step?.hint || logic.currentLevel(state, LEVELS)?.intro || '');
}

ui.setMuted(isMuted());
refresh();

if (params.get('autostart') === '1') onStart();
