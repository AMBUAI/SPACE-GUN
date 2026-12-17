import { getFinalBossEyePositions } from '../systems/finalBossSystem';
import { CameraState, FinalBossState, PlayerState } from '../../types/game';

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

  // Determine head facing angle: lock onto active laser target during telegraph/beam, else track player
  const aimTargetX = laser ? laser.targetX : player.x;
  const aimTargetY = laser ? laser.targetY : player.y;
  const headAngle = Math.atan2(aimTargetY - finalBoss.headY, aimTargetX - finalBoss.headX);

  const bodyFill = isHit ? '#0B1312' : '#010102';
  const rimStroke = isHit ? 'rgba(74, 222, 128, 0.45)' : 'rgba(30, 41, 59, 0.36)';

  // 1. Draw gigantic Vantablack coiled serpent body (from tail forward to neck)
  const segs = finalBoss.segments;
  if (segs.length > 0) {
    // Deep cosmic shadow void beneath coils so it subtly absorbs surrounding nebula light
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = segs.length - 1; i >= 0; i--) {
      const seg = segs[i];
      const next = i === 0 ? { x: finalBoss.headX, y: finalBoss.headY } : segs[i - 1];
      const sPos = worldToScreen(seg.x, seg.y, camera, vw, vh);
      const nPos = worldToScreen(next.x, next.y, camera, vw, vh);
      const sr = seg.radius * camera.pixelsPerMeter;

      // Subtle ultra-faint silhouette rim
      ctx.strokeStyle = rimStroke;
      ctx.lineWidth = sr * 2 + 2;
      ctx.beginPath();
      ctx.moveTo(sPos.x, sPos.y);
      ctx.lineTo(nPos.x, nPos.y);
      ctx.stroke();

      // Light-absorbing Vantablack body fill
      ctx.strokeStyle = bodyFill;
      ctx.lineWidth = sr * 1.94;
      ctx.beginPath();
      ctx.moveTo(sPos.x, sPos.y);
      ctx.lineTo(nPos.x, nPos.y);
      ctx.stroke();

      // Subtle dorsal cosmic spines along every 3rd segment
      if (i % 3 === 0) {
        const segAngle = Math.atan2(nPos.y - sPos.y, nPos.x - sPos.x);
        const perpX = -Math.sin(segAngle);
        const perpY = Math.cos(segAngle);
        ctx.fillStyle = '#020205';
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.28)';
        ctx.lineWidth = 1;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sPos.x + perpX * sr * 0.72 * side, sPos.y + perpY * sr * 0.72 * side);
          ctx.lineTo(
            sPos.x + perpX * sr * 1.38 * side - Math.cos(segAngle) * sr * 0.45,
            sPos.y + perpY * sr * 1.38 * side - Math.sin(segAngle) * sr * 0.45
          );
          ctx.lineTo(
            sPos.x + perpX * sr * 0.55 * side - Math.cos(segAngle) * sr * 0.7,
            sPos.y + perpY * sr * 0.55 * side - Math.sin(segAngle) * sr * 0.7
          );
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // 2. Draw gigantic horned cosmic serpent head (centered once positioned)
  const hPos = worldToScreen(finalBoss.headX, finalBoss.headY, camera, vw, vh);
  const hr = finalBoss.headRadius * camera.pixelsPerMeter;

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

  // Swept alien cranial horns / crown plates
  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = rimStroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  // Snout tip
  ctx.moveTo(hr * 1.24, 0);
  // Right jaw & sweeping horn
  ctx.lineTo(hr * 0.56, hr * 0.62);
  ctx.lineTo(-hr * 0.2, hr * 1.08);
  ctx.lineTo(-hr * 1.15, hr * 1.36);
  ctx.lineTo(-hr * 0.72, hr * 0.54);
  // Neck rear
  ctx.lineTo(-hr * 0.92, 0);
  // Left sweeping horn & jaw
  ctx.lineTo(-hr * 0.72, -hr * 0.54);
  ctx.lineTo(-hr * 1.15, -hr * 1.36);
  ctx.lineTo(-hr * 0.2, -hr * 1.08);
  ctx.lineTo(hr * 0.56, -hr * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Whisper-thin obsidian cranial ridge contours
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

  ctx.restore();

  // 3. Draw intensely glowing GREEN eyes (using exact world positions matching laser origin)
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
    const er = Math.max(5.5, hr * 0.21) * eyePulse;

    ctx.save();
    ctx.translate(ePos.x, ePos.y);
    ctx.rotate(headAngle);

    // Intense radial green glow
    const greenAura = ctx.createRadialGradient(0, 0, er * 0.15, 0, 0, er * 3.1);
    greenAura.addColorStop(0, 'rgba(187, 247, 208, 0.98)');
    greenAura.addColorStop(0.28, 'rgba(74, 222, 128, 0.88)');
    greenAura.addColorStop(0.6, 'rgba(22, 163, 74, 0.35)');
    greenAura.addColorStop(1, 'rgba(22, 163, 74, 0)');
    ctx.fillStyle = greenAura;
    ctx.beginPath();
    ctx.arc(0, 0, er * 3.1, 0, Math.PI * 2);
    ctx.fill();

    // Glowing green almond-shaped cosmic serpent eye
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(0, 0, er * 1.15, er * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Searing white-green iris core
    ctx.fillStyle = '#DCFCE7';
    ctx.beginPath();
    ctx.ellipse(0, 0, er * 0.75, er * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Piercing dark vertical slit pupil
    ctx.fillStyle = '#020604';
    ctx.beginPath();
    ctx.ellipse(0, 0, er * 0.22, er * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 4. Draw ONLY attack: Green Eye Laser Telegraph & Twin Green Laser Beams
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

        // Target lock reticle pulse at player's initiated position
        const tPos = worldToScreen(laser.targetX, laser.targetY, camera, vw, vh);
        ctx.strokeStyle = `rgba(74, 222, 128, ${0.4 + tProg * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(tPos.x, tPos.y, 18 * (1 - tProg * 0.35), 0, Math.PI * 2);
        ctx.stroke();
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
}
