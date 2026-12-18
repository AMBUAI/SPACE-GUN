import React, { useEffect, useRef } from 'react';
import { BossBriefingKey } from '../config/bossDatabase';
import { getGameSprites, isSpriteReady } from '../game/renderer/gameSprites';

interface BossBriefingArtProps {
  bossType: BossBriefingKey;
  mode: 'reveal' | 'intel';
  className?: string;
}

function drawOctaArtwork(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  mode: 'reveal' | 'intel'
) {
  const cx = w * 0.5;
  const cy = mode === 'reveal' ? h * 0.44 : h * 0.42;
  const r = Math.min(w, h) * (mode === 'reveal' ? 0.22 : 0.19);

  // Backdrop
  const bg = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, Math.max(w, h) * 0.72);
  bg.addColorStop(0, mode === 'reveal' ? '#240B47' : '#190A36');
  bg.addColorStop(0.55, '#0B0A1F');
  bg.addColorStop(1, '#03050C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Stars
  for (let i = 0; i < 42; i++) {
    const sx = ((Math.sin(i * 91.7) + 1) * 0.5) * w;
    const sy = ((Math.cos(i * 47.3) + 1) * 0.5) * h;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(216,180,254,0.65)' : 'rgba(125,211,252,0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 2) + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Intel hologram grid & tactical vectors in Image 2
  if (mode === 'intel') {
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 28; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 28; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Schematic tentacle sweep arc
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.5)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.3, r * 2.15, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const sprites = getGameSprites();

  if (isSpriteReady(sprites.octaVortex)) {
    const vSize = r * 2.75;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.55);
    ctx.globalAlpha = 0.28 + Math.sin(t * 2) * 0.06;
    ctx.drawImage(sprites.octaVortex, -vSize * 0.5, -vSize * 0.5, vSize, vSize);
    ctx.restore();
  }

  if (isSpriteReady(sprites.octaBoss)) {
    const bobY = Math.sin(t * 1.9) * 4;
    const drawH = Math.min(h * (mode === 'reveal' ? 0.78 : 0.7), w * 0.72);
    const drawW = drawH * (sprites.octaBoss.naturalWidth / sprites.octaBoss.naturalHeight);

    const aura = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r * 2.0);
    aura.addColorStop(0, 'rgba(249, 115, 22, 0.22)');
    aura.addColorStop(0.55, 'rgba(168, 85, 247, 0.24)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(sprites.octaBoss, cx - drawW * 0.5, cy + bobY - drawH * 0.44, drawW, drawH);

    const bubbles = [
      { x: cx - r * 1.75, y: cy - r * 0.28, br: r * 0.34 },
      { x: cx + r * 1.75, y: cy + r * 0.14, br: r * 0.28 },
    ];
    for (let idx = 0; idx < bubbles.length; idx++) {
      const b = bubbles[idx];
      const dy = Math.sin(t * 2.4 + idx * 2) * 5;
      if (isSpriteReady(sprites.octaBubble)) {
        const size = b.br * 2.6;
        ctx.drawImage(sprites.octaBubble, b.x - size * 0.5, b.y + dy - size * 0.5, size, size);
      } else {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.28)';
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(b.x, b.y + dy, b.br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    return;
  }

  // Fallback procedural OCTA-842
  for (let i = 0; i < 8; i++) {
    const baseAngle = Math.PI * 0.08 + (Math.PI * 0.84 * i) / 7;
    const wave = Math.sin(t * 2.2 + i * 0.85) * 0.22;
    const sx = cx + Math.cos(baseAngle) * r * 0.45;
    const sy = cy + Math.sin(baseAngle) * r * 0.45;
    const cp1x = cx + Math.cos(baseAngle - 0.22 + wave) * r * 1.15;
    const cp1y = cy + Math.sin(baseAngle - 0.22 + wave) * r * 1.15;
    const cp2x = cx + Math.cos(baseAngle + 0.22 - wave) * r * 1.65;
    const cp2y = cy + Math.sin(baseAngle + 0.22 - wave) * r * 1.65;
    const tipX = cx + Math.cos(baseAngle + wave * 1.1) * r * 2.05;
    const tipY = cy + Math.sin(baseAngle + wave * 1.1) * r * 2.05;

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4C1D95';
    ctx.lineWidth = Math.max(7, r * 0.24);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#C026D3';
    ctx.lineWidth = Math.max(3, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tipX, tipY);
    ctx.stroke();

    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.arc(cp1x, cp1y, Math.max(2.2, r * 0.07), 0, Math.PI * 2);
    ctx.arc(cp2x, cp2y, Math.max(2, r * 0.06), 0, Math.PI * 2);
    ctx.fill();
  }

  const aura = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.85);
  aura.addColorStop(0, 'rgba(217, 70, 239, 0.35)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.85, 0, Math.PI * 2);
  ctx.fill();

  const mantleGrad = ctx.createRadialGradient(
    cx - r * 0.18,
    cy - r * 0.28,
    r * 0.12,
    cx,
    cy,
    r * 1.05
  );
  mantleGrad.addColorStop(0, '#F0ABFC');
  mantleGrad.addColorStop(0.38, '#9333EA');
  mantleGrad.addColorStop(0.8, '#4C1D95');
  mantleGrad.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = mantleGrad;
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.06, r * 0.96, r * 1.04, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const eyes = [
    { x: cx - r * 0.34, y: cy + r * 0.15, rad: r * 0.19 },
    { x: cx + r * 0.34, y: cy + r * 0.15, rad: r * 0.19 },
    { x: cx - r * 0.16, y: cy + r * 0.4, rad: r * 0.09 },
    { x: cx + r * 0.16, y: cy + r * 0.4, rad: r * 0.09 },
  ];
  for (const eye of eyes) {
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, eye.rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, eye.rad * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.ellipse(eye.x, eye.y, eye.rad * 0.25, eye.rad * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBB55Figure(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  phase: number,
  alpha: number,
  isReal: boolean,
  showClueHighlight: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  const skinHighlight = '#64748B';
  const skinMid = '#334155';
  const skinDark = '#151922';
  const rim = '#94A3B8';

  const strideA = Math.sin(phase);
  const strideB = Math.sin(phase + Math.PI);
  const liftA = Math.max(0, Math.cos(phase)) * 4 * scale;
  const liftB = Math.max(0, Math.cos(phase + Math.PI)) * 4 * scale;

  // Legs
  for (const [hipX, stride, lift] of [
    [-4.5 * scale, strideA, liftA],
    [4.5 * scale, strideB, liftB],
  ] as const) {
    const kneeX = hipX + stride * 2.8 * scale;
    const kneeY = 16 * scale - lift * 0.3;
    const footX = hipX * 1.1 + stride * 7 * scale;
    const footY = 27.5 * scale - lift;

    ctx.strokeStyle = skinMid;
    ctx.lineWidth = Math.max(3, 3.8 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, 4 * scale);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Flat feet
    ctx.fillStyle = skinMid;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(footX + 1.5 * scale, footY + 1.5 * scale, 5.4 * scale, 2.3 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Muscular torso
  const torsoGrad = ctx.createLinearGradient(-14 * scale, -16 * scale, 14 * scale, 6 * scale);
  torsoGrad.addColorStop(0, skinHighlight);
  torsoGrad.addColorStop(0.45, skinMid);
  torsoGrad.addColorStop(1, skinDark);
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-14.6 * scale, -16 * scale);
  ctx.lineTo(14.6 * scale, -14.8 * scale);
  ctx.quadraticCurveTo(12 * scale, -4 * scale, 7.2 * scale, 6 * scale);
  ctx.lineTo(-7.2 * scale, 6 * scale);
  ctx.quadraticCurveTo(-12 * scale, -4 * scale, -14.6 * scale, -16 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle asymmetric ridge on real BB-55
  if (isReal) {
    ctx.strokeStyle = showClueHighlight ? '#38BDF8' : '#7C8596';
    ctx.lineWidth = Math.max(1.4, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(-12.2 * scale, -14 * scale);
    ctx.quadraticCurveTo(-8 * scale, -11 * scale, -4.4 * scale, -12.5 * scale);
    ctx.stroke();
  }

  // Overlong arms + 4-finger hands
  for (const side of [-1, 1] as const) {
    ctx.strokeStyle = skinMid;
    ctx.lineWidth = Math.max(2.2, 2.9 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14 * scale * side, -14.8 * scale);
    ctx.lineTo(16.4 * scale * side, -0.8 * scale);
    ctx.lineTo(15.6 * scale * side, 14.6 * scale);
    ctx.stroke();

    for (const fAngle of [-0.36, -0.11, 0.13, 0.37]) {
      ctx.lineWidth = Math.max(1, 1.3 * scale);
      ctx.beginPath();
      ctx.moveTo(15.6 * scale * side, 15.6 * scale);
      ctx.lineTo(
        15.6 * scale * side + Math.sin(fAngle) * 5.6 * scale,
        15.6 * scale + Math.cos(fAngle) * 5.6 * scale
      );
      ctx.stroke();
    }
  }

  // Cranium & calm face
  ctx.fillStyle = skinMid;
  ctx.fillRect(-2.4 * scale, -21.5 * scale, 4.8 * scale, 6 * scale);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -25.2 * scale, 5.2 * scale, 6.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#090B10';
  ctx.beginPath();
  ctx.arc(-1.9 * scale, -25.8 * scale, 1.15 * scale, 0, Math.PI * 2);
  ctx.arc(2 * scale, -25.8 * scale, 1.15 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#14171E';
  ctx.lineWidth = 1 * scale;
  ctx.beginPath();
  ctx.moveTo(-1.7 * scale, -21.5 * scale);
  ctx.lineTo(1.7 * scale, -21.5 * scale);
  ctx.stroke();

  ctx.restore();
}

function drawBB55Artwork(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  mode: 'reveal' | 'intel'
) {
  const cx = w * 0.5;
  const cy = h * 0.54;
  const scale = Math.min(w, h) / (mode === 'reveal' ? 115 : 132);

  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(w, h) * 0.72);
  bg.addColorStop(0, '#1B1038');
  bg.addColorStop(0.55, '#070B18');
  bg.addColorStop(1, '#03050C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 40; i++) {
    const sx = ((Math.sin(i * 63.1) + 1) * 0.5) * w;
    const sy = ((Math.cos(i * 39.7) + 1) * 0.5) * h;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(192, 132, 252, 0.52)' : 'rgba(203, 213, 225, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 2) + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const sprites = getGameSprites();
  const walkReady = sprites.bb55WalkFrames.every(isSpriteReady);
  const clonesReady = sprites.bb55Clones.every(isSpriteReady);

  if (isSpriteReady(sprites.bb55Main) && walkReady && sprites.bb55Main.naturalHeight > 0) {
    if (mode === 'reveal') {
      const figH = Math.min(h * 0.84, w * 0.74);
      const len = sprites.bb55WalkFrames.length;
      const walkIdx = ((Math.floor(Math.max(0, t) * 4.2) % len) + len) % len;
      const walkSprite = sprites.bb55WalkFrames[walkIdx] ?? sprites.bb55Main;
      const walkH = figH * 0.88;
      const walkW =
        walkSprite.naturalHeight > 0
          ? walkH * (walkSprite.naturalWidth / walkSprite.naturalHeight)
          : walkH * 0.55;

      // Trailing moonwalk silhouette echoes
      ctx.save();
      ctx.globalAlpha = 0.26;
      ctx.drawImage(walkSprite, cx - w * 0.18 - walkW * 0.5, cy - walkH * 0.52, walkW, walkH);
      ctx.drawImage(walkSprite, cx + w * 0.18 - walkW * 0.5, cy - walkH * 0.52, walkW, walkH);
      ctx.restore();

      const mainW = figH * (sprites.bb55Main.naturalWidth / sprites.bb55Main.naturalHeight);
      const aura = ctx.createRadialGradient(cx, cy, figH * 0.08, cx, cy, figH * 0.65);
      aura.addColorStop(0, 'rgba(147, 51, 234, 0.34)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, figH * 0.65, 0, Math.PI * 2);
      ctx.fill();

      const bobY = Math.sin(t * 2.1) * 3;
      ctx.drawImage(
        sprites.bb55Main,
        cx - mainW * 0.5,
        cy + bobY - figH * 0.52,
        mainW,
        figH
      );
      return;
    }

    // Intel hologram: tactical grid + 2 Clones + 1 Real Target
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 26; x < w; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 26; y < h; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const sep = Math.min(w * 0.27, 130);
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx - sep, cy - h * 0.06);
    ctx.lineTo(cx, cy - h * 0.06);
    ctx.lineTo(cx + sep, cy - h * 0.06);
    ctx.stroke();
    ctx.setLineDash([]);

    const realH = Math.min(h * 0.72, w * 0.5);
    const realW = realH * (sprites.bb55Main.naturalWidth / sprites.bb55Main.naturalHeight);
    const cloneH = realH * 0.86;
    const cLeft = clonesReady ? sprites.bb55Clones[0] : sprites.bb55Main;
    const cRight = clonesReady ? sprites.bb55Clones[1] : sprites.bb55Main;
    const cLeftW = cloneH * (cLeft.naturalWidth / cLeft.naturalHeight);
    const cRightW = cloneH * (cRight.naturalWidth / cRight.naturalHeight);

    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.drawImage(cLeft, cx - sep - cLeftW * 0.5, cy - cloneH * 0.56, cLeftW, cloneH);
    ctx.drawImage(cRight, cx + sep - cRightW * 0.5, cy - cloneH * 0.56, cRightW, cloneH);
    ctx.restore();

    ctx.drawImage(sprites.bb55Main, cx - realW * 0.5, cy - realH * 0.58, realW, realH);

    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('1-HIT CLONE', cx - sep, cy + realH * 0.43);
    ctx.fillText('1-HIT CLONE', cx + sep, cy + realH * 0.43);
    ctx.fillStyle = '#C084FC';
    ctx.fillText('REAL TARGET', cx, cy + realH * 0.46);
    return;
  }

  // Fallback procedural BB-55 artwork while images load
  const moonwalkPhase = t * 3.1;

  if (mode === 'reveal') {
    drawBB55Figure(ctx, cx - w * 0.14, cy, scale * 0.9, moonwalkPhase - 0.8, 0.25, false, false);
    drawBB55Figure(ctx, cx + w * 0.14, cy, scale * 0.9, moonwalkPhase + 0.8, 0.25, false, false);
    drawBB55Figure(ctx, cx, cy, scale * 1.15, moonwalkPhase, 1, true, false);
  } else {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 26; x < w; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 26; y < h; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const sep = Math.min(w * 0.27, 130);
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx - sep, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sep, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    drawBB55Figure(ctx, cx - sep, cy, scale * 0.92, moonwalkPhase + 0.5, 0.72, false, false);
    drawBB55Figure(ctx, cx, cy, scale * 1.05, moonwalkPhase, 1, true, true);
    drawBB55Figure(ctx, cx + sep, cy, scale * 0.92, moonwalkPhase + 1.2, 0.72, false, false);

    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('1-HIT CLONE', cx - sep, cy + 44 * scale);
    ctx.fillText('1-HIT CLONE', cx + sep, cy + 44 * scale);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('REAL TARGET', cx, cy + 46 * scale);
  }
}

function drawFinalSerpentArtwork(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  mode: 'reveal' | 'intel'
) {
  // Deep void backdrop where stars visibly extinguish behind the Vantablack body
  ctx.fillStyle = '#03050B';
  ctx.fillRect(0, 0, w, h);

  const starCount = 64;
  for (let i = 0; i < starCount; i++) {
    const sx = ((Math.sin(i * 113.9) + 1) * 0.5) * w;
    const sy = ((Math.cos(i * 71.3) + 1) * 0.5) * h;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(134, 239, 172, 0.35)' : 'rgba(226, 232, 240, 0.55)';
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 2) + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (mode === 'intel') {
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.11)';
    ctx.lineWidth = 1;
    for (let x = 28; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 28; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  const sprites = getGameSprites();
  const cx = w * 0.5;
  const cy = h * 0.5;

  if (isSpriteReady(sprites.finalVortex)) {
    const vSize = Math.min(w, h) * (mode === 'reveal' ? 0.92 : 0.78);
    ctx.save();
    ctx.translate(cx, mode === 'reveal' ? cy : h * 0.43);
    ctx.rotate(t * 0.42);
    ctx.globalAlpha = mode === 'reveal' ? 0.32 + Math.sin(t * 2) * 0.05 : 0.24;
    ctx.drawImage(sprites.finalVortex, -vSize * 0.5, -vSize * 0.5, vSize, vSize);
    ctx.restore();
  }

  if (mode === 'reveal' && isSpriteReady(sprites.finalSerpentFull) && sprites.finalSerpentFull.naturalHeight > 0) {
    const bobY = Math.sin(t * 1.6) * 3.5;
    const drawH = Math.min(h * 0.88, w * 0.84);
    const drawW = drawH * (sprites.finalSerpentFull.naturalWidth / sprites.finalSerpentFull.naturalHeight);

    const aura = ctx.createRadialGradient(cx, cy, drawH * 0.1, cx, cy, drawH * 0.65);
    aura.addColorStop(0, 'rgba(34, 197, 94, 0.24)');
    aura.addColorStop(0.55, 'rgba(20, 83, 45, 0.14)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, drawH * 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(sprites.finalSerpentFull, cx - drawW * 0.5, cy + bobY - drawH * 0.5, drawW, drawH);
    return;
  }

  if (mode === 'intel' && isSpriteReady(sprites.finalHeadFront) && sprites.finalHeadFront.naturalHeight > 0) {
    const headCy = h * 0.37;
    const drawH = Math.min(h * 0.62, w * 0.56);
    const drawW = drawH * (sprites.finalHeadFront.naturalWidth / sprites.finalHeadFront.naturalHeight);
    const topLeftX = cx - drawW * 0.5;
    const topLeftY = headCy - drawH * 0.5;

    if (isSpriteReady(sprites.finalEnergyRing)) {
      const rSize = drawH * 1.25;
      ctx.save();
      ctx.translate(cx, headCy);
      ctx.rotate(-t * 0.5);
      ctx.globalAlpha = 0.28;
      ctx.drawImage(sprites.finalEnergyRing, -rSize * 0.5, -rSize * 0.5, rSize, rSize);
      ctx.restore();
    }

    ctx.drawImage(sprites.finalHeadFront, topLeftX, topLeftY, drawW, drawH);

    // Measured eye coordinates on final_head_front.png: left (0.343, 0.571), right (0.671, 0.583)
    const eyes = [
      { x: topLeftX + drawW * 0.343, y: topLeftY + drawH * 0.571, tx: cx - drawW * 0.36 },
      { x: topLeftX + drawW * 0.671, y: topLeftY + drawH * 0.583, tx: cx + drawW * 0.36 },
    ];
    const targetY = h * 0.88;
    const beamProg = (Math.sin(t * 2.2) + 1) * 0.5;

    for (const eye of eyes) {
      ctx.save();
      ctx.strokeStyle = `rgba(34, 197, 94, ${0.28 + beamProg * 0.28})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(eye.x, eye.y);
      ctx.lineTo(eye.tx, targetY);
      ctx.stroke();

      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(eye.x, eye.y);
      ctx.lineTo(eye.tx, targetY);
      ctx.stroke();

      ctx.strokeStyle = '#ECFDF5';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(eye.x, eye.y);
      ctx.lineTo(eye.tx, targetY);
      ctx.stroke();
      ctx.restore();
    }

    if (isSpriteReady(sprites.finalTargetFrame)) {
      const fSize = 38;
      ctx.save();
      ctx.translate(cx, targetY - 6);
      ctx.rotate(t * 0.9);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(sprites.finalTargetFrame, -fSize * 0.5, -fSize * 0.5, fSize, fSize);
      ctx.restore();
    }

    // Visual preview of the 5-spike green volley arcing downward from its jaws
    const spikeOriginY = topLeftY + drawH * 0.76;
    const spikeTravel = (t * 0.7) % 1;
    const spikeFan = [-0.26, -0.13, 0, 0.13, 0.26];
    for (const offset of spikeFan) {
      const angle = Math.PI / 2 + offset;
      const dist = 16 + spikeTravel * (h * 0.22);
      const sx = cx + Math.cos(angle) * dist;
      const sy = spikeOriginY + Math.sin(angle) * dist;
      const alpha = spikeTravel < 0.75 ? 0.9 : (1 - spikeTravel) / 0.25 * 0.9;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#BBF7D0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-3, 4);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-3, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  const headX = w * 0.5;
  const headY = mode === 'reveal' ? h * 0.48 : h * 0.42;
  const hr = Math.min(w, h) * (mode === 'reveal' ? 0.16 : 0.13);

  // Fallback procedural Vantablack serpent while sprites load
  const segCount = 26;
  ctx.lineCap = 'round';
  for (let i = segCount; i >= 0; i--) {
    const frac = i / segCount;
    const sx =
      headX -
      frac * w * 0.44 +
      Math.sin(t * 1.4 - i * 0.35) * (hr * (0.6 + frac * 1.1));
    const sy =
      headY -
      frac * h * 0.42 +
      Math.cos(t * 1.1 - i * 0.28) * (hr * (0.45 + frac * 0.7));
    const sr = hr * (0.95 - frac * 0.55);

    ctx.fillStyle = 'rgba(20, 40, 28, 0.26)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr + 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#010102';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const voidHalo = ctx.createRadialGradient(headX, headY, hr * 0.4, headX, headY, hr * 2.5);
  voidHalo.addColorStop(0, 'rgba(1, 1, 2, 0.92)');
  voidHalo.addColorStop(1, 'rgba(1, 1, 2, 0)');
  ctx.fillStyle = voidHalo;
  ctx.beginPath();
  ctx.arc(headX, headY, hr * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(headX, headY);
  ctx.fillStyle = '#010102';
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, hr * 1.2);
  ctx.lineTo(-hr * 0.68, hr * 0.52);
  ctx.lineTo(-hr * 1.16, -hr * 0.25);
  ctx.lineTo(-hr * 1.4, -hr * 1.2);
  ctx.lineTo(-hr * 0.52, -hr * 0.72);
  ctx.lineTo(0, -hr * 0.92);
  ctx.lineTo(hr * 0.52, -hr * 0.72);
  ctx.lineTo(hr * 1.4, -hr * 1.2);
  ctx.lineTo(hr * 1.16, -hr * 0.25);
  ctx.lineTo(hr * 0.68, hr * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const leftEye = { x: -hr * 0.42, y: hr * 0.12 };
  const rightEye = { x: hr * 0.42, y: hr * 0.12 };
  const pulse = 1 + Math.sin(t * 3.4) * 0.1;

  if (mode === 'intel') {
    const beamProg = (Math.sin(t * 2.2) + 1) * 0.5;
    for (const eye of [leftEye, rightEye]) {
      const targetX = eye.x * 1.45;
      const targetY = h * 0.48;
      ctx.strokeStyle = `rgba(34, 197, 94, ${0.28 + beamProg * 0.28})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(eye.x, eye.y);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(eye.x, eye.y);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      ctx.strokeStyle = '#ECFDF5';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(eye.x, eye.y);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
    }
  }

  for (const eye of [leftEye, rightEye]) {
    const er = Math.max(6, hr * 0.22) * pulse;
    const aura = ctx.createRadialGradient(eye.x, eye.y, 1, eye.x, eye.y, er * 3.2);
    aura.addColorStop(0, 'rgba(220, 252, 231, 0.98)');
    aura.addColorStop(0.3, 'rgba(74, 222, 128, 0.9)');
    aura.addColorStop(0.65, 'rgba(22, 163, 74, 0.35)');
    aura.addColorStop(1, 'rgba(22, 163, 74, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, er * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(eye.x, eye.y, er * 1.1, er * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.ellipse(eye.x, eye.y, er * 0.68, er * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#020604';
    ctx.beginPath();
    ctx.ellipse(eye.x, eye.y, er * 0.2, er * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export const BossBriefingArt: React.FC<BossBriefingArtProps> = ({
  bossType,
  mode,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    getGameSprites();
    let frameId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(150, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const t = Math.max(0, (now - start) / 1000);
      if (bossType === 'OCTA_842') {
        drawOctaArtwork(ctx, w, h, t, mode);
      } else if (bossType === 'BB_55') {
        drawBB55Artwork(ctx, w, h, t, mode);
      } else {
        drawFinalSerpentArtwork(ctx, w, h, t, mode);
      }

      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameId);
  }, [bossType, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={
        bossType === 'FINAL_BOSS'
          ? 'Unidentified cosmic serpent visual scan'
          : `${bossType} visual scan`
      }
      className={`block h-full w-full ${className}`}
    />
  );
};
