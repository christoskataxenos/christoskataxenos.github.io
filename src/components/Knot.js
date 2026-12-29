'use client';

import { useEffect, useRef } from 'react';

// Project a trefoil as a stack of translucent rings, back to front.
function draw(canvas, tilt) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { sin, cos, PI } = Math;
  const scale = Math.min(1, canvas.clientWidth * (window.devicePixelRatio || 1) / 1100);
  if (!scale) return;
  canvas.width = Math.round(1100 * scale);
  canvas.height = Math.round(960 * scale);
  const count = Math.min(380, Math.round(canvas.clientWidth * 0.75));
  const rings = [];
  for (let i = 0; i < count; i++) {
    const t = i * 2 * PI / count;
    const x = sin(t) + 2 * sin(2 * t);
    const y = cos(t) - 2 * cos(2 * t);
    const z = -sin(3 * t);
    const dx = cos(t) + 4 * cos(2 * t);
    const dy = -sin(t) + 4 * sin(2 * t);
    const dz = -3 * cos(3 * t);
    const u = x * cos(tilt) + z * sin(tilt);
    const du = dx * cos(tilt) + dz * sin(tilt);
    rings.push({
      x: u, y, depth: z * cos(tilt) - x * sin(tilt),
      rotation: Math.atan2(dy, du),
      width: Math.abs(dz * cos(tilt) - dx * sin(tilt)) / Math.hypot(dx, dy, dz),
    });
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(550, 470);
  ctx.rotate(-0.34);
  ctx.scale(125, 125);
  ctx.lineWidth = 4.2 / count;
  for (const ring of rings.sort((a, b) => a.depth - b.depth)) {
    const { x, y, depth, width, rotation } = ring;
    ctx.beginPath();
    ctx.ellipse(x, y, width * 0.79, 0.79, rotation, 0, 2 * PI);
    ctx.fillStyle = 'rgba(12, 10, 32, .13)';
    ctx.fill();
    ctx.strokeStyle = `hsla(${249 - 13 * x - 7 * y}, 100%, ${70 + depth * 10}%, .86)`;
    ctx.stroke();
  }
  ctx.restore();
}

export default function Knot() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    function render(offset = 0) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(canvas, 0.22 + offset));
    }
    function move(event) {
      if (motion.matches || event.pointerType === 'touch') return;
      render((event.offsetX / canvas.clientWidth - 0.5) * 0.55);
    }
    const reset = () => render();
    const observer = new ResizeObserver(reset);
    observer.observe(canvas);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', reset);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', reset);
    };
  }, []);
  return <canvas aria-hidden="true" ref={ref} width="1100" height="960" />;
}
