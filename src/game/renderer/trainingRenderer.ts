import { GameSettings, PlayerIdentity } from '../../types/game';
import {
  drawAimReticle,
  drawBullets,
  drawParticlesAndNotices,
  drawPlayerAstronaut,
  worldToScreen,
} from './spriteRenderer';
import { TrainingWorldState } from '../systems/trainingSystem';

function drawTrainingGridBackground(
  ctx: CanvasRenderingContext2D,
  training: TrainingWorldState,
  vw: number,
  vh: number
): void {
  const { world } = training;
  const { camera, arena } = world;

  // Distinct ISRO orbital simulation slate-navy backdrop (clearly different from deep space)
  const bg = ctx.createRadialGradient(vw * 0.5, vh * 0.5, 40, vw * 0.5, vh * 0.5, Math.max(vw, vh));
  bg.addColorStop(0, '#09182E');
  bg.addColorStop(1, '#040914');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, vw, vh);

  const stepM = 40;
  const stepPx = stepM * camera.pixelsPerMeter;

  if (arena) {
    const topLeft = worldToScreen(arena.left, arena.top, camera, vw, vh);
    const bottomRight = worldToScreen(arena.right, arena.bottom, camera, vw, vh);
    const wPx = bottomRight.x - topLeft.x;
    const hPx = bottomRight.y - topLeft.y;

    ctx.save();
    ctx.beginPath();
    ctx.rect(topLeft.x, topLeft.y, wPx, hPx);
    ctx.clip();

    ctx.fillStyle = 'rgba(7, 19, 38, 0.78)';
    ctx.fillRect(topLeft.x, topLeft.y, wPx, hPx);

    // Holo-sim coordinate grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let x = arena.left; x <= arena.right; x += stepM) {
      const p = worldToScreen(x, 0, camera, vw, vh);
      ctx.beginPath();
      ctx.moveTo(p.x, topLeft.y);
      ctx.lineTo(p.x, bottomRight.y);
      ctx.stroke();
    }
    for (let y = arena.top; y <= arena.bottom; y += stepM) {
      const p = worldToScreen(0, y, camera, vw, vh);
      ctx.beginPath();
      ctx.moveTo(topLeft.x, p.y);
      ctx.lineTo(bottomRight.x, p.y);
      ctx.stroke();
    }

    // Subtle ISRO sim chamber watermark on floor
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.textAlign = 'center';
    ctx.fillText('ISRO // ZERO-G TRAINING SIM BAY', topLeft.x + wPx / 2, bottomRight.y - 16);

    ctx.restore();

    // Cyan-amber training enclosure border
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(topLeft.x, topLeft.y, wPx, hPx);
  } else {
    // Open-Space Travelling sector grid following camera
    const startWorldX = Math.floor((camera.x - vw / (2 * camera.pixelsPerMeter)) / stepM) * stepM;
    const endWorldX = camera.x + vw / (2 * camera.pixelsPerMeter) + stepM;
    const startWorldY = Math.floor((camera.y - vh / (2 * camera.pixelsPerMeter)) / stepM) * stepM;
    const endWorldY = camera.y + vh / (2 * camera.pixelsPerMeter) + stepM;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.13)';
    ctx.lineWidth = 1;
    for (let x = startWorldX; x <= endWorldX; x += stepM) {
      const p = worldToScreen(x, camera.y, camera, vw, vh);
      ctx.beginPath();
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, vh);
      ctx.stroke();
    }
    for (let y = startWorldY; y <= endWorldY; y += stepM) {
      const p = worldToScreen(camera.x, y, camera, vw, vh);
      ctx.beginPath();
      ctx.moveTo(0, p.y);
      ctx.lineTo(vw, p.y);
      ctx.stroke();
    }

    // Subtle distance rings around orbital origin
    const origin = worldToScreen(0, 0, camera, vw, vh);
    for (const ringM of [250, 500, 750]) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, ringM * camera.pixelsPerMeter, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    void stepPx;
  }
}

function drawTrainingWaypoints(
  ctx: CanvasRenderingContext2D,
  training: TrainingWorldState,
  vw: number,
  vh: number
): void {
  const { world, waypoints, activeWaypointIndex, recommendedShotAngle } = training;
  const { camera, player } = world;
  const pulse = 0.85 + Math.sin(performance.now() * 0.006) * 0.15;

  waypoints.forEach((wp, idx) => {
    const isActive = idx === activeWaypointIndex && !wp.cleared;
    const pos = worldToScreen(wp.x, wp.y, camera, vw, vh);
    const r = wp.radius * camera.pixelsPerMeter;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    if (wp.cleared) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isActive) {
      const halo = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.45);
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#E0F2FE';
      ctx.textAlign = 'center';
      ctx.fillText(wp.label, 0, -r - 8);
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  });

  // Visual directional guide arrow from player showing recommended shot angle vs opposite travel
  if (recommendedShotAngle !== null && !training.stageCompleteDelayTimer) {
    const pPos = worldToScreen(player.x, player.y, camera, vw, vh);
    const activeWp = waypoints[activeWaypointIndex];

    // 1. Travel vector dashed line to target beacon
    if (activeWp) {
      const wPos = worldToScreen(activeWp.x, activeWp.y, camera, vw, vh);
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.38)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(pPos.x, pPos.y);
      ctx.lineTo(wPos.x, wPos.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Pulsing amber "SHOOT HERE" arrow indicating required firing angle
    const guideDist = Math.max(48, player.radius * camera.pixelsPerMeter * 2.7);
    const gx = pPos.x + Math.cos(recommendedShotAngle) * guideDist;
    const gy = pPos.y + Math.sin(recommendedShotAngle) * guideDist;

    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.82)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(
      pPos.x + Math.cos(recommendedShotAngle) * (player.radius * camera.pixelsPerMeter * 1.4),
      pPos.y + Math.sin(recommendedShotAngle) * (player.radius * camera.pixelsPerMeter * 1.4)
    );
    ctx.lineTo(gx, gy);
    ctx.stroke();

    ctx.translate(gx, gy);
    ctx.rotate(recommendedShotAngle);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();

    ctx.rotate(-recommendedShotAngle);
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'center';
    ctx.fillText('SHOOT', 0, 18);
    ctx.restore();
  }

  // Compass pointer when active Space Travel gate is distant or offscreen
  if (training.stage.id === 'SPACE_TRAVEL') {
    const activeWp = waypoints[activeWaypointIndex];
    if (activeWp) {
      const pPos = worldToScreen(player.x, player.y, camera, vw, vh);
      const dx = activeWp.x - player.x;
      const dy = activeWp.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 55) {
        const ang = Math.atan2(dy, dx);
        const pointerDist = 54;
        const px = pPos.x + Math.cos(ang) * pointerDist;
        const py = pPos.y + Math.sin(ang) * pointerDist;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();

        ctx.rotate(-ang);
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#A7F3D0';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(dist)}m`, 0, -10);
        ctx.restore();
      }
    }
  }
}

function drawTrainingObstacles(
  ctx: CanvasRenderingContext2D,
  training: TrainingWorldState,
  vw: number,
  vh: number
): void {
  const { camera } = training.world;
  for (const obs of training.obstacles) {
    const pos = worldToScreen(obs.x, obs.y, camera, vw, vh);
    const r = obs.radius * camera.pixelsPerMeter;
    if (pos.x < -r * 2 || pos.x > vw + r * 2 || pos.y < -r * 2 || pos.y > vh + r * 2) continue;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Metallic octagonal ISRO training bumper pylon
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 ${Math.max(8, Math.round(r * 0.34))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BARRIER', 0, 0.5);

    ctx.restore();
  }
}

function drawTrainingTargets(
  ctx: CanvasRenderingContext2D,
  training: TrainingWorldState,
  vw: number,
  vh: number
): void {
  const { camera } = training.world;
  for (const target of training.targets) {
    const pos = worldToScreen(target.x, target.y, camera, vw, vh);
    const r = target.radius * camera.pixelsPerMeter;
    const pulse = 1 + Math.sin(target.pulsePhase) * 0.06;
    const isHit = target.hitFlashTimer > 0;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.75);
    glow.addColorStop(0, isHit ? 'rgba(56, 189, 248, 0.5)' : 'rgba(245, 158, 11, 0.32)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.75, 0, Math.PI * 2);
    ctx.fill();

    // Outer target drone ring
    ctx.fillStyle = isHit ? '#0EA5E9' : '#0F172A';
    ctx.strokeStyle = isHit ? '#E0F2FE' : '#F59E0B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bullseye inner ring
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Damaged target integrity bar
    if (target.hp < target.maxHp) {
      const barW = Math.max(26, r * 1.9);
      const pct = Math.max(0, target.hp / target.maxHp);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.fillRect(-barW / 2, -r - 10, barW, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-barW / 2, -r - 10, barW * pct, 4);
    }

    ctx.restore();
  }
}

export function renderTrainingWorld(
  ctx: CanvasRenderingContext2D,
  training: TrainingWorldState,
  identity: PlayerIdentity,
  settings: GameSettings,
  vw: number,
  vh: number,
  mouseScreenX: number,
  mouseScreenY: number,
  showCursorReticle: boolean
): void {
  const { world } = training;
  drawTrainingGridBackground(ctx, training, vw, vh);
  drawTrainingWaypoints(ctx, training, vw, vh);
  drawTrainingObstacles(ctx, training, vw, vh);
  drawTrainingTargets(ctx, training, vw, vh);
  drawBullets(ctx, world.bullets, world.camera, vw, vh);
  drawPlayerAstronaut(ctx, world.player, identity, world.camera, vw, vh);
  drawParticlesAndNotices(
    ctx,
    settings.particleEffects ? world.particles : [],
    world.notices,
    world.camera,
    vw,
    vh
  );
  drawAimReticle(
    ctx,
    mouseScreenX,
    mouseScreenY,
    world.player,
    world.camera,
    vw,
    vh,
    showCursorReticle
  );
}
