// Input: the pointer in sheet coordinates, and the few keys the harbor answers to. A click on
// either picture is a guess; H asks for a hint; P pauses; Enter or Space turns a page.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;

export function createInput(canvas, toSheet) {
  const state = { pointer: null, actions: 0, pressed: new Set() };

  function sheetPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return toSheet(event.clientX - rect.left, event.clientY - rect.top);
  }

  canvas.addEventListener('pointermove', (event) => {
    state.pointer = sheetPoint(event);
  });
  canvas.addEventListener('pointerleave', () => {
    state.pointer = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    state.pointer = sheetPoint(event);
    if (event.detail > 1) return; // a double click is one guess, not two
    state.actions |= ACTION_CONFIRM;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === 'h' || event.key === 'H') state.actions |= ACTION_HINT;
    else if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') state.actions |= ACTION_PAUSE;
    else if (event.key === 'Enter' || event.key === ' ') {
      state.actions |= ACTION_CONFIRM;
      event.preventDefault();
    }
  });

  return {
    pointer: () => state.pointer,
    takeActions: () => {
      const actions = state.actions;
      state.actions = 0;
      return actions;
    },
  };
}
