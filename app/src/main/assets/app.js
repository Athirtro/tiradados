/**
 * Prototipo 3: fondo planet-scale + valor central glitch + ruleta vertical big-text.
 * Usa ascii.rest via <script type="module" src="https://ascii.rest/ascii.js"> (remoto, solo prototipo).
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
  const resultLabel = document.getElementById('result-label');
  const resultHint = document.getElementById('result-hint');

  let index = DICE.indexOf(20); // empieza en d20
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

      // ascii.rest big-text para la opcion
      const art = document.createElement('ascii-art');
      art.setAttribute('piece', 'big-text');
      art.setAttribute('options', JSON.stringify({ text: 'D' + sides }));
      // fallback visible antes de que cargue ascii.js
      art.textContent = 'D' + sides;

      item.appendChild(art);
      pickerTrack.appendChild(item);
    });
  }

  function clampIndex(i) {
    // bucle infinito
    return mod(i, DICE.length);
  }

  function render(animate = true) {
    const h = itemH();
    // mostrar item seleccionado en el centro (fila 2 de 3 visibles)
    const y = -(index * h) + h + offset;
    pickerTrack.classList.toggle('no-anim', !animate);
    pickerTrack.style.transform = 'translateY(' + y + 'px)';

    const items = pickerTrack.querySelectorAll('.picker-item');
    items.forEach((el, i) => {
      el.classList.toggle('selected', i === mod(index, DICE.length));
    });

    resultLabel.textContent = 'D' + currentSides();
  }

  function snapToNearest() {
    const h = itemH();
    // convertir offset arrastrado en pasos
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
    // Actualiza la pieza glitch con el valor
    resultGlitch.setAttribute('options', JSON.stringify({ text: String(value) }));
  }

  function rollSelected() {
    const sides = currentSides();
    // pequeño feedback: mostrar ruido rápido y luego valor
    resultHint.textContent = 'TIRANDO D' + sides + '...';
    setResult('...');

    // animación breve manual (cambia valores) antes del resultado final
    const ticks = 8;
    let n = 0;
    const timer = setInterval(() => {
      n++;
      if (n >= ticks) {
        clearInterval(timer);
        const value = safeRoll(sides);
        setResult(String(value));
        resultHint.textContent = 'RESULTADO: D' + sides + ' = ' + value;
        return;
      }
      // valor temporal
      const temp = 1 + Math.floor(Math.random() * sides);
      setResult(String(temp));
    }, 70);
  }

  // ---------- Interacción ruleta ----------
  function onPointerDown(e) {
    // solo botón principal para mouse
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

    // si arrastra más de 1 item, desplazar índice en vivo para sensación infinita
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
    // limitar velocidad de wheel
    if (now - lastWheelAt < 50) return;
    lastWheelAt = now;
    const dir = e.deltaY > 0 ? 1 : (e.deltaY < 0 ? -1 : 0);
    if (dir) moveBySteps(dir);
  }

  // ---------- Init ----------
  buildItems();
  setResult('20');
  resultLabel.textContent = 'D20';
  resultHint.textContent = 'DESLIZA Y TOCA PARA LANZAR';
  render(false);

  pickerWindow.addEventListener('pointerdown', onPointerDown);
  pickerWindow.addEventListener('pointermove', onPointerMove);
  pickerWindow.addEventListener('pointerup', onPointerUp);
  pickerWindow.addEventListener('pointercancel', onPointerCancel);
  pickerWindow.addEventListener('wheel', onWheel, { passive: false });

  // Recalcular al redimensionar (cambia altura de item en responsive)
  window.addEventListener('resize', () => render(false));

  // Por si ascii.js tarda, forzar texto fallback ya visible
  // (los ascii-art tienen textContent fallback).
})();
