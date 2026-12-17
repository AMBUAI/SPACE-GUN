import { GAME_CONFIG } from '../../config/gameConfig';
import { BB55Entity, BB55State, CameraState, PlayerState } from '../../types/game';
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

function drawFourFingerHand(
  ctx: CanvasRenderingContext2D,
  handX: number,
  handY: number,
  scale: number,
  side: -1 | 1,
  skinColor: string,
  highlightColor: string,
  rimColor: string
): void {
  ctx.save();
  ctx.translate(handX, handY);
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = Math.max(0.8, 0.9 * scale);

  // Narrow gaunt palm
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.3 * scale, 3.0 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Strictly 4 elongated splayed fingers (never 5)
  const fingerAngles = [-0.38, -0.12, 0.13, 0.39];
  for (let i = 0; i < fingerAngles.length; i++) {
    const angle = fingerAngles[i] * side;
    const len = (i === 1 || i === 2 ? 6.8 : 5.6) * scale;
    const fx = Math.sin(angle) * len;
    const fy = Math.cos(angle) * len;

    ctx.strokeStyle = skinColor;
    ctx.lineWidth = Math.max(1.2, 1.4 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.sin(angle) * 1.4 * scale, 1.4 * scale);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    // Faint specular bone/tendon catchlight
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = Math.max(0.5, 0.55 * scale);
    ctx.beginPath();
    ctx.moveTo(Math.sin(angle) * 1.6 * scale, 1.7 * scale);
    ctx.lineTo(fx * 0.72, fy * 0.72);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBB55Entity(
  ctx: CanvasRenderingContext2D,
  ent: BB55Entity,
  bb55: BB55State,
  player: PlayerState,
  camera: CameraState,
  vw: number,
  vh: number
): void {
  const pos = worldToScreen(ent.x, ent.y, camera, vw, vh);
  const scale = (ent.radius * camera.pixelsPerMeter) / 28;
  const lookDirX = player.x >= ent.x ? 1 : -1;

  // Organic horizontal stretch during cloning sequence
  let stretchX = 1;
  let isStretchingOrigin = false;
  let stretchProgress = 0;
  if (bb55.cloningPhase === 'STRETCHING' && ent.slotIndex === 0) {
    isStretchingOrigin = true;
    stretchProgress = Math.min(1, bb55.cloningElapsed / GAME_CONFIG.BB55_STRETCH_DURATION_SEC);
    stretchX = 1 + Math.sin(stretchProgress * Math.PI * 0.5) * 0.58;
  } else if (ent.spawnMergeProgress < 1) {
    stretchX = 0.72 + ent.spawnMergeProgress * 0.28;
  }

  const alpha = ent.spawnMergeProgress < 1 ? 0.45 + ent.spawnMergeProgress * 0.55 : 1;
  const isRippled = ent.hitRippleTimer > 0;

  // Use the cropped BB-55 main, clone, and 4-frame moonwalk sprites when ready
  const sprites = getGameSprites();
  const walkReady = sprites.bb55WalkFrames.every(isSpriteReady);
  if (isSpriteReady(sprites.bb55Main) && walkReady) {
    const speedMag = Math.hypot(ent.vx, ent.vy);
    const isSplittingPose = isStretchingOrigin || ent.spawnMergeProgress < 0.88;

    let sprite: HTMLImageElement;
    // Moonwalk sprites face RIGHT (+1) while gliding LEFT (-vx), so flip to face OPPOSITE to travel
    let spriteFacingX = 1;
    let isMoonwalking = false;

    if (isSplittingPose || speedMag < 4) {
      if (ent.slotIndex === 0 || ent.isReal) {
        sprite = sprites.bb55Main;
      } else {
        const cloneImg = sprites.bb55Clones[(ent.slotIndex + 1) % sprites.bb55Clones.length];
        sprite = isSpriteReady(cloneImg) ? cloneImg : sprites.bb55Main;
      }
      spriteFacingX = lookDirX;
    } else {
      isMoonwalking = true;
      const cycle = ((ent.moonwalkPhase / (Math.PI * 2)) * 4 * 1.35) % 4;
      const frameIdx = ((Math.floor(cycle) % 4) + 4) % 4;
      sprite = sprites.bb55WalkFrames[frameIdx];
      // Face opposite horizontal velocity so BB-55 moonwalks backward across space
      if (Math.abs(ent.vx) > 2.5) {
        spriteFacingX = ent.vx < 0 ? 1 : -1;
      } else {
        spriteFacingX = lookDirX;
      }
    }

    const bobY = isMoonwalking ? Math.abs(Math.sin(ent.moonwalkPhase * 2)) * -1.4 * scale : 0;
    const drawH = (isMoonwalking ? 70 : 72) * scale;
    const drawW = drawH * (sprite.naturalWidth / sprite.naturalHeight);

    ctx.save();
    ctx.translate(pos.x, pos.y + bobY);
    ctx.globalAlpha = alpha;

    // Subtle cosmic violet aura during cloning stretch/emergence or real-target hit
    if (isStretchingOrigin || ent.spawnMergeProgress < 0.96 || isRippled) {
      const auraR = 34 * scale;
      const wispGrad = ctx.createRadialGradient(0, -2 * scale, 2 * scale, 0, -2 * scale, auraR);
      wispGrad.addColorStop(
        0,
        isRippled ? 'rgba(216, 180, 254, 0.55)' : 'rgba(139, 92, 246, 0.30)'
      );
      wispGrad.addColorStop(0.55, 'rgba(109, 40, 217, 0.16)');
      wispGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = wispGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, auraR * 0.85, auraR * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle ground shadow beneath moonwalking boots
    ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, drawH * 0.47, 13 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle translucent moonwalk trail echo behind the figure when gliding fast
    if (isMoonwalking && speedMag > 12) {
      const prevIdx = (sprites.bb55WalkFrames.indexOf(sprite) + 3) % 4;
      const ghost = sprites.bb55WalkFrames[prevIdx];
      ctx.save();
      const trailOffsetX = (-ent.vx / speedMag) * 7.5 * scale;
      const trailOffsetY = (-ent.vy / speedMag) * 4.5 * scale;
      ctx.translate(trailOffsetX, trailOffsetY);
      ctx.scale(spriteFacingX * stretchX, 1);
      ctx.globalAlpha = alpha * 0.24;
      ctx.drawImage(ghost, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    }

    // Main BB-55 figure (stretched horizontally during clone split)
    ctx.save();
    ctx.scale(spriteFacingX * stretchX, 1);
    ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

    // Subtle asymmetric violet collarbone ridge on the REAL BB-55 so attentive players can spot it
    if (ent.hasAsymmetricRidge) {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.62)';
      ctx.lineWidth = Math.max(1.2, 1.35 * scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.5 * scale, -drawH * 0.28);
      ctx.quadraticCurveTo(-2.5 * scale, -drawH * 0.25, 1.5 * scale, -drawH * 0.27);
      ctx.stroke();
    }

    // Hit flash highlight on bullet impact
    if (isRippled) {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = alpha * 0.65;
      ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    }
    ctx.restore();

    ctx.restore();
    return;
  }

  // Fallback procedural charcoal-graphite palette if sprites are still loading
  const skinMid = isRippled ? '#4B525E' : '#313640';
  const skinDark = isRippled ? '#2E3440' : '#181B22';
  const skinHighlight = isRippled ? '#7C8594' : '#535A67';
  const rim = '#687182';

  // Moonwalk stride calculations: smooth backward foot slide while upper body stays unusually still
  const strideA = Math.sin(ent.moonwalkPhase);
  const strideB = Math.sin(ent.moonwalkPhase + Math.PI);
  const liftA = Math.max(0, Math.cos(ent.moonwalkPhase)) * 4.0 * scale;
  const liftB = Math.max(0, Math.cos(ent.moonwalkPhase + Math.PI)) * 4.0 * scale;

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(stretchX, 1);
  ctx.globalAlpha = alpha;

  // Subtle smoky ash-violet cellular aura during cloning stretch/emergence
  if (isStretchingOrigin || ent.spawnMergeProgress < 0.96) {
    const wispGrad = ctx.createRadialGradient(0, -2 * scale, 2 * scale, 0, -2 * scale, 26 * scale);
    wispGrad.addColorStop(0, 'rgba(139, 92, 246, 0.24)');
    wispGrad.addColorStop(0.6, 'rgba(100, 116, 139, 0.14)');
    wispGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = wispGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24 * scale, 30 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle ambient grounding shadow under moonwalking feet
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 29 * scale, 13 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- LEGS & OVERSIZED FLAT FEET (Lean muscular contour) ---
  const drawLeg = (hipX: number, stride: number, lift: number) => {
    const kneeX = hipX + stride * 2.6 * scale;
    const kneeY = 15.2 * scale - lift * 0.35;
    const footX = hipX * 1.12 + stride * 6.8 * scale;
    const footY = 26.6 * scale - lift;

    // Outer dark muscular leg silhouette
    ctx.strokeStyle = skinDark;
    ctx.lineWidth = Math.max(3.2, 4.4 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, 4.2 * scale);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Inner midtone leg musculature
    ctx.strokeStyle = skinMid;
    ctx.lineWidth = Math.max(2.2, 3.0 * scale);
    ctx.beginPath();
    ctx.moveTo(hipX, 4.2 * scale);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Specular shin/quad muscle highlight
    ctx.strokeStyle = skinHighlight;
    ctx.lineWidth = Math.max(0.8, 1.0 * scale);
    ctx.beginPath();
    ctx.moveTo(hipX - 0.6 * scale, 6 * scale);
    ctx.lineTo(kneeX - 0.5 * scale, kneeY - 1 * scale);
    ctx.stroke();

    return { footX, footY };
  };

  const leftFoot = drawLeg(-4.2 * scale, strideA, liftA);
  const rightFoot = drawLeg(4.2 * scale, strideB, liftB);

  // Slightly oversized flat feet
  const drawFoot = (fx: number, fy: number, lift: number) => {
    ctx.save();
    ctx.translate(fx + lookDirX * 1.9 * scale, fy + 1.5 * scale);
    ctx.rotate((lift > 0.5 ? -0.18 : 0.04) * lookDirX);
    ctx.fillStyle = skinMid;
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(0.8, 0.9 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5 * scale, 2.35 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawFoot(leftFoot.footX, leftFoot.footY, liftA);
  drawFoot(rightFoot.footX, rightFoot.footY, liftB);

  // --- MUSCULAR CHARCOAL TORSO (Broad shoulders, tapered waist, zero clothing) ---
  const torsoGrad = ctx.createLinearGradient(-14 * scale, -16 * scale, 14 * scale, 6 * scale);
  torsoGrad.addColorStop(0, skinHighlight);
  torsoGrad.addColorStop(0.35, skinMid);
  torsoGrad.addColorStop(1, skinDark);

  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1.0, 1.15 * scale);
  ctx.beginPath();
  ctx.moveTo(-14.6 * scale, -16.2 * scale); // broad left shoulder (slightly higher)
  ctx.lineTo(14.6 * scale, -14.8 * scale); // broad right shoulder
  ctx.quadraticCurveTo(12.2 * scale, -4 * scale, 7.2 * scale, 5.8 * scale);
  ctx.lineTo(-7.2 * scale, 5.8 * scale);
  ctx.quadraticCurveTo(-12.2 * scale, -4 * scale, -14.6 * scale, -16.2 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pectoral & abdominal anatomical muscle striations (matching reference sheet)
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = Math.max(0.85, 1.0 * scale);
  ctx.beginPath();
  // Pectoral lower crease
  ctx.moveTo(-10.5 * scale, -10.5 * scale);
  ctx.quadraticCurveTo(-5 * scale, -8.5 * scale, 0, -10.2 * scale);
  ctx.quadraticCurveTo(5 * scale, -8.5 * scale, 10.5 * scale, -10.2 * scale);
  // Linea alba + ribcage/abs
  ctx.moveTo(0, -10.2 * scale);
  ctx.lineTo(0, 4.2 * scale);
  ctx.moveTo(-4.2 * scale, -5.2 * scale);
  ctx.lineTo(4.2 * scale, -5.2 * scale);
  ctx.moveTo(-3.6 * scale, -1.6 * scale);
  ctx.lineTo(3.6 * scale, -1.6 * scale);
  ctx.stroke();

  // Specular collarbone & pectoral top highlights
  ctx.strokeStyle = skinHighlight;
  ctx.lineWidth = Math.max(0.75, 0.9 * scale);
  ctx.beginPath();
  ctx.moveTo(-8.5 * scale, -13.6 * scale);
  ctx.lineTo(-1.8 * scale, -13.1 * scale);
  ctx.moveTo(2.0 * scale, -13.0 * scale);
  ctx.lineTo(8.5 * scale, -13.3 * scale);
  ctx.stroke();

  // Subtle anatomical clue on the REAL BB-55 only:
  // Faint asymmetric pale-charcoal dermal ridge across the left collarbone/shoulder
  if (ent.hasAsymmetricRidge) {
    ctx.strokeStyle = '#7C8596';
    ctx.lineWidth = Math.max(1.2, 1.45 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12.4 * scale, -14.3 * scale);
    ctx.quadraticCurveTo(-8.2 * scale, -11.3 * scale, -4.4 * scale, -12.7 * scale);
    ctx.stroke();
  }

  // --- OVERLONG MUSCULAR ARMS (Reaching near knee height, unusually still) ---
  const microSway = Math.sin(ent.moonwalkPhase * 0.5) * 0.55 * scale;

  const drawArm = (
    shoulderX: number,
    shoulderY: number,
    elbowX: number,
    elbowY: number,
    wristX: number,
    wristY: number
  ) => {
    // Dark outline musculature
    ctx.strokeStyle = skinDark;
    ctx.lineWidth = Math.max(2.8, 3.8 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(wristX, wristY);
    ctx.stroke();

    // Midtone arm flesh
    ctx.strokeStyle = skinMid;
    ctx.lineWidth = Math.max(1.9, 2.7 * scale);
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(wristX, wristY);
    ctx.stroke();

    // Deltoid / forearm specular highlight
    ctx.strokeStyle = skinHighlight;
    ctx.lineWidth = Math.max(0.75, 0.95 * scale);
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(elbowX * 0.96, elbowY);
    ctx.stroke();
  };

  drawArm(
    -13.9 * scale,
    -15.4 * scale,
    -16.4 * scale,
    -1.2 * scale,
    -15.6 * scale + microSway,
    14.2 * scale
  );
  drawArm(
    13.9 * scale,
    -14.2 * scale,
    16.4 * scale,
    -0.4 * scale,
    15.6 * scale - microSway,
    14.8 * scale
  );

  // Hands with 4 long splayed fingers each
  drawFourFingerHand(
    ctx,
    -15.6 * scale + microSway,
    15.6 * scale,
    scale,
    -1,
    skinMid,
    skinHighlight,
    rim
  );
  drawFourFingerHand(
    ctx,
    15.6 * scale - microSway,
    16.2 * scale,
    scale,
    1,
    skinMid,
    skinHighlight,
    rim
  );

  // --- NECK & SLIGHTLY UNDERSIZED CRANIUM ---
  ctx.fillStyle = skinMid;
  ctx.fillRect(-2.4 * scale, -21.6 * scale, 4.8 * scale, 6.2 * scale);

  const headShiftX = lookDirX * 0.8 * scale;
  const headGrad = ctx.createRadialGradient(
    headShiftX - 1.5 * scale,
    -26.8 * scale,
    1 * scale,
    headShiftX,
    -25.2 * scale,
    6.8 * scale
  );
  headGrad.addColorStop(0, skinHighlight);
  headGrad.addColorStop(0.55, skinMid);
  headGrad.addColorStop(1, skinDark);

  ctx.fillStyle = headGrad;
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1.0, 1.1 * scale);
  ctx.beginPath();
  ctx.ellipse(headShiftX, -25.2 * scale, 5.1 * scale, 6.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // --- EERIE NEUTRAL FACE ---
  // Tiny dark non-glowing eyes
  ctx.fillStyle = '#090B10';
  ctx.beginPath();
  ctx.arc(headShiftX - 1.9 * scale, -25.8 * scale, Math.max(0.95, 1.08 * scale), 0, Math.PI * 2);
  ctx.arc(headShiftX + 2.1 * scale, -25.7 * scale, Math.max(0.95, 1.08 * scale), 0, Math.PI * 2);
  ctx.fill();

  // Faint vertical nose trace
  ctx.strokeStyle = '#242932';
  ctx.lineWidth = Math.max(0.6, 0.75 * scale);
  ctx.beginPath();
  ctx.moveTo(headShiftX + 0.1 * scale, -24.8 * scale);
  ctx.lineTo(headShiftX + 0.1 * scale, -23.1 * scale);
  ctx.stroke();

  // Unchanging neutral flat mouth
  ctx.strokeStyle = '#14171E';
  ctx.lineWidth = Math.max(0.85, 0.95 * scale);
  ctx.beginPath();
  ctx.moveTo(headShiftX - 1.7 * scale, -21.5 * scale);
  ctx.lineTo(headShiftX + 1.7 * scale, -21.5 * scale);
  ctx.stroke();

  ctx.restore();
}

export function drawBB55Encounter(
  ctx: CanvasRenderingContext2D,
  bb55: BB55State,
  player: PlayerState,
  camera: CameraState,
  vw: number,
  vh: number
): void {
  if (!bb55.active) return;

  // Draw smoky ash-violet cellular separation strands while splitting
  if (
    (bb55.cloningPhase === 'SPLIT_FIRST' || bb55.cloningPhase === 'SPLIT_SECOND') &&
    bb55.entities.length > 1
  ) {
    const origin = bb55.entities[0];
    const emerging = bb55.entities[bb55.entities.length - 1];
    if (origin && emerging && emerging.spawnMergeProgress < 0.96) {
      const p1 = worldToScreen(origin.x, origin.y, camera, vw, vh);
      const p2 = worldToScreen(emerging.x, emerging.y, camera, vw, vh);
      const remain = 1 - emerging.spawnMergeProgress;

      ctx.save();
      ctx.lineCap = 'round';
      for (const offset of [-10, 0, 10]) {
        ctx.strokeStyle =
          offset === 0
            ? `rgba(139, 92, 246, ${0.42 * remain})`
            : `rgba(100, 116, 139, ${0.55 * remain})`;
        ctx.lineWidth = Math.max(1.5, remain * (offset === 0 ? 11 : 5));
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y + offset - 6);
        ctx.quadraticCurveTo(
          (p1.x + p2.x) * 0.5,
          (p1.y + p2.y) * 0.5 - offset * 0.8,
          p2.x,
          p2.y + offset - 6
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Sort by Y so entities further down naturally overlap cleanly
  const sorted = [...bb55.entities].sort((a, b) => a.y - b.y);
  for (const ent of sorted) {
    drawBB55Entity(ctx, ent, bb55, player, camera, vw, vh);
  }
}
