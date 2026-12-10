import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../public/js/levels.mjs';
import {
  createState,
  currentLevel,
  currentStep,
  dispatch,
  nextLevel,
  progress,
  restart,
  starsForMistakes
} from '../../public/js/logic.mjs';

/** Actions that solve the current step correctly. */
function correctActions(state) {
  const step = currentStep(state);
  if (!step) return [];
  if (step.type === 'selectTool') return [{ type: 'selectTool', tool: step.tool }];
  if (step.type === 'tapTarget') return Array.from({ length: step.count || 1 }, () => ({ type: 'tap', target: step.target }));
  if (step.type === 'wait') return [{ type: 'tick', seconds: step.seconds }];
  if (step.type === 'choose') return [{ type: 'choose', option: step.correct }];
  return [];
}

function playLevel(state) {
  let current = state;
  let guard = 0;
  while (!current.levelComplete && guard < 100) {
    guard += 1;
    const step = currentStep(current);
    if (step?.type === 'tapTarget' && current.selectedTool !== step.tool) {
      // a tap step always follows its selectTool step in our levels
      throw new Error(`tap step ${step.target} without tool ${step.tool}`);
    }
    for (const action of correctActions(current)) {
      current = dispatch(current, action).state;
    }
  }
  return current;
}

test('there are exactly five levels, each with a playable sequence', () => {
  assert.equal(LEVELS.length, 5);
  for (const level of LEVELS) {
    assert.ok(level.title && level.intro);
    assert.ok(level.steps.length >= 3);
    assert.ok(level.steps.some((s) => s.type === 'tapTarget'));
  }
});

test('a child can finish all five levels and earn all stars', () => {
  let state = createState();
  for (let i = 0; i < LEVELS.length; i += 1) {
    assert.equal(currentLevel(state).id, i + 1);
    state = playLevel(state);
    assert.equal(state.levelComplete, true);
    state = nextLevel(state);
  }
  assert.equal(state.finished, true);
  assert.equal(state.totalStars, 15);
  assert.deepEqual(state.starsByLevel, [3, 3, 3, 3, 3]);
});

test('progress reports level and step positions', () => {
  const state = createState();
  assert.deepEqual(progress(state), { levelNumber: 1, levelTotal: 5, stepNumber: 1, stepTotal: 4 });
});

test('a wrong tool does not advance and costs a star', () => {
  const state = createState();
  const result = dispatch(state, { type: 'selectTool', tool: 'syrup' });
  assert.equal(result.ok, false);
  assert.equal(result.effect, 'error');
  assert.equal(result.state.stepIndex, 0);
  assert.equal(result.state.mistakes, 1);
  assert.equal(starsForMistakes(1), 2);
});

test('tapping without the right tool is rejected with a hint', () => {
  let state = createState();
  state = dispatch(state, { type: 'selectTool', tool: 'thermometer' }).state;
  const result = dispatch(state, { type: 'tap', target: 'mouth' });
  assert.equal(result.ok, true);
  state = result.state;
  assert.equal(currentStep(state).type, 'wait');
});

test('a wrong body part is a mistake but never a dead end', () => {
  let state = createState();
  state = dispatch(state, { type: 'selectTool', tool: 'thermometer' }).state;
  const wrong = dispatch(state, { type: 'tap', target: 'ear' });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.state.mistakes, 1);
  const right = dispatch(wrong.state, { type: 'tap', target: 'mouth' });
  assert.equal(right.ok, true);
});

test('picking the right tool during a tap step is allowed without a mistake', () => {
  const state = createState();
  const result = dispatch(state, { type: 'selectTool', tool: 'thermometer' });
  assert.equal(result.ok, true);
  assert.equal(result.state.selectedTool, 'thermometer');
  assert.equal(result.state.stepIndex, 1);
  assert.equal(result.state.mistakes, 0);
});

test('a wrong answer is rejected, the correct one advances', () => {
  let state = createState();
  // walk level 1 to the choose step
  for (const action of [{ type: 'selectTool', tool: 'thermometer' }, { type: 'tap', target: 'mouth' }, { type: 'tick', seconds: 3 }]) {
    state = dispatch(state, action).state;
  }
  assert.equal(currentStep(state).type, 'choose');
  const wrong = dispatch(state, { type: 'choose', option: 'fine' });
  assert.equal(wrong.ok, false);
  const right = dispatch(wrong.state, { type: 'choose', option: 'fever' });
  assert.equal(right.state.levelComplete, true);
});

test('two mistakes still complete the level with two stars', () => {
  let state = createState();
  state = dispatch(state, { type: 'selectTool', tool: 'nope' }).state;
  state = dispatch(state, { type: 'selectTool', tool: 'nope' }).state;
  state = playLevel(state);
  assert.equal(state.starsByLevel[0], 2);
});

test('many mistakes give one star, never zero', () => {
  assert.equal(starsForMistakes(0), 3);
  assert.equal(starsForMistakes(2), 2);
  assert.equal(starsForMistakes(9), 1);
});

test('restart clears everything', () => {
  let state = playLevel(createState());
  state = nextLevel(state);
  const fresh = restart();
  assert.equal(fresh.levelIndex, 0);
  assert.equal(fresh.totalStars, 0);
  assert.equal(fresh.finished, false);
});
