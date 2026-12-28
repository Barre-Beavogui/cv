import { useEffect, useRef } from 'react';

// Décor animé, sans gêner la lecture ni les clics : neige de décembre à février,
// et toute l'année un symbole électrique toutes les 15 secondes, à tour de rôle.
const SYMBOL_INTERVAL = 15;
const SYMBOL_DURATION = 12;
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

function makeSymbols() {
  const bolt = boltPath();
  const sine = sinePath();
  const mast = mastPath();
  const blade = bladePath();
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
    let turn = -1;
    let lane = 0.5;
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
        lane = 0.12 + Math.random() * 0.76;
      }
      if (turn >= 0 && clock < SYMBOL_DURATION) {
        context.save();
        context.globalAlpha = 0.9;
        context.translate(
          lane * width + Math.sin(clock * 0.9) * 14,
          -40 + (clock / SYMBOL_DURATION) * (height + 80),
        );
        context.rotate(Math.sin(clock * 0.9) * 0.12);
        symbols[turn](context, clock);
        context.restore();
      }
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
