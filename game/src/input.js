// Keyboard + mouse state, in canvas coordinates. One file, one job: input only.
export function attachInput(canvas) {
  const input = {
    mouseX: 640, mouseY: 200, mouseDown: false,
    keys: new Set(),
    pressed: new Set(), // keys pressed since last consume
    clicked: false,
  };
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('mousemove', (e) => { const p = toCanvas(e); input.mouseX = p.x; input.mouseY = p.y; });
  canvas.addEventListener('mousedown', (e) => { const p = toCanvas(e); input.mouseX = p.x; input.mouseY = p.y; input.mouseDown = true; input.clicked = true; });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => { input.keys.delete(e.code); });
  input.consumePressed = (code) => { const had = input.pressed.has(code); input.pressed.delete(code); return had; };
  input.consumeClick = () => { const c = input.clicked; input.clicked = false; return c; };
  input.endFrame = () => { input.pressed.clear(); input.clicked = false; };
  return input;
}
