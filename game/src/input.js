// input.js - pointer and keyboard input wiring for SUNPATCH GARDEN
// Converts DOM events to logical canvas coordinates and dispatches to handlers.

export function attachInput(canvas, handlers) {
  const pointer = handlers.pointer || (handlers.pointer = { x: -1, y: -1, inside: false });

  function toLogical(ev) {
    const rect = canvas.getBoundingClientRect();
    const layout = handlers.getLayout ? handlers.getLayout() : null;
    const W = layout ? layout.W : canvas.width;
    const H = layout ? layout.H : canvas.height;
    const scaleX = rect.width ? W / rect.width : 1;
    const scaleY = rect.height ? H / rect.height : 1;
    const x = (ev.clientX - rect.left) * scaleX;
    const y = (ev.clientY - rect.top) * scaleY;
    return { x, y };
  }

  function hitTest(x, y) {
    const layout = handlers.getLayout ? handlers.getLayout() : null;
    if (!layout) return null;
    // beds
    if (Array.isArray(layout.beds)) {
      for (let i = 0; i < layout.beds.length; i++) {
        const r = layout.beds[i];
        if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return { kind: 'bed', index: i };
        }
      }
    }
    // tools
    if (layout.tools) {
      for (const key of Object.keys(layout.tools)) {
        const r = layout.tools[key];
        if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return { kind: 'tool', tool: key };
        }
      }
    }
    // seeds
    if (layout.seeds) {
      for (const key of Object.keys(layout.seeds)) {
        const r = layout.seeds[key];
        if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return { kind: 'seed', cropId: key };
        }
      }
    }
    // next day
    if (layout.nextDay) {
      const r = layout.nextDay;
      if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return { kind: 'nextDay' };
      }
    }
    return null;
  }

  function onPointerMove(ev) {
    const p = toLogical(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = p.x >= 0 && p.y >= 0;
  }

  function onPointerLeave() {
    pointer.inside = false;
  }

  function onPointerDown(ev) {
    ev.preventDefault();
    const p = toLogical(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    if (handlers.onAnyClick) handlers.onAnyClick();
    const hit = hitTest(p.x, p.y);
    if (!hit) return;
    if (hit.kind === 'bed' && handlers.onBed) handlers.onBed(hit.index);
    else if (hit.kind === 'tool' && handlers.onTool) handlers.onTool(hit.tool);
    else if (hit.kind === 'seed' && handlers.onSeed) handlers.onSeed(hit.cropId);
    else if (hit.kind === 'nextDay' && handlers.onNextDay) handlers.onNextDay();
  }

  function onKeyDown(ev) {
    if (ev.repeat) return;
    const k = ev.key;
    if (k === '1' && handlers.onSeed) handlers.onSeed('sunmelon');
    else if (k === '2' && handlers.onSeed) handlers.onSeed('moonberry');
    else if (k === '3' && handlers.onSeed) handlers.onSeed('starcarrot');
    else if (k === 'c' || k === 'C') { if (handlers.onTool) handlers.onTool('can'); }
    else if (k === 'v' || k === 'V') { if (handlers.onTool) handlers.onTool('seed'); }
    else if (k === 'h' || k === 'H') { if (handlers.onTool) handlers.onTool('harvest'); }
    else if (k === 's' || k === 'S') { if (handlers.onTool) handlers.onTool('sell'); }
    else if (k === 'n' || k === 'N' || k === 'Enter') {
      if (handlers.onNextDay) handlers.onNextDay();
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);

  return function detach() {
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('keydown', onKeyDown);
  };
}
