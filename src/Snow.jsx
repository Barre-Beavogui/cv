import { useEffect, useRef } from 'react';

// Décor animé, sans gêner la lecture ni les clics : neige de décembre à février,
// et toute l'année un symbole électrique toutes les 15 secondes, à tour de rôle.
const SYMBOL_INTERVAL = 15;
const SYMBOL_DURATION = 19; // l'ancien s'efface pendant que le suivant apparaît
const SYMBOL_FADE = 5;
const isWinter = () => [11, 0, 1].includes(new Date().getMonth());

function makeSprite() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const context = sprite.getContext('2d');
  // Blanc légèrement bleuté : visible sur fond clair comme sur fond sombre.
  const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(226,239,248,1)');
  gradient.addColorStop(0.5, 'rgba(200,221,236,0.95)');
  gradient.addColorStop(1, 'rgba(176,203,222,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 32, 32);
  return sprite;
}

// Trait citron bordé de vert foncé : lisible sur fond clair comme sur fond sombre.
function outline(context, path, fill) {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = '#102b30';
  context.lineWidth = fill ? 4 : 7;
  context.stroke(path);
  if (fill) {
    context.fillStyle = '#c5ef78';
    context.fill(path);
  } else {
    context.strokeStyle = '#c5ef78';
    context.lineWidth = 3.5;
    context.stroke(path);
  }
}

const boltPath = () => new Path2D('M4 -20 L-12 3 L-2 3 L-5 20 L12 -5 L2 -5 Z');
const sinePath = () => new Path2D('M-24 0 C-18 -18 -8 -18 0 0 C8 18 18 18 24 0');
const mastPath = () => new Path2D('M-1.5 -8 L1.5 -8 L3 24 L-3 24 Z');
const bladePath = () => new Path2D('M0 0 C4 -5 3 -14 0 -20 C-2 -14 -2 -5 0 0 Z');

// Symboles au trait : moteur, réseau, stockage, solaire et composants de schéma.
const LINES = {
  motor: 'M20 0 A20 20 0 1 1 -20 0 A20 20 0 1 1 20 0 M-8 8 L-8 -8 L0 2 L8 -8 L8 8',
  pylon: 'M-12 24 L-3 -22 L3 -22 L12 24 M-18 -10 L18 -10 M-15 0 L15 0 M-9 10 L9 24 M9 10 L-9 24 M-9 10 L9 10',
  battery: 'M-22 -11 L18 -11 L18 11 L-22 11 Z M23 -4 L23 4 M-13 -4 L-13 4 M-3 -4 L-3 4 M7 -4 L7 4',
  solar: 'M-15 -13 L15 -13 L22 11 L-22 11 Z M-18.5 -1 L18.5 -1 M-5 -13 L-7 11 M5 -13 L7 11 M0 11 L0 21 M-8 21 L8 21',
  resistor: 'M-28 0 L-18 0 L-15 -9 L-9 9 L-3 -9 L3 9 L9 -9 L15 9 L18 0 L28 0',
  capacitor: 'M-24 0 L-5 0 M-5 -15 L-5 15 M5 -15 L5 15 M5 0 L24 0',
  inductor: 'M-28 4 L-20 4 A5 7 0 0 1 -10 4 A5 7 0 0 1 0 4 A5 7 0 0 1 10 4 A5 7 0 0 1 20 4 L28 4',
  diode: 'M-26 0 L-10 0 M-10 -13 L-10 13 L10 0 Z M10 -13 L10 13 M10 0 L26 0',
};

function letter(context, text) {
  context.font = "700 36px Sora, sans-serif";
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.strokeStyle = '#102b30';
  context.lineWidth = 5;
  context.strokeText(text, 0, 0);
  context.fillStyle = '#c5ef78';
  context.fillText(text, 0, 0);
}

function makeSymbols() {
  const bolt = boltPath();
  const sine = sinePath();
  const mast = mastPath();
  const blade = bladePath();
  const line = name => {
    const path = new Path2D(LINES[name]);
    return context => outline(context, path, false);
  };
  const text = value => context => letter(context, value);
  return [
    context => outline(context, bolt, true),
    context => outline(context, sine, false),
    (context, time) => {
      outline(context, mast, true);
      context.translate(0, -8);
      context.rotate(time * 1.6);
      for (let index = 0; index < 3; index += 1) {
        outline(context, blade, true);
        context.rotate((Math.PI * 2) / 3);
      }
    },
    line('motor'),
    text('Ω'),
    line('pylon'),
    line('resistor'),
    line('battery'),
    text('V'),
    line('solar'),
    line('capacitor'),
    text('A'),
    line('inductor'),
    text('φ'),
    line('diode'),
  ];
}

export default function Snow({ active }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!active) return undefined;
    const canvas = ref.current;
    const context = canvas.getContext('2d');
    const sprite = makeSprite();
    const symbols = makeSymbols();
    const snowing = isWinter();
    let clock = SYMBOL_INTERVAL - 2; // premier symbole après 2 secondes
    let turn = Math.floor(Math.random() * symbols.length); // départ au hasard, puis dans l'ordre
    let passing = [];
    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let last = 0;

    const create = () => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size: 5 + depth * 8,
        speed: 22 + depth * 38,
        sway: 8 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.5 + depth * 0.45,
      };
    };

    const resize = () => {
      const oldWidth = width;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      // La barre d'adresse mobile change la hauteur : ne pas tout redistribuer.
      if (snowing && width !== oldWidth) {
        const count = Math.round(Math.min(110, Math.max(32, (width * height) / 11000)));
        flakes = Array.from({ length: count }, create);
      }
    };

    const draw = (now) => {
      const delta = Math.min((now - (last || now)) / 1000, 0.1);
      last = now;
      context.clearRect(0, 0, width, height);
      flakes.forEach(flake => {
        flake.y += flake.speed * delta;
        flake.phase += delta * 0.8;
        if (flake.y > height + 15) {
          flake.y = -15;
          flake.x = Math.random() * width;
        }
        context.globalAlpha = flake.alpha;
        context.drawImage(sprite, flake.x + Math.sin(flake.phase) * flake.sway, flake.y, flake.size, flake.size);
      });

      clock += delta;
      if (clock >= SYMBOL_INTERVAL) {
        clock -= SYMBOL_INTERVAL;
        turn = (turn + 1) % symbols.length;
        passing.push({ paint: symbols[turn], age: 0, lane: 0.12 + Math.random() * 0.76 });
      }
      passing.forEach(item => { item.age += delta; });
      passing = passing.filter(item => item.age < SYMBOL_DURATION);
      passing.forEach(({ paint, age, lane }) => {
        // Fondu progressif : ni apparition ni disparition brusque.
        const edge = Math.min(1, age / SYMBOL_FADE, (SYMBOL_DURATION - age) / SYMBOL_FADE);
        context.save();
        context.globalAlpha = 0.85 * edge * edge * (3 - 2 * edge);
        context.translate(
          lane * width + Math.sin(age * 0.7) * 14,
          height * (0.04 + 0.92 * (age / SYMBOL_DURATION)),
        );
        context.rotate(Math.sin(age * 0.7) * 0.12);
        paint(context, age);
        context.restore();
      });
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return active ? <canvas ref={ref} className="snow" aria-hidden="true" /> : null;
}
