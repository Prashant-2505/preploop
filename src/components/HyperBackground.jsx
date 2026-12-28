import { useEffect, useRef } from 'react';

// 16 vertices of a 4D Tesseract (hypercube) in [-1, 1]^4
const TESSERACT_VERTS = [];
for (let i = 0; i < 16; i += 1) {
  TESSERACT_VERTS.push([
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1,
  ]);
}

// 32 edges connecting vertices that differ in exactly 1 bit
const TESSERACT_EDGES = [];
for (let i = 0; i < 16; i += 1) {
  for (let j = i + 1; j < 16; j += 1) {
    const diff = i ^ j;
    if (diff && (diff & (diff - 1)) === 0) {
      TESSERACT_EDGES.push([i, j]);
    }
  }
}

// 8 vertices of a 4D 16-cell (orthoplex / hyper-diamond)
const ORTHOPLEX_VERTS = [
  [1, 0, 0, 0], [-1, 0, 0, 0],
  [0, 1, 0, 0], [0, -1, 0, 0],
  [0, 0, 1, 0], [0, 0, -1, 0],
  [0, 0, 0, 1], [0, 0, 0, -1],
];
const ORTHOPLEX_EDGES = [];
for (let i = 0; i < 8; i += 1) {
  for (let j = i + 1; j < 8; j += 1) {
    if (Math.floor(i / 2) !== Math.floor(j / 2)) {
      ORTHOPLEX_EDGES.push([i, j]);
    }
  }
}

const GLYPHS = ['{}', '=>', 'O(1)', '</>', 'λ', '[]', '4D', '∞', 'async', '::'];

function rotate4D(v, aXY, aXW, aYW, aZW) {
  let [x, y, z, w] = v;
  // XY rotation
  let c = Math.cos(aXY);
  let s = Math.sin(aXY);
  [x, y] = [x * c - y * s, x * s + y * c];
  // XW rotation (4th dimension!)
  c = Math.cos(aXW);
  s = Math.sin(aXW);
  [x, w] = [x * c - w * s, x * s + w * c];
  // YW rotation (4th dimension!)
  c = Math.cos(aYW);
  s = Math.sin(aYW);
  [y, w] = [y * c - w * s, y * s + w * c];
  // ZW rotation (4th dimension!)
  c = Math.cos(aZW);
  s = Math.sin(aZW);
  [z, w] = [z * c - w * s, z * s + w * c];
  return [x, y, z, w];
}

function project4Dto2D(v, cx, cy, scale) {
  const [x, y, z, w] = v;
  // 4D -> 3D perspective
  const wDist = 2.85;
  const p4 = 1 / (wDist - w);
  const x3 = x * p4 * 2.1;
  const y3 = y * p4 * 2.1;
  const z3 = z * p4 * 2.1;
  // 3D -> 2D perspective
  const zDist = 4.2;
  const p3 = 1 / (zDist - z3);
  return {
    x: cx + x3 * p3 * scale,
    y: cy + y3 * p3 * scale,
    depth: (w + z3) * 0.5,
    p: p3 * p4,
  };
}

export function HyperBackground({ enabled = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const animate = enabled && !prefersReduced;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Interactive pointer parallax
    const pointer = { x: 0.5, y: 0.42, tx: 0.5, ty: 0.42 };
    const onPointerMove = (e) => {
      pointer.tx = e.clientX / Math.max(1, width);
      pointer.ty = e.clientY / Math.max(1, height);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // 3D Starfield
    const starCount = width < 768 ? 75 : 135;
    const stars = Array.from({ length: starCount }, (_, i) => ({
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 2.2,
      z: Math.random() * 1.6 + 0.1,
      hue: i % 3 === 0 ? 188 : i % 3 === 1 ? 268 : 326,
      size: Math.random() * 1.8 + 0.6,
    }));

    // Floating holographic code shards
    const shards = GLYPHS.map((text, idx) => ({
      text,
      angle: (idx / GLYPHS.length) * Math.PI * 2,
      radius: 0.28 + (idx % 3) * 0.14,
      yOff: (idx % 4 - 1.5) * 0.16,
      speed: 0.12 + (idx % 3) * 0.04,
      hue: idx % 3 === 0 ? '#22d3ee' : idx % 3 === 1 ? '#a855f7' : '#f472b6',
    }));

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const drawFrame = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (animate && !document.hidden) {
        time += dt;
      }

      // Smooth pointer lerp
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      const px = (pointer.x - 0.5) * 2;
      const py = (pointer.y - 0.5) * 2;

      // Deep Obsidian Cosmic Void gradient
      const bg = ctx.createRadialGradient(
        width * (0.28 + px * 0.08),
        height * (0.22 + py * 0.06),
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.92
      );
      bg.addColorStop(0, '#120b2e');
      bg.addColorStop(0.45, '#070616');
      bg.addColorStop(1, '#03030a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Drifting iridescent aurora blobs
      const drawAurora = (ax, ay, r, rgba) => {
        const g = ctx.createRadialGradient(ax, ay, 0, ax, ay, r);
        g.addColorStop(0, rgba);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ax, ay, r, 0, Math.PI * 2);
        ctx.fill();
      };
      drawAurora(
        width * (0.18 + Math.sin(time * 0.25) * 0.06 + px * 0.05),
        height * (0.24 + Math.cos(time * 0.22) * 0.05 + py * 0.04),
        Math.min(width, height) * 0.48,
        'rgba(34, 211, 238, 0.13)'
      );
      drawAurora(
        width * (0.82 + Math.cos(time * 0.2) * 0.05 - px * 0.05),
        height * (0.28 + Math.sin(time * 0.26) * 0.06 + py * 0.04),
        Math.min(width, height) * 0.52,
        'rgba(168, 85, 247, 0.16)'
      );
      drawAurora(
        width * (0.52 + Math.sin(time * 0.18) * 0.08 + px * 0.07),
        height * (0.82 + Math.cos(time * 0.2) * 0.05),
        Math.min(width, height) * 0.46,
        'rgba(236, 72, 153, 0.11)'
      );

      // 3D Synth-Warp Perspective Horizon Grid
      const horizonY = height * 0.64 + py * 18;
      ctx.save();
      ctx.lineWidth = 1;
      const gridSpan = width * 1.4;
      const vLines = 18;
      const vanishX = width * 0.5 + px * 65;

      // Vertical receding rays
      for (let i = -vLines / 2; i <= vLines / 2; i += 1) {
        const bottomX = width * 0.5 + (i / (vLines / 2)) * gridSpan;
        const grad = ctx.createLinearGradient(vanishX, horizonY, bottomX, height);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
        grad.addColorStop(0.55, 'rgba(139, 92, 246, 0.15)');
        grad.addColorStop(1, 'rgba(236, 72, 153, 0.24)');
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(bottomX, height + 20);
        ctx.stroke();
      }
      // Horizontal warp rows scrolling forward
      const hRows = 11;
      const scroll = animate ? (time * 0.35) % 1 : 0.25;
      for (let r = 0; r < hRows; r += 1) {
        const t = (r + scroll) / hRows;
        const ease = t * t * t;
        const y = horizonY + ease * (height - horizonY + 24);
        ctx.strokeStyle = `rgba(34, 211, 238, ${ease * 0.24})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // 3D Starfield drifting gently in Z
      for (const star of stars) {
        if (animate && !document.hidden) {
          star.z -= dt * 0.18;
          if (star.z <= 0.08) {
            star.z = 1.65;
            star.x = (Math.random() - 0.5) * 2.2;
            star.y = (Math.random() - 0.5) * 2.2;
          }
        }
        const sx = width * 0.5 + ((star.x - px * 0.12) / star.z) * width * 0.36;
        const sy = height * 0.48 + ((star.y - py * 0.08) / star.z) * height * 0.36;
        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;
        const alpha = Math.min(0.85, (1.65 - star.z) * 0.6);
        const rad = Math.max(0.4, (star.size / star.z) * 0.9);
        ctx.fillStyle = `hsla(${star.hue}, 95%, 76%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main 4D Tesseract (8-cell hypercube) + inner counter-rotating 16-cell
      const tessCX = width * (width < 900 ? 0.5 : 0.77) + px * 28;
      const tessCY = height * (width < 900 ? 0.34 : 0.36) + py * 20;
      const tessScale = Math.min(width, height) * (width < 900 ? 0.42 : 0.52);

      const aXY = time * 0.18 + px * 0.4;
      const aXW = time * 0.46 + px * 0.55;
      const aYW = time * 0.34 + py * 0.45;
      const aZW = time * 0.27;

      const projT = TESSERACT_VERTS.map((v) =>
        project4Dto2D(rotate4D(v, aXY, aXW, aYW, aZW), tessCX, tessCY, tessScale)
      );

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Draw 32 tesseract edges with prismatic depth glow
      for (let eIdx = 0; eIdx < TESSERACT_EDGES.length; eIdx += 1) {
        const [i, j] = TESSERACT_EDGES[eIdx];
        const a = projT[i];
        const b = projT[j];
        const depthNorm = Math.max(0, Math.min(1, 0.5 + (a.depth + b.depth) * 0.25));
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        const hueA = (188 + eIdx * 5 + time * 18) % 360;
        const hueB = (280 + eIdx * 7 + time * 14) % 360;
        grad.addColorStop(0, `hsla(${hueA}, 98%, 68%, ${0.14 + depthNorm * 0.34})`);
        grad.addColorStop(1, `hsla(${hueB}, 95%, 66%, ${0.12 + depthNorm * 0.30})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.0 + depthNorm * 1.4;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // Draw glowing vertices
      for (const p of projT) {
        const rad = Math.max(1.8, Math.min(5, p.p * 26));
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 3.5);
        glow.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
        glow.addColorStop(0.35, 'rgba(56, 189, 248, 0.35)');
        glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner counter-rotating 4D 16-cell (orthoplex)
      const projO = ORTHOPLEX_VERTS.map((v) =>
        project4Dto2D(rotate4D(v, -aXY * 1.2, -aXW * 1.35, aYW * 0.9, -aZW * 1.4), tessCX, tessCY, tessScale * 0.56)
      );
      for (const [i, j] of ORTHOPLEX_EDGES) {
        const a = projO[i];
        const b = projO[j];
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.24)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();

      // Secondary subtle orbiting wireframe on left side for visual balance
      if (width >= 960) {
        const leftX = width * 0.14 - px * 18;
        const leftY = height * 0.62 - py * 14;
        const leftProj = ORTHOPLEX_VERTS.map((v) =>
          project4Dto2D(rotate4D(v, time * 0.22, time * 0.31, -time * 0.19, time * 0.15), leftX, leftY, Math.min(width, height) * 0.26)
        );
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [i, j] of ORTHOPLEX_EDGES) {
          const a = leftProj[i];
          const b = leftProj[j];
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Floating holographic code glyph shards
      ctx.save();
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const sh of shards) {
        const ang = sh.angle + time * sh.speed;
        const x = width * 0.5 + Math.cos(ang) * width * sh.radius + px * 22;
        const y = height * (0.45 + sh.yOff) + Math.sin(ang * 1.4) * 34 + py * 12;
        const depthAlpha = 0.12 + (Math.sin(ang) + 1) * 0.11;
        ctx.globalAlpha = depthAlpha;
        ctx.fillStyle = sh.hue;
        ctx.fillText(sh.text, x, y);
      }
      ctx.restore();

      if (animate) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      className="hyper-bg-canvas"
      aria-hidden="true"
    />
  );
}
