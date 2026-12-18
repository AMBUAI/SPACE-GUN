import { getFinalBossEyePositions } from '../systems/finalBossSystem';
import { CameraState, FinalBossState, PlayerState } from '../../types/game';
import { getGameSprites, isSpriteReady } from './gameSprites';

function worldToScreen(
  wx: number,
  wy: number,
  camera: CameraState,
  vw: number,
  vh: number
): { x: number; y: number } {
  return {
    x: vw / 2 + (wx - camera.x) * camera.pixelsPerMeter,
    y: vh / 2 + (wy - camera.y) * camera.pixelsPerMeter,
  };
}

export function drawFinalBossEncounter(
  ctx: CanvasRenderingContext2D,
  finalBoss: FinalBossState,
  player: PlayerState,
  camera: CameraState,
  vw: number,
  vh: number
): void {
  if (!finalBoss.active) return;

  const isHit = finalBoss.hitFlashTimer > 0;
  const laser = finalBoss.activeLaser;
  const sprites = getGameSprites();

  // Determine head facing angle: lock onto active laser target during telegraph/beam, else track player
  const aimTargetX = laser ? laser.targetX : player.x;
  const aimTargetY = laser ? laser.targetY : player.y;
  const headAngle = Math.atan2(aimTargetY - finalBoss.headY, aimTargetX - finalBoss.headX);

  const bodyFill = isHit ? '#0B1613' : '#020205';
  const rimStroke = isHit ? 'rgba(74, 222, 128, 0.42)' : 'rgba(76, 29, 149, 0.24)';

  const hPos = worldToScreen(finalBoss.headX, finalBoss.headY, camera, vw, vh);
  const hr = finalBoss.headRadius * camera.pixelsPerMeter;

  // 0. Subtle cosmic emerald rift vortex swirling behind the centered serpent head
  if (isSpriteReady(sprites.finalVortex)) {
    const vSize = hr * 3.6;
    ctx.save();
    ctx.translate(hPos.x, hPos.y);
    ctx.rotate(finalBoss.slitherPhase * 0.45);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = laser ? 0.34 : 0.18 + Math.sin(finalBoss.slitherPhase * 1.6) * 0.04;
    ctx.drawImage(sprites.finalVortex, -vSize * 0.5, -vSize * 0.5, vSize, vSize);
    ctx.restore();
  }

  // 1. Draw gigantic armored serpent body using the extracted Variant 1 – Classic skin
  const segs = finalBoss.segments;
  if (segs.length > 0) {
    const hasSkinSeg =
      isSpriteReady(sprites.finalSkinSegment) && sprites.finalSkinSegment.naturalWidth > 0;

    if (hasSkinSeg) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Subtle dark cosmic occlusion silhouette behind the armored body for crisp separation over blue nebulae
      ctx.strokeStyle = isHit ? 'rgba(74, 222, 128, 0.24)' : 'rgba(2, 6, 12, 0.72)';
      for (let i = segs.length - 1; i >= 0; i--) {
        const seg = segs[i];
        const next = i === 0 ? { x: finalBoss.headX, y: finalBoss.headY } : segs[i - 1];
        const sPos = worldToScreen(seg.x, seg.y, camera, vw, vh);
        const nPos = worldToScreen(next.x, next.y, camera, vw, vh);
        const sr = seg.radius * camera.pixelsPerMeter;
        ctx.lineWidth = sr * 2.15;
        ctx.beginPath();
        ctx.moveTo(sPos.x, sPos.y);
        ctx.lineTo(nPos.x, nPos.y);
        ctx.stroke();
      }

      // Interlocking armored Variant 1 – Classic scale plates from tail tip forward to neck
      for (let i = segs.length - 1; i >= 0; i--) {
        const seg = segs[i];
        const next = i === 0 ? { x: finalBoss.headX, y: finalBoss.headY } : segs[i - 1];
        const sPos = worldToScreen(seg.x, seg.y, camera, vw, vh);
        const nPos = worldToScreen(next.x, next.y, camera, vw, vh);
        const segAngle = Math.atan2(nPos.y - sPos.y, nPos.x - sPos.x);
        const sr = seg.radius * camera.pixelsPerMeter;
        const nextR = (i === 0 ? finalBoss.headRadius * 0.88 : segs[i - 1].radius) * camera.pixelsPerMeter;
        const spanPx = Math.hypot(nPos.x - sPos.x, nPos.y - sPos.y);

        // Insert tightly-spaced sub-scales on thinner tail segments so scales never split apart
        const stepSize = Math.max(8, sr * 0.82);
        const subSteps = Math.max(1, Math.min(4, Math.ceil(spanPx / stepSize)));
        for (let k = 0; k < subSteps; k++) {
          const frac = k / subSteps;
          const drawX = sPos.x + (nPos.x - sPos.x) * frac;
          const drawY = sPos.y + (nPos.y - sPos.y) * frac;
          const r = sr + (nextR - sr) * frac;
          // Gently taper the very last plate entering the skull so it never pokes out behind the head when tilted
          const neckTuck = i === 0 ? 0.78 : i === 1 ? 0.92 : 1.0;
          const scaleLen = r * 2.55 * neckTuck;
          const scaleWidth = r * 2.12 * neckTuck;
          const backShift = i === 0 ? -r * 0.14 : 0;

          ctx.save();
          ctx.translate(drawX, drawY);
          ctx.rotate(segAngle);
          ctx.drawImage(
            sprites.finalSkinSegment,
            -scaleLen * 0.58 + backShift,
            -scaleWidth * 0.5,
            scaleLen,
            scaleWidth
          );
          if (isHit) {
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = 0.55;
            ctx.drawImage(
              sprites.finalSkinSegment,
              -scaleLen * 0.58 + backShift,
              -scaleWidth * 0.5,
              scaleLen,
              scaleWidth
            );
          }
          ctx.restore();
        }
      }

      ctx.restore();
    } else {
      // Fallback procedural body strictly while sprite image finishes loading
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = rimStroke;
      for (let i = segs.length - 1; i >= 0; i--) {
        const seg = segs[i];
        const next = i === 0 ? { x: finalBoss.headX, y: finalBoss.headY } : segs[i - 1];
        const sPos = worldToScreen(seg.x, seg.y, camera, vw, vh);
        const nPos = worldToScreen(next.x, next.y, camera, vw, vh);
        const sr = seg.radius * camera.pixelsPerMeter;
        ctx.lineWidth = sr * 2 + 2.4;
        ctx.beginPath();
        ctx.moveTo(sPos.x, sPos.y);
        ctx.lineTo(nPos.x, nPos.y);
        ctx.stroke();
      }
      ctx.strokeStyle = bodyFill;
      for (let i = segs.length - 1; i >= 0; i--) {
        const seg = segs[i];
        const next = i === 0 ? { x: finalBoss.headX, y: finalBoss.headY } : segs[i - 1];
        const sPos = worldToScreen(seg.x, seg.y, camera, vw, vh);
        const nPos = worldToScreen(next.x, next.y, camera, vw, vh);
        const sr = seg.radius * camera.pixelsPerMeter;
        ctx.lineWidth = sr * 1.94;
        ctx.beginPath();
        ctx.moveTo(sPos.x, sPos.y);
        ctx.lineTo(nPos.x, nPos.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 2. Draw gigantic horned cosmic serpent head (centered once positioned)
  ctx.save();
  ctx.translate(hPos.x, hPos.y);
  ctx.rotate(headAngle);

  // Subtle dark occlusion halo around head
  const voidHalo = ctx.createRadialGradient(0, 0, hr * 0.4, 0, 0, hr * 2.1);
  voidHalo.addColorStop(0, 'rgba(1, 1, 2, 0.78)');
  voidHalo.addColorStop(1, 'rgba(1, 1, 2, 0)');
  ctx.fillStyle = voidHalo;
  ctx.beginPath();
  ctx.arc(0, 0, hr * 2.1, 0, Math.PI * 2);
  ctx.fill();

  const hasHeadSprite = isSpriteReady(sprites.finalHeadFront) && sprites.finalHeadFront.naturalHeight > 0;
  if (hasHeadSprite) {
    // final_head_front.png faces downward (+Y); measured eyes at ny=0.577, +/-0.164 * drawW
    const drawW = hr * 2.56;
    const drawH = drawW * (sprites.finalHeadFront.naturalHeight / sprites.finalHeadFront.naturalWidth);
    const anchorY = 0.51;

    ctx.save();
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(sprites.finalHeadFront, -drawW * 0.5, -drawH * anchorY, drawW, drawH);

    if (isHit) {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.72;
      ctx.drawImage(sprites.finalHeadFront, -drawW * 0.5, -drawH * anchorY, drawW, drawH);
    }
    ctx.restore();
  } else {
    // Fallback procedural horned cosmic serpent head
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hr * 1.24, 0);
    ctx.lineTo(hr * 0.56, hr * 0.62);
    ctx.lineTo(-hr * 0.2, hr * 1.08);
    ctx.lineTo(-hr * 1.15, hr * 1.36);
    ctx.lineTo(-hr * 0.72, hr * 0.54);
    ctx.lineTo(-hr * 0.92, 0);
    ctx.lineTo(-hr * 0.72, -hr * 0.54);
    ctx.lineTo(-hr * 1.15, -hr * 1.36);
    ctx.lineTo(-hr * 0.2, -hr * 1.08);
    ctx.lineTo(hr * 0.56, -hr * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isHit ? 'rgba(74, 222, 128, 0.5)' : 'rgba(51, 65, 85, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hr * 1.02, 0);
    ctx.lineTo(-hr * 0.55, 0);
    ctx.moveTo(hr * 0.35, -hr * 0.32);
    ctx.lineTo(-hr * 0.75, -hr * 0.88);
    ctx.moveTo(hr * 0.35, hr * 0.32);
    ctx.lineTo(-hr * 0.75, hr * 0.88);
    ctx.stroke();
  }

  ctx.restore();

  // 3. Intensely glowing GREEN eyes (exact world positions matching laser origin)
  const eyes = getFinalBossEyePositions(
    finalBoss.headX,
    finalBoss.headY,
    finalBoss.headRadius,
    headAngle
  );
  const eyePulse =
    laser && laser.elapsed < laser.telegraphDuration
      ? 1.35 + Math.sin(laser.elapsed * 26) * 0.2
      : 1 + Math.sin(finalBoss.slitherPhase * 2.2) * 0.08;

  for (const eyeWorld of [eyes.left, eyes.right]) {
    const ePos = worldToScreen(eyeWorld.x, eyeWorld.y, camera, vw, vh);
    const er = Math.max(5.5, hr * 0.2) * eyePulse;

    ctx.save();
    ctx.translate(ePos.x, ePos.y);
    ctx.rotate(headAngle);

    // Intense radial green glow accent aligned to both sprite and fallback eyes
    const greenAura = ctx.createRadialGradient(0, 0, er * 0.15, 0, 0, er * 2.8);
    greenAura.addColorStop(0, 'rgba(187, 247, 208, 0.92)');
    greenAura.addColorStop(0.28, 'rgba(74, 222, 128, 0.78)');
    greenAura.addColorStop(0.6, 'rgba(22, 163, 74, 0.28)');
    greenAura.addColorStop(1, 'rgba(22, 163, 74, 0)');
    ctx.fillStyle = greenAura;
    ctx.beginPath();
    ctx.arc(0, 0, er * 2.8, 0, Math.PI * 2);
    ctx.fill();

    if (!hasHeadSprite) {
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(0, 0, er * 1.15, er * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DCFCE7';
      ctx.beginPath();
      ctx.ellipse(0, 0, er * 0.75, er * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#020604';
      ctx.beginPath();
      ctx.ellipse(0, 0, er * 0.22, er * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (laser) {
      const flareImg = laser.elapsed >= laser.telegraphDuration ? sprites.finalEnergyBurst : sprites.finalEnergyRing;
      if (isSpriteReady(flareImg)) {
        const fSize = er * 2.05;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = laser.elapsed >= laser.telegraphDuration ? 0.72 : 0.45;
        ctx.drawImage(flareImg, -fSize * 0.5, -fSize * 0.5, fSize, fSize);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // Hit spark burst when struck by player plasma shots
  if (isHit) {
    const spark = sprites.finalHitSparks[Math.floor(finalBoss.slitherPhase * 10) % sprites.finalHitSparks.length];
    if (isSpriteReady(spark)) {
      const sSize = hr * 2.6;
      ctx.save();
      ctx.translate(hPos.x, hPos.y);
      ctx.rotate(finalBoss.slitherPhase * 2.5);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.78;
      ctx.drawImage(spark, -sSize * 0.5, -sSize * 0.5, sSize, sSize);
      ctx.restore();
    }
  }

  // 4a. Draw Green Eye Laser Telegraph & Twin Green Laser Beams
  if (laser) {
    const isFiring = laser.elapsed >= laser.telegraphDuration;
    for (const eyeWorld of [eyes.left, eyes.right]) {
      const ePos = worldToScreen(eyeWorld.x, eyeWorld.y, camera, vw, vh);
      const dx = laser.targetX - eyeWorld.x;
      const dy = laser.targetY - eyeWorld.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const endWorldX = eyeWorld.x + (dx / len) * 900;
      const endWorldY = eyeWorld.y + (dy / len) * 900;
      const endPos = worldToScreen(endWorldX, endWorldY, camera, vw, vh);

      ctx.save();
      if (!isFiring) {
        // Clear green targeting sightline telegraph so player can dodge with recoil
        const tProg = laser.elapsed / laser.telegraphDuration;
        const alpha = 0.28 + tProg * 0.55;
        ctx.strokeStyle = `rgba(74, 222, 128, ${alpha})`;
        ctx.lineWidth = 1.6 + tProg * 2.2;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.moveTo(ePos.x, ePos.y);
        ctx.lineTo(endPos.x, endPos.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Target lock reticle pulse at player's initiated position using extracted Target Frame sprite
        const tPos = worldToScreen(laser.targetX, laser.targetY, camera, vw, vh);
        if (isSpriteReady(sprites.finalTargetFrame)) {
          const rSize = 44 * (1 - tProg * 0.25);
          ctx.save();
          ctx.translate(tPos.x, tPos.y);
          ctx.rotate(tProg * Math.PI * 0.75);
          ctx.globalAlpha = 0.55 + tProg * 0.45;
          ctx.drawImage(sprites.finalTargetFrame, -rSize * 0.5, -rSize * 0.5, rSize, rSize);
          ctx.restore();
        } else {
          ctx.strokeStyle = `rgba(74, 222, 128, ${0.4 + tProg * 0.5})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(tPos.x, tPos.y, 18 * (1 - tProg * 0.35), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Active intense green laser beam
        const bProg =
          (laser.elapsed - laser.telegraphDuration) / Math.max(0.01, laser.beamDuration);
        const fade = bProg > 0.7 ? 1 - (bProg - 0.7) / 0.3 : 1;
        const beamPx = 12 * camera.pixelsPerMeter * (0.9 + Math.sin(bProg * 24) * 0.12);

        ctx.lineCap = 'round';
        // Outer neon green bloom
        ctx.strokeStyle = `rgba(34, 197, 94, ${0.42 * fade})`;
        ctx.lineWidth = beamPx * 2.3;
        ctx.beginPath();
        ctx.moveTo(ePos.x, ePos.y);
        ctx.lineTo(endPos.x, endPos.y);
        ctx.stroke();

        // Mid intense green beam
        ctx.strokeStyle = `rgba(74, 222, 128, ${0.92 * fade})`;
        ctx.lineWidth = beamPx * 1.1;
        ctx.beginPath();
        ctx.moveTo(ePos.x, ePos.y);
        ctx.lineTo(endPos.x, endPos.y);
        ctx.stroke();

        // Searing white-green core
        ctx.strokeStyle = `rgba(236, 253, 245, ${0.98 * fade})`;
        ctx.lineWidth = Math.max(2.5, beamPx * 0.38);
        ctx.beginPath();
        ctx.moveTo(ePos.x, ePos.y);
        ctx.lineTo(endPos.x, endPos.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4b. Muzzle energy flare when discharging a 5-spike volley
  if (finalBoss.spikeFlashTimer > 0 && isSpriteReady(sprites.finalEnergyBurst)) {
    const flashProg = finalBoss.spikeFlashTimer / 0.35;
    const muzzleDist = hr * 0.85;
    const mx = hPos.x + Math.cos(headAngle) * muzzleDist;
    const my = hPos.y + Math.sin(headAngle) * muzzleDist;
    const burstSize = hr * (1.5 + (1 - flashProg) * 0.9);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(headAngle);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = flashProg * 0.85;
    ctx.drawImage(sprites.finalEnergyBurst, -burstSize * 0.5, -burstSize * 0.5, burstSize, burstSize);
    ctx.restore();
  }

  // 4c. Draw razor-sharp glowing GREEN spikes fired in 5-spike volleys
  if (finalBoss.spikes.length > 0) {
    for (const spike of finalBoss.spikes) {
      const sPos = worldToScreen(spike.x, spike.y, camera, vw, vh);
      const sr = Math.max(5, spike.radius * camera.pixelsPerMeter);
      const spikeLen = sr * 3.1;
      const spikeHalfW = sr * 0.82;

      ctx.save();
      ctx.translate(sPos.x, sPos.y);
      ctx.rotate(spike.angle);

      // Emerald wake trail
      const trailGrad = ctx.createLinearGradient(-spikeLen * 1.45, 0, spikeLen * 0.4, 0);
      trailGrad.addColorStop(0, 'rgba(34, 197, 94, 0)');
      trailGrad.addColorStop(0.55, 'rgba(34, 197, 94, 0.38)');
      trailGrad.addColorStop(1, 'rgba(134, 239, 172, 0.72)');
      ctx.fillStyle = trailGrad;
      ctx.beginPath();
      ctx.moveTo(spikeLen * 0.25, -spikeHalfW * 0.42);
      ctx.lineTo(-spikeLen * 1.45, 0);
      ctx.lineTo(spikeLen * 0.25, spikeHalfW * 0.42);
      ctx.closePath();
      ctx.fill();

      // Neon green outer glow halo
      const glow = ctx.createRadialGradient(0, 0, sr * 0.2, 0, 0, spikeLen * 0.95);
      glow.addColorStop(0, 'rgba(134, 239, 172, 0.65)');
      glow.addColorStop(0.45, 'rgba(34, 197, 94, 0.34)');
      glow.addColorStop(1, 'rgba(22, 163, 74, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, spikeLen * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Outer barbed green crystal spike silhouette
      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = '#86EFAC';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(spikeLen * 0.92, 0); // Razor front tip
      ctx.lineTo(-spikeLen * 0.22, spikeHalfW); // Upper fin
      ctx.lineTo(-spikeLen * 0.58, spikeHalfW * 0.42); // Rear barb notch
      ctx.lineTo(-spikeLen * 0.38, 0); // Center tail recess
      ctx.lineTo(-spikeLen * 0.58, -spikeHalfW * 0.42);
      ctx.lineTo(-spikeLen * 0.22, -spikeHalfW); // Lower fin
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner bright emerald crystal body
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.moveTo(spikeLen * 0.82, 0);
      ctx.lineTo(-spikeLen * 0.14, spikeHalfW * 0.58);
      ctx.lineTo(-spikeLen * 0.32, 0);
      ctx.lineTo(-spikeLen * 0.14, -spikeHalfW * 0.58);
      ctx.closePath();
      ctx.fill();

      // Incandescent white-green central spine
      ctx.fillStyle = '#ECFDF5';
      ctx.beginPath();
      ctx.moveTo(spikeLen * 0.72, 0);
      ctx.lineTo(-spikeLen * 0.06, spikeHalfW * 0.2);
      ctx.lineTo(-spikeLen * 0.2, 0);
      ctx.lineTo(-spikeLen * 0.06, -spikeHalfW * 0.2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }
}
