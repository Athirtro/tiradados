/**
 * Prototipo 3: ruleta vertical + valor central glitch (ascii.rest).
 * Minimalista B/N. Sin fondo, sin textos extra.
 */
(() => {
  'use strict';

  const DICE = [2, 4, 6, 8, 10, 12, 20, 100];
  const ITEM_H_DEFAULT = 70;

  // ---------- RNG ----------
  function safeRoll(sides) {
    const c = window.crypto || window.msCrypto;
    if (c && typeof c.getRandomValues === 'function') {
      const maxUint = 0xFFFFFFFF;
      const limit = Math.floor((maxUint + 1) / sides) * sides;
      const buf = new Uint32Array(1);
      let x;
      do {
        c.getRandomValues(buf);
        x = buf[0];
      } while (x >= limit);
      return (x % sides) + 1;
    }
    return Math.floor(Math.random() * sides) + 1;
  }

  // ---------- DOM ----------
  const pickerWindow = document.getElementById('picker-window');
  const pickerTrack = document.getElementById('picker-track');
  const resultGlitch = document.getElementById('result-glitch');

  let index = DICE.indexOf(20);
  if (index < 0) index = 0;
  let offset = 0; // px de arrastre en curso
  let dragging = false;
  let pointerId = null;
  let startY = 0;
  let startOffset = 0;
  let moved = false;
  let lastWheelAt = 0;

  function itemH() {
    const first = pickerTrack.querySelector('.picker-item');
    return first ? first.getBoundingClientRect().height : ITEM_H_DEFAULT;
  }

  function mod(n, m) { return ((n % m) + m) % m; }

  function currentSides() {
    return DICE[mod(index, DICE.length)];
  }

  function buildItems() {
    pickerTrack.innerHTML = '';
    DICE.forEach((sides) => {
      const item = document.createElement('div');
      item.className = 'picker-item';
      item.dataset.sides = String(sides);

      const art = document.createElement('ascii-art');
      art.setAttribute('piece', 'big-text');
      art.setAttribute('options', JSON.stringify({ text: 'D' + sides }));
      art.textContent = 'D' + sides; // fallback

      item.appendChild(art);
      pickerTrack.appendChild(item);
    });
  }

  function clampIndex(i) {
    return mod(i, DICE.length);
  }

  function render(animate = true) {
    const h = itemH();
    const y = -(index * h) + h + offset; // item seleccionado al centro (3 visibles)
    pickerTrack.classList.toggle('no-anim', !animate);
    pickerTrack.style.transform = 'translateY(' + y + 'px)';

    const items = pickerTrack.querySelectorAll('.picker-item');
    items.forEach((el, i) => {
      el.classList.toggle('selected', i === mod(index, DICE.length));
    });
  }

  function snapToNearest() {
    const h = itemH();
    const steps = Math.round(-offset / h);
    if (steps !== 0) {
      index = clampIndex(index + steps);
    }
    offset = 0;
    render(true);
  }

  function moveBySteps(steps) {
    index = clampIndex(index + steps);
    offset = 0;
    render(true);
  }

  function setResult(value) {
    resultGlitch.setAttribute('options', JSON.stringify({ text: String(value) }));
  }

  function rollSelected() {
    const sides = currentSides();
    setResult('...');

    const ticks = 8;
    let n = 0;
    const timer = setInterval(() => {
      n++;
      if (n >= ticks) {
        clearInterval(timer);
        const value = safeRoll(sides);
        setResult(String(value));
        return;
      }
      const temp = 1 + Math.floor(Math.random() * sides);
      setResult(String(temp));
    }, 70);
  }

  // ---------- Interacción ruleta ----------
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    moved = false;
    pointerId = e.pointerId;
    startY = e.clientY;
    startOffset = offset;
    pickerWindow.classList.add('dragging');
    pickerWindow.setPointerCapture && pickerWindow.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    const dy = e.clientY - startY;
    if (Math.abs(dy) > 6) moved = true;
    offset = startOffset + dy;

    const h = itemH();
    while (offset > h / 2) { offset -= h; index = clampIndex(index - 1); startOffset -= h; }
    while (offset < -h / 2) { offset += h; index = clampIndex(index + 1); startOffset += h; }
    render(false);
  }

  function onPointerUp(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    pickerWindow.classList.remove('dragging');
    const wasTap = !moved;
    snapToNearest();
    if (wasTap) {
      rollSelected();
    }
  }

  function onPointerCancel(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    pickerWindow.classList.remove('dragging');
    offset = 0;
    render(true);
  }

  function onWheel(e) {
    e.preventDefault();
    const now = Date.now();
    if (now - lastWheelAt < 50) return;
    lastWheelAt = now;
    const dir = e.deltaY > 0 ? 1 : (e.deltaY < 0 ? -1 : 0);
    if (dir) moveBySteps(dir);
  }

  // ---------- Init ----------
  buildItems();
  setResult('20');
  render(false);

  pickerWindow.addEventListener('pointerdown', onPointerDown);
  pickerWindow.addEventListener('pointermove', onPointerMove);
  pickerWindow.addEventListener('pointerup', onPointerUp);
  pickerWindow.addEventListener('pointercancel', onPointerCancel);
  pickerWindow.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('resize', () => render(false));
})();
