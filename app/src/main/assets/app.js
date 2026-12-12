/**
 * TiraDados - lógica de dados + animación ASCII 2D.
 * Sin dependencias, sin red, sin historial.
 * RNG: crypto.getRandomValues() con rejection sampling.
 */
(() => {
  'use strict';

  // ---------------- RNG seguro ----------------
  function randomUint32() {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0];
  }

  function rollDie(sides) {
    // rejection sampling para evitar sesgo de módulo
    const maxUint = 0xFFFFFFFF;
    const limit = Math.floor((maxUint + 1) / sides) * sides; // múltiplo mayor de sides dentro de 2^32
    if (limit === 0) {
      // caso teórico para sides > 2^32, no aplica aquí
      return (randomUint32() % sides) + 1;
    }
    let x;
    do {
      x = randomUint32();
    } while (x >= limit);
    return (x % sides) + 1;
  }

  function rollDieFallback(sides) {
    // Fallback solo si Web Crypto no existe (improbable en WebView moderno).
    return Math.floor(Math.random() * sides) + 1;
  }

  function safeRoll(sides) {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      return rollDie(sides);
    }
    return rollDieFallback(sides);
  }

  // ---------------- Plantillas ASCII por dado ----------------
  // Cada forma es una función (value, phase) => string.
  // phase: 0..N-1 frames de "rodando"; phase === -1 significa resultado final.
  // Las formas son 2D estilizadas (no 3D), cambian según la cantidad de lados.

  function padCenter(text, width) {
    const s = String(text);
    if (s.length >= width) return s;
    const left = Math.floor((width - s.length) / 2);
    return ' '.repeat(left) + s + ' '.repeat(width - s.length - left);
  }

  function placeValue(lines, value, row, colStart, width) {
    const chars = lines.map(l => l.split(''));
    const v = padCenter(value, width);
    for (let i = 0; i < v.length; i++) {
      const r = row;
      const c = colStart + i;
      if (chars[r] && c >= 0 && c < chars[r].length) chars[r][c] = v[i];
    }
    return chars.map(r => r.join(''));
  }

  function scrambleDigits(len, sides) {
    let out = '';
    for (let i = 0; i < len; i++) out += String(Math.floor(Math.random() * 10));
    // a veces mostrar un número válido para dar sensación de "rodando"
    if (Math.random() < 0.45) {
      const v = String(1 + Math.floor(Math.random() * sides));
      return padCenter(v, len);
    }
    return out;
  }

  // Utilidad: reemplaza caracteres internos de una plantilla con ruido
  function noiseize(art, intensity, sides) {
    const noiseChars = '#*+x%=~:.';
    return art.split('').map(ch => {
      if (ch === ' ' || ch === '\n') return ch;
      // conservar borde para que la forma siga siendo reconocible
      if ('/\\_|-.+\':`^<>[](){}'.indexOf(ch) !== -1 && Math.random() > intensity * 0.4) return ch;
      if (Math.random() < intensity) {
        if (Math.random() < 0.35) {
          return String(1 + Math.floor(Math.random() * Math.min(sides, 10)) % 10);
        }
        return noiseChars[Math.floor(Math.random() * noiseChars.length)];
      }
      return ch;
    }).join('');
  }

  const SHAPES = {
    2: (value, rolling) => {
      const v = rolling ? scrambleDigits(1, 2) : String(value);
      return [
        "      .-------.      ",
        "    .'         '.    ",
        "   /   .-----.   \\   ",
        "  |   /       \\   |  ",
        "  |  |  " + padCenter(v, 5) + "  |  |  ",
        "  |   \\       /   |  ",
        "   \\   '-----'   /   ",
        "    '.         .'    ",
        "      '-------'      ",
        "      <  D 2  >       "
      ].join('\n');
    },

    4: (value, rolling) => {
      const v = rolling ? scrambleDigits(1, 4) : String(value);
      return [
        "          /\\          ",
        "         /  \\         ",
        "        /    \\        ",
        "       /      \\       ",
        "      /  " + padCenter(v, 4) + "  \\      ",
        "     /          \\     ",
        "    /            \\    ",
        "   /--------------\\   ",
        "  /________________\\  ",
        "       < D 4 >        "
      ].join('\n');
    },

    6: (value, rolling) => {
      const v = rolling ? scrambleDigits(1, 6) : String(value);
      return [
        "    +-------------+   ",
        "    |             |   ",
        "    |             |   ",
        "    |    " + padCenter(v, 5) + "    |   ",
        "    |             |   ",
        "    |             |   ",
        "    +-------------+   ",
        "       [ D 6 ]        "
      ].join('\n');
    },

    8: (value, rolling) => {
      const v = rolling ? scrambleDigits(1, 8) : String(value);
      return [
        "          /\\          ",
        "         /  \\         ",
        "        /    \\        ",
        "       /      \\       ",
        "      /  " + padCenter(v, 4) + "  \\      ",
        "     /          \\     ",
        "    /            \\    ",
        "    \\            /    ",
        "     \\          /     ",
        "      \\        /      ",
        "       \\      /       ",
        "        \\    /        ",
        "         \\  /         ",
        "          \\/          ",
        "       < D 8 >        "
      ].join('\n');
    },

    10: (value, rolling) => {
      const v = rolling ? scrambleDigits(2, 10) : String(value);
      return [
        "          /\\          ",
        "         /  \\         ",
        "        /    \\        ",
        "       /      \\       ",
        "      /  " + padCenter(v, 4) + "  \\      ",
        "     /----------\\     ",
        "    /\\          /\\    ",
        "   /  \\        /  \\   ",
        "  /    \\      /    \\  ",
        " /      \\    /      \\ ",
        " \\      /    \\      / ",
        "  \\    /      \\    /  ",
        "   \\  /        \\  /   ",
        "    \\/          \\/    ",
        "       < D 10 >       "
      ].join('\n');
    },

    12: (value, rolling) => {
      const v = rolling ? scrambleDigits(2, 12) : String(value);
      return [
        "        .------.        ",
        "      .'        '.      ",
        "     /            \\     ",
        "    /              \\    ",
        "   |    " + padCenter(v, 6) + "    |   ",
        "   |                |   ",
        "   |                |   ",
        "    \\              /    ",
        "     \\            /     ",
        "      '.        .'      ",
        "        '------'        ",
        "       < D 12 >         "
      ].join('\n');
    },

    20: (value, rolling) => {
      const v = rolling ? scrambleDigits(2, 20) : String(value);
      return [
        "        .-------.       ",
        "       / \\     / \\      ",
        "      /   \\   /   \\     ",
        "     /-----\\-/-----\\    ",
        "     \\  " + padCenter(v, 5) + "  / \\     /    ",
        "      \\   /---\\   /     ",
        "       \\ /     \\ /      ",
        "        X       X       ",
        "       / \\     / \\      ",
        "      /   \\   /   \\     ",
        "     /-----\\-/-----\\    ",
        "     \\     / \\     /    ",
        "      \\   /   \\   /     ",
        "       \\ /     \\ /      ",
        "        '-------'       ",
        "       <  D 20  >       "
      ].join('\n');
    },

    100: (value, rolling) => {
      const v = rolling ? scrambleDigits(3, 100) : String(value);
      return [
        "      .----%----.      ",
        "     / \\       / \\     ",
        "    /   \\     /   \\    ",
        "   /-----\\---/-----\\   ",
        "   \\     / % \\     /   ",
        "    \\   /-----\\   /    ",
        "     \\ / " + padCenter(v, 5) + " \\ /     ",
        "      X---------X      ",
        "     / \\ " + padCenter('D%', 5) + " / \\     ",
        "    /   \\-----/   \\    ",
        "   /-----\\   /-----\\   ",
        "   \\     / \\ /     /   ",
        "    \\   /   X   \\ /    ",
        "     \\ / \\ / \\ / \\     ",
        "      '---%---%--'     ",
        "      <  D 100  >      "
      ].join('\n');
    }
  };

  function getShape(sides, value, rolling) {
    const fn = SHAPES[sides];
    if (!fn) return String(value);
    const base = fn(value, rolling);
    if (!rolling) return base;
    // en rolling, aplicar ruido leve conservando la silueta
    return noiseize(base, 0.22, sides);
  }

  // ---------------- Estado UI ----------------
  const dieArtEl = document.getElementById('die-art');
  const resultEl = document.getElementById('result');
  const resultHintEl = document.getElementById('result-hint');
  const dieLabelEl = document.getElementById('die-label');
  const statusEl = document.getElementById('status');
  const diceGridEl = document.getElementById('dice-grid');
  const buttons = Array.from(document.querySelectorAll('.die-btn[data-sides]'));

  let currentSides = 20;
  let rolling = false;
  let rollTimer = null;
  let rollToken = 0;

  const REDUCED_MOTION = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setActiveButton(sides) {
    buttons.forEach(btn => {
      const isActive = Number(btn.dataset.sides) === sides;
      btn.classList.toggle('active', isActive);
    });
  }

  function render(sides, value, isRolling) {
    dieLabelEl.textContent = '[ d' + sides + ' ]';
    dieArtEl.textContent = getShape(sides, value, isRolling);
    resultEl.textContent = String(value);
    resultEl.classList.toggle('rolling', !!isRolling);
  }

  function stopRollTimer() {
    if (rollTimer !== null) {
      clearInterval(rollTimer);
      rollTimer = null;
    }
  }

  function finishRoll(sides, finalValue, token) {
    if (token !== rollToken) return;
    stopRollTimer();
    rolling = false;
    buttons.forEach(b => b.disabled = false);
    render(sides, finalValue, false);
    resultHintEl.textContent = 'RESULTADO: d' + sides + ' = ' + finalValue;
    statusEl.textContent = 'OFFLINE / LOCAL';
  }

  function startRoll(sides) {
    if (rolling) return;
    rolling = true;
    currentSides = sides;
    setActiveButton(sides);
    buttons.forEach(b => b.disabled = true);

    const finalValue = safeRoll(sides);
    const token = ++rollToken;

    // Animación corta: 10 fps, ~600ms (6 frames) + reveal.
    const frameMs = 100;
    const totalFrames = REDUCED_MOTION ? 1 : 6;
    let frame = 0;

    resultHintEl.textContent = 'TIRANDO d' + sides + '...';
    statusEl.textContent = 'ROLLING...';

    const tick = () => {
      if (token !== rollToken) return;
      if (frame >= totalFrames) {
        finishRoll(sides, finalValue, token);
        return;
      }
      // valor temporal para "ruido" visual
      const tempValue = 1 + Math.floor(Math.random() * sides);
      render(sides, tempValue, true);
      frame += 1;
    };

    tick(); // primer frame inmediato
    if (totalFrames > 1) {
      rollTimer = setInterval(() => {
        if (frame >= totalFrames) {
          finishRoll(sides, finalValue, token);
        } else {
          tick();
        }
      }, frameMs);
    } else {
      // reduced motion: revelar rápido pero dejando el estado final claro
      setTimeout(() => finishRoll(sides, finalValue, token), 120);
    }
  }

  // ---------------- Eventos ----------------
  diceGridEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.die-btn[data-sides]');
    if (!btn) return;
    const sides = Number(btn.dataset.sides);
    if (!Number.isFinite(sides) || sides < 2) return;
    startRoll(sides);
  });

  // Evitar zoom por doble tap en algunos navegadores móviles
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, { passive: false });

  // ---------------- Init ----------------
  function init() {
    const initialSides = 20;
    const initialValue = 20;
    setActiveButton(initialSides);
    render(initialSides, initialValue, false);
    resultHintEl.textContent = 'LISTO PARA TIRAR';
    statusEl.textContent = 'OFFLINE / LOCAL';
  }

  init();
})();
