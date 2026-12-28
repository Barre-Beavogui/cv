import { useEffect, useRef } from 'react';

// Neige décorative : de décembre à février, sans gêner la lecture ni les clics.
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

export default function Snow({ active }) {
  const ref = useRef(null);
  const visible = active && isWinter();

  useEffect(() => {
    if (!visible) return undefined;
    const canvas = ref.current;
    const context = canvas.getContext('2d');
    const sprite = makeSprite();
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
      if (width !== oldWidth) {
        const count = Math.round(Math.min(110, Math.max(32, (width * height) / 11000)));
        flakes = Array.from({ length: count }, create);
      }
    };

    const draw = (now) => {
      const delta = Math.min((now - (last || now)) / 1000, 0.05);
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
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  return visible ? <canvas ref={ref} className="snow" aria-hidden="true" /> : null;
}
