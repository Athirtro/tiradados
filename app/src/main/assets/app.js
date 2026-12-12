/**
 * TiraDados - prototipo (rama prototipo-ascii-rest)
 * Usa la librería ascii.rest (MIT) para la animación visual.
 * Lógica de dados propia (sin historial).
 */
import { mount } from './vendor/ascii-rest/mount.js';
import * as scramble from './vendor/ascii-rest/scramble.js';

(() => {
  'use strict';

  // ---------------- RNG seguro ----------------
  function randomUint32() {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0];
  }

  function rollDie(sides) {
    const maxUint = 0xFFFFFFFF;
    const limit = Math.floor((maxUint + 1) / sides) * sides;
    let x;
    do { x = randomUint32(); } while (x >= limit);
    return (x % sides) + 1;
  }

  function rollDieFallback(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  function safeRoll(sides) {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      return rollDie(sides);
    }
    return rollDieFallback(sides);
  }

  // ---------------- UI ----------------
  const artEl = document.getElementById('die-art');
  const resultEl = document.getElementById('result');
  const resultHintEl = document.getElementById('result-hint');
  const dieLabelEl = document.getElementById('die-label');
  const statusEl = document.getElementById('status');
  const diceGridEl = document.getElementById('dice-grid');
  const buttons = Array.from(document.querySelectorAll('.die-btn[data-sides]'));

  let rolling = false;
  let stopAnim = null;
  let revealTimer = null;

  function setActiveButton(sides) {
    buttons.forEach(btn => btn.classList.toggle('active', Number(btn.dataset.sides) === sides));
  }

  function clearAnim() {
    if (typeof stopAnim === 'function') {
      try { stopAnim(); } catch (_) { /* noop */ }
      stopAnim = null;
    }
    if (revealTimer) {
      clearTimeout(revealTimer);
      revealTimer = null;
    }
  }

  function showStaticResult(sides, value, hint) {
    clearAnim();
    dieLabelEl.textContent = '[ d' + sides + ' ]';
    // Frame ASCII estático (blanco/negro) para mostrar el resultado.
    const val = String(value);
    const inner = val.padStart(3, ' ').padEnd(5, ' ');
    artEl.textContent = [
      '  .-------------------.  ',
      ' /                     \\ ',
      '+-----------------------+',
      '|       D ' + String(sides).padEnd(3, ' ') + '          |',
      '|                       |',
      '|        ' + inner + '          |',
      '|                       |',
      '+-----------------------+',
      ' \\                     / ',
      '  \'-------------------\'  '
    ].join('\n');
    resultEl.textContent = String(value);
    resultEl.classList.toggle('rolling', false);
    resultHintEl.textContent = hint || ('RESULTADO: d' + sides + ' = ' + value);
    statusEl.textContent = 'OFFLINE / LOCAL';
  }

  function startRoll(sides) {
    if (rolling) return;
    rolling = true;
    setActiveButton(sides);
    buttons.forEach(b => b.disabled = true);
    clearAnim();

    const finalValue = safeRoll(sides);
    dieLabelEl.textContent = '[ d' + sides + ' ]';
    resultEl.textContent = '--';
    resultEl.classList.add('rolling');
    resultHintEl.textContent = 'TIRANDO d' + sides + '...';
    statusEl.textContent = 'ROLLING...';

    // Animación de catálogo ascii.rest: "scramble" (texto decodificándose).
    // Se adapta al contexto de dados mostrando frases de tirada.
    const phrases = [
      'tirando d' + sides + '...',
      'd' + sides + ' > resultado',
      'd' + sides + ' = ' + finalValue,
      'listo'
    ];

    try {
      stopAnim = mount(artEl, scramble, { phrases, fps: 20 });
    } catch (err) {
      // Fallback mínimo si falla el mount: mostrar resultado directo.
      console.error('ascii.rest mount error', err);
      showStaticResult(sides, finalValue);
      rolling = false;
      buttons.forEach(b => b.disabled = false);
      return;
    }

    // Dejar correr la animación un momento y luego fijar el resultado.
    revealTimer = setTimeout(() => {
      showStaticResult(sides, finalValue, 'RESULTADO: d' + sides + ' = ' + finalValue);
      rolling = false;
      buttons.forEach(b => b.disabled = false);
    }, 1700);
  }

  diceGridEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.die-btn[data-sides]');
    if (!btn) return;
    const sides = Number(btn.dataset.sides);
    if (!Number.isFinite(sides) || sides < 2) return;
    startRoll(sides);
  });

  // Init
  showStaticResult(20, 20, 'LISTO PARA TIRAR');
})();
