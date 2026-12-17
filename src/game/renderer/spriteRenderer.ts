import {
  GAME_CONFIG,
  HAIR_COLOR_PALETTE,
  SKIN_TONE_PALETTE,
  SUIT_TRIM_PALETTE,
} from '../../config/gameConfig';
import {
  ArenaBounds,
  Asteroid,
  BossState,
  Bullet,
  CameraState,
  Enemy,
  EnergyStrike,
  FloatingNotice,
  GameSettings,
  GameWorldState,
  LootItem,
  Particle,
  PlayerIdentity,
  PlayerState,
  SpacecraftObstacle,
} from '../../types/game';
import { drawBB55Encounter } from './bb55Renderer';
import { drawFinalBossEncounter } from './finalBossRenderer';
import { getGameSprites, isSpriteReady } from './gameSprites';

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
  color: string;
}

const STAR_LAYERS: { parallax: number; stars: Star[] }[] = [0.12, 0.3, 0.6].map(
  (parallax, layerIdx) => {
    const stars: Star[] = [];
    const count = layerIdx === 0 ? 150 : layerIdx === 1 ? 105 : 70;
    const palette = ['#F8FAFC', '#7DD3FC', '#E9D5FF', '#FDE68A', '#CBD5E1'];
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * (layerIdx + 3) * 9301 + 49297;
      const rx = ((Math.sin(seed * 1.13) + 1) * 0.5) * 2000;
      const ry = ((Math.cos(seed * 2.37) + 1) * 0.5) * 2000;
      stars.push({
        x: rx,
        y: ry,
        size: layerIdx === 0 ? 1.1 : layerIdx === 1 ? 1.6 : 2.2,
        alpha: 0.35 + ((i * 17) % 65) / 100,
        color: palette[i % palette.length],
      });
    }
    return { parallax, stars };
  }
);

export function worldToScreen(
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

function drawExplorationBackground(
  ctx: CanvasRenderingContext2D,
  camera: CameraState,
  vw: number,
  vh: number,
  settings: GameSettings,
  octaDefeated: boolean,
  bb55Defeated: boolean,
  hardwareTier: 'low' | 'medium' | 'high' = 'high',
  spaceBgImage: HTMLImageElement | null = null
): void {
  if (spaceBgImage && spaceBgImage.complete && spaceBgImage.naturalWidth > 0) {
    ctx.fillStyle = '#02050d';
    ctx.fillRect(0, 0, vw, vh);

    // Seamless mirrored parallax tiling using the user's deep-space backdrop
    const imgW = spaceBgImage.naturalWidth;
    const imgH = spaceBgImage.naturalHeight;
    const scale = Math.max(vw / imgW, vh / imgH) * 1.12;
    const tileW = imgW * scale;
    const tileH = imgH * scale;

    const parallaxX = camera.x * camera.pixelsPerMeter * 0.14;
    const parallaxY = camera.y * camera.pixelsPerMeter * 0.14;

    const colStart = Math.floor(parallaxX / tileW);
    const colEnd = Math.floor((parallaxX + vw) / tileW);
    const rowStart = Math.floor(parallaxY / tileH);
    const rowEnd = Math.floor((parallaxY + vh) / tileH);

    for (let row = rowStart; row <= rowEnd; row++) {
      for (let col = colStart; col <= colEnd; col++) {
        const dx = col * tileW - parallaxX;
        const dy = row * tileH - parallaxY;
        const flipX = ((col % 2) + 2) % 2 === 1;
        const flipY = ((row % 2) + 2) % 2 === 1;

        ctx.save();
        ctx.translate(dx + (flipX ? tileW : 0), dy + (flipY ? tileH : 0));
        ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        ctx.drawImage(spaceBgImage, 0, 0, tileW + 1, tileH + 1);
        ctx.restore();
      }
    }
  } else {
    // Fallback gradient while image loads
    const grad = ctx.createRadialGradient(vw * 0.5, vh * 0.42, 40, vw * 0.5, vh * 0.5, Math.max(vw, vh));
    grad.addColorStop(0, '#0C1631');
    grad.addColorStop(0.55, '#070C1D');
    grad.addColorStop(1, '#03050C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);
  }

  // Subtle parallax foreground stars (scaled by graphicsQuality)
  const tile = 2000;
  const maxLayers =
    settings.graphicsQuality === 'low' ? 1 : settings.graphicsQuality === 'medium' ? 2 : 3;
  for (let lIdx = 0; lIdx < maxLayers; lIdx++) {
    const layer = STAR_LAYERS[lIdx];
    const offsetX = camera.x * camera.pixelsPerMeter * layer.parallax;
    const offsetY = camera.y * camera.pixelsPerMeter * layer.parallax;
    const starStep = settings.graphicsQuality === 'low' ? 2 : 1;
    for (let sIdx = 0; sIdx < layer.stars.length; sIdx += starStep) {
      const star = layer.stars[sIdx];
      let sx = (((star.x - offsetX) % tile) + tile) % tile;
      let sy = (((star.y - offsetY) % tile) + tile) % tile;
      if (sx > vw) sx -= tile;
      if (sy > vh) sy -= tile;
      if (sx >= -4 && sx <= vw + 4 && sy >= -4 && sy <= vh + 4) {
        ctx.globalAlpha = spaceBgImage && spaceBgImage.complete ? star.alpha * 0.55 : star.alpha;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Radial sector rings & world navigation scale up to 8,000 m
  if (settings.showSpaceGrid) {
    const origin = worldToScreen(0, 0, camera, vw, vh);
    const ringStep = 500;
    for (let r = ringStep; r <= GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS; r += ringStep) {
      const rPx = r * camera.pixelsPerMeter;
      const isOctaBoundary = r === GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS;
      const isBB55Boundary = r === GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS;
      const isFinalBoundary = r === GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS;
      ctx.save();
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, rPx, 0, Math.PI * 2);
      ctx.strokeStyle = isOctaBoundary
        ? octaDefeated
          ? 'rgba(168, 85, 247, 0.22)'
          : 'rgba(192, 132, 252, 0.42)'
        : isBB55Boundary
          ? bb55Defeated
            ? 'rgba(148, 163, 184, 0.2)'
            : 'rgba(148, 163, 184, 0.45)'
          : isFinalBoundary
            ? 'rgba(74, 222, 128, 0.36)'
            : 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = isOctaBoundary || isBB55Boundary || isFinalBoundary ? 2 : 1;
      if (isOctaBoundary || isBB55Boundary || isFinalBoundary) {
        ctx.setLineDash([10, 8]);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawBossArenaBackground(
  ctx: CanvasRenderingContext2D,
  arena: ArenaBounds,
  camera: CameraState,
  vw: number,
  vh: number,
  arenaImage: HTMLImageElement | null,
  activeBossType: GameWorldState['activeBossType']
): void {
  ctx.fillStyle = '#02050d';
  ctx.fillRect(0, 0, vw, vh);

  if (arenaImage && arenaImage.complete && arenaImage.naturalWidth > 0) {
    const outerScale = Math.max(vw / arenaImage.naturalWidth, vh / arenaImage.naturalHeight);
    const ow = arenaImage.naturalWidth * outerScale;
    const oh = arenaImage.naturalHeight * outerScale;
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.drawImage(arenaImage, (vw - ow) * 0.5, (vh - oh) * 0.5, ow, oh);
    ctx.restore();
  }

  const topLeft = worldToScreen(arena.left, arena.top, camera, vw, vh);
  const bottomRight = worldToScreen(arena.right, arena.bottom, camera, vw, vh);
  const wPx = bottomRight.x - topLeft.x;
  const hPx = bottomRight.y - topLeft.y;

  ctx.save();
  ctx.beginPath();
  ctx.rect(topLeft.x, topLeft.y, wPx, hPx);
  ctx.clip();

  if (arenaImage && arenaImage.complete && arenaImage.naturalWidth > 0) {
    const imgRatio = arenaImage.naturalWidth / arenaImage.naturalHeight;
    const boxRatio = wPx / Math.max(1, hPx);
    let drawW = wPx;
    let drawH = hPx;
    let drawX = topLeft.x;
    let drawY = topLeft.y;
    if (boxRatio > imgRatio) {
      drawW = wPx;
      drawH = wPx / imgRatio;
      drawY = topLeft.y + (hPx - drawH) * 0.5;
    } else {
      drawH = hPx;
      drawW = hPx * imgRatio;
      drawX = topLeft.x + (wPx - drawW) * 0.5;
    }
    ctx.globalAlpha = 0.95;
    ctx.drawImage(arenaImage, drawX, drawY, drawW, drawH);
    ctx.globalAlpha = 1;
  } else {
    const g = ctx.createRadialGradient(
      topLeft.x + wPx * 0.5,
      topLeft.y + hPx * 0.35,
      20,
      topLeft.x + wPx * 0.5,
      topLeft.y + hPx * 0.5,
      wPx * 0.7
    );
    g.addColorStop(0, '#0D1729');
    g.addColorStop(1, '#040711');
    ctx.fillStyle = g;
    ctx.fillRect(topLeft.x, topLeft.y, wPx, hPx);
  }

  // Subtle violet/cyan nebula tint inside OCTA-842 arena
  if (activeBossType === 'OCTA_842') {
    const bossTint = ctx.createRadialGradient(
      topLeft.x + wPx * 0.5,
      topLeft.y + hPx * 0.25,
      20,
      topLeft.x + wPx * 0.5,
      topLeft.y + hPx * 0.4,
      wPx * 0.65
    );
    bossTint.addColorStop(0, 'rgba(126, 34, 206, 0.22)');
    bossTint.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = bossTint;
    ctx.fillRect(topLeft.x, topLeft.y, wPx, hPx);
  } else if (activeBossType === 'FINAL_BOSS') {
    // Deep cosmic veil keeping background subtly dim so Vantablack coils & green eyes contrast cleanly
    ctx.fillStyle = 'rgba(2, 4, 10, 0.35)';
    ctx.fillRect(topLeft.x, topLeft.y, wPx, hPx);
  }

  // Subtle horizontal zone divider for tentacle zone (kept identical arena presentation)
  const tentacleZoneY = topLeft.y + hPx * 0.38;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(topLeft.x, tentacleZoneY);
  ctx.lineTo(bottomRight.x, tentacleZoneY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();

  // Glowing electric-cyan containment frame around arena walls
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(topLeft.x, topLeft.y, wPx, hPx);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.lineWidth = 8;
  ctx.strokeRect(topLeft.x, topLeft.y, wPx, hPx);
}

/**
 * Draws the Base Spacecraft upgraded to match the white/titanium swept-wing interceptor
 * with dual electric-cyan thruster plumes shown in the reference "Player & Assets" panel.
 */
function drawSpacecraft(
  ctx: CanvasRenderingContext2D,
  ship: SpacecraftObstacle,
  camera: CameraState,
  vw: number,
  vh: number
): void {
  const pos = worldToScreen(ship.x, ship.y, camera, vw, vh);
  const r = ship.radius * camera.pixelsPerMeter;
  const flicker = 0.88 + Math.sin(performance.now() * 0.015) * 0.12;
  const sprites = getGameSprites();

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(ship.rotation);

  // Subtle ion beacon aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.8);
  aura.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
  ctx.fill();

  if (isSpriteReady(sprites.ship)) {
    const drawW = r * 2.58;
    const drawH = drawW * (sprites.ship.naturalHeight / sprites.ship.naturalWidth);
    ctx.save();
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(sprites.ship, -drawW * 0.5, -drawH * 0.41, drawW, drawH);
    ctx.restore();

    ctx.rotate(-ship.rotation);
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(125, 211, 252, 0.88)';
    ctx.textAlign = 'center';
    ctx.fillText('ISRO BASE SHIP (0, 0)', 0, r * 1.44);
    ctx.restore();
    return;
  }

  // Dual electric-cyan ion thruster plumes behind ship
  for (const ty of [-r * 0.28, r * 0.28]) {
    const plumeLen = r * (0.78 + flicker * 0.34);
    const plumeGrad = ctx.createLinearGradient(-r * 0.72, ty, -r * 0.72 - plumeLen, ty);
    plumeGrad.addColorStop(0, '#E0F2FE');
    plumeGrad.addColorStop(0.35, '#38BDF8');
    plumeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = plumeGrad;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, ty - r * 0.14);
    ctx.lineTo(-r * 0.72 - plumeLen, ty);
    ctx.lineTo(-r * 0.72, ty + r * 0.14);
    ctx.closePath();
    ctx.fill();
  }

  // Swept-back titanium outer wings
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(r * 0.18, -r * 0.25);
  ctx.lineTo(-r * 0.35, -r * 1.15);
  ctx.lineTo(-r * 0.82, -r * 0.92);
  ctx.lineTo(-r * 0.58, -r * 0.36);
  ctx.lineTo(-r * 0.58, r * 0.36);
  ctx.lineTo(-r * 0.82, r * 0.92);
  ctx.lineTo(-r * 0.35, r * 1.15);
  ctx.lineTo(r * 0.18, r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Forward white/silver armored hull & canards
  const hullGrad = ctx.createLinearGradient(-r * 0.9, 0, r * 1.15, 0);
  hullGrad.addColorStop(0, '#94A3B8');
  hullGrad.addColorStop(0.45, '#E2E8F0');
  hullGrad.addColorStop(1, '#F8FAFC');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(r * 1.2, 0);
  ctx.lineTo(r * 0.45, -r * 0.38);
  ctx.lineTo(-r * 0.12, -r * 0.72);
  ctx.lineTo(-r * 0.72, -r * 0.56);
  ctx.lineTo(-r * 0.82, -r * 0.18);
  ctx.lineTo(-r * 0.7, 0);
  ctx.lineTo(-r * 0.82, r * 0.18);
  ctx.lineTo(-r * 0.72, r * 0.56);
  ctx.lineTo(-r * 0.12, r * 0.72);
  ctx.lineTo(r * 0.45, r * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wing accent stripes
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(r * 0.05, -r * 0.48);
  ctx.lineTo(-r * 0.48, -r * 0.85);
  ctx.moveTo(r * 0.05, r * 0.48);
  ctx.lineTo(-r * 0.48, r * 0.85);
  ctx.stroke();

  // Sleek dark-cobalt cockpit canopy with cyan glint
  const canopyGrad = ctx.createLinearGradient(r * 0.08, -r * 0.15, r * 0.65, r * 0.15);
  canopyGrad.addColorStop(0, '#0C4A6E');
  canopyGrad.addColorStop(0.5, '#0284C7');
  canopyGrad.addColorStop(1, '#082F49');
  ctx.fillStyle = canopyGrad;
  ctx.strokeStyle = '#7DD3FC';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(r * 0.32, 0, r * 0.34, r * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Engine thruster nozzles
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-r * 0.86, -r * 0.38, r * 0.18, r * 0.2);
  ctx.strokeRect(-r * 0.86, -r * 0.38, r * 0.18, r * 0.2);
  ctx.fillRect(-r * 0.86, r * 0.18, r * 0.18, r * 0.2);
  ctx.strokeRect(-r * 0.86, r * 0.18, r * 0.18, r * 0.2);

  // Indian Tricolour hull insignia on starboard wing
  const fx = -r * 0.34;
  const fy = r * 0.42;
  const fw = r * 0.24;
  const fh = r * 0.05;
  ctx.fillStyle = '#FF9933';
  ctx.fillRect(fx, fy - fh * 1.5, fw, fh);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(fx, fy - fh * 0.5, fw, fh);
  ctx.fillStyle = '#138808';
  ctx.fillRect(fx, fy + fh * 0.5, fw, fh);
  ctx.fillStyle = '#000080';
  ctx.beginPath();
  ctx.arc(fx + fw * 0.5, fy, fh * 0.38, 0, Math.PI * 2);
  ctx.fill();

  // Label
  ctx.rotate(-ship.rotation);
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(125, 211, 252, 0.88)';
  ctx.textAlign = 'center';
  ctx.fillText('ISRO BASE SHIP (0, 0)', 0, r * 1.44);

  ctx.restore();
}

/**
 * Draws Post-Boss-1 craggy shaded asteroids with crater detail and orbiting rock fragments,
 * matching the "Asteroids (Post Boss 1) - Main Hurdle towards BB-55" visual style.
 */
function drawAsteroids(
  ctx: CanvasRenderingContext2D,
  asteroids: Asteroid[],
  camera: CameraState,
  vw: number,
  vh: number
): void {
  if (asteroids.length === 0) return;

  const loadedAsteroidSprites = getGameSprites().asteroids.filter(isSpriteReady);

  for (const ast of asteroids) {
    const pos = worldToScreen(ast.x, ast.y, camera, vw, vh);
    const r = ast.radius * camera.pixelsPerMeter;
    if (pos.x < -r * 2 || pos.x > vw + r * 2 || pos.y < -r * 2 || pos.y > vh + r * 2) {
      continue;
    }

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(ast.rotation);

    if (loadedAsteroidSprites.length > 0) {
      const sprite = loadedAsteroidSprites[Math.abs(ast.id) % loadedAsteroidSprites.length];
      const maxDim = Math.max(sprite.naturalWidth, sprite.naturalHeight);
      const scale = (r * 2.25) / maxDim;
      const drawW = sprite.naturalWidth * scale;
      const drawH = sprite.naturalHeight * scale;
      ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

      if (ast.hitFlashTimer > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.04, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    // Small orbiting pebbles / fragments around the main asteroid
    for (const frag of ast.fragments) {
      const fx = frag.offsetX * camera.pixelsPerMeter;
      const fy = frag.offsetY * camera.pixelsPerMeter;
      const fr = frag.radius * camera.pixelsPerMeter;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(frag.angle);
      ctx.fillStyle = '#57534E';
      ctx.strokeStyle = '#A8A29E';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-fr, -fr * 0.4);
      ctx.lineTo(0, -fr * 0.95);
      ctx.lineTo(fr * 0.95, -fr * 0.2);
      ctx.lineTo(fr * 0.6, fr * 0.85);
      ctx.lineTo(-fr * 0.7, fr * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Craggy boulder silhouette
    const buildRockPath = () => {
      ctx.beginPath();
      const count = ast.shapePoints.length;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const rad = r * ast.shapePoints[i];
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    buildRockPath();
    if (ast.hitFlashTimer > 0) {
      ctx.fillStyle = '#78716C';
      ctx.strokeStyle = '#38BDF8';
    } else {
      const rockGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.12, 0, 0, r * 1.15);
      rockGrad.addColorStop(0, '#78716C');
      rockGrad.addColorStop(0.5, '#44403C');
      rockGrad.addColorStop(1, '#1C1917');
      ctx.fillStyle = rockGrad;
      ctx.strokeStyle = '#A8A29E';
    }
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();

    // Inner ridge facet highlight for 3D rocky depth
    ctx.strokeStyle = 'rgba(214, 211, 209, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.2);
    ctx.lineTo(r * 0.08, -r * 0.42);
    ctx.lineTo(r * 0.42, r * 0.12);
    ctx.stroke();

    // Impact craters
    for (const crater of ast.craters) {
      const cx = crater.x * camera.pixelsPerMeter;
      const cy = crater.y * camera.pixelsPerMeter;
      const cr = crater.r * camera.pixelsPerMeter;
      ctx.fillStyle = '#292524';
      ctx.strokeStyle = 'rgba(168, 162, 158, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawLootItems(
  ctx: CanvasRenderingContext2D,
  loot: LootItem[],
  camera: CameraState,
  vw: number,
  vh: number
): void {
  const sprites = getGameSprites();

  for (const item of loot) {
    const pos = worldToScreen(item.x, item.y, camera, vw, vh);
    if (pos.x < -50 || pos.x > vw + 50 || pos.y < -50 || pos.y > vh + 50) continue;

    const r = item.radius * camera.pixelsPerMeter;
    const pulse = 1 + Math.sin(item.pulsePhase) * 0.1;

    const palette =
      item.type === 'AMMO'
        ? {
            main: '#38BDF8',
            glow: 'rgba(56, 189, 248, 0.38)',
            text: 'AMMO',
            img: sprites.lootAmmo,
          }
        : item.type === 'HEALTH'
          ? {
              main: '#EF4444',
              glow: 'rgba(239, 68, 68, 0.38)',
              text: '+HP',
              img: sprites.lootHealth,
            }
          : {
              main: '#22C55E',
              glow: 'rgba(34, 197, 94, 0.38)',
              text: 'O₂',
              img: sprites.lootOxygen,
            };

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Outer visibility aura against deep space
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.75 * pulse);
    aura.addColorStop(0, palette.glow);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.75 * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (isSpriteReady(palette.img)) {
      const size = r * 2.45 * pulse;
      ctx.drawImage(palette.img, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
      continue;
    }

    // Organic floating blob body
    ctx.fillStyle = '#090E1C';
    ctx.strokeStyle = palette.main;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const lobes = 10;
    for (let i = 0; i <= lobes; i++) {
      const angle = (i / lobes) * Math.PI * 2;
      const wobble = 1 + Math.sin(angle * 3 + item.pulsePhase) * 0.08;
      const px = Math.cos(angle) * r * wobble;
      const py = Math.sin(angle) * r * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright core
    ctx.fillStyle = palette.main;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Crisp icon/symbol
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 ${Math.max(9, Math.round(r * 0.55))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(palette.text, 0, 0.5);

    ctx.restore();
  }
}

/**
 * Draws Small Octopuses (Exploration & OCTA-842 Minions) using the extracted
 * mechanical small octopus sprites (with crimson optic glow & smooth sway),
 * falling back to procedural rendering if not yet loaded.
 */
function drawSmallOctopuses(
  ctx: CanvasRenderingContext2D,
  enemies: Enemy[],
  camera: CameraState,
  vw: number,
  vh: number
): void {
  const readyOctos = getGameSprites().smallOctopuses.filter(isSpriteReady);

  for (const enemy of enemies) {
    const pos = worldToScreen(enemy.x, enemy.y, camera, vw, vh);
    if (pos.x < -75 || pos.x > vw + 75 || pos.y < -75 || pos.y > vh + 75) continue;

    const r = enemy.radius * camera.pixelsPerMeter;
    const isMinion = enemy.kind === 'BOSS_MINION';
    const isHit = enemy.hitFlashTimer > 0;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Subtle bioluminescent crimson/violet aura
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.65);
    aura.addColorStop(0, isMinion ? 'rgba(244, 63, 94, 0.3)' : 'rgba(168, 85, 247, 0.26)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
    ctx.fill();

    if (readyOctos.length > 0) {
      const sprite = readyOctos[Math.abs(enemy.id) % readyOctos.length];
      const wobbleAngle = Math.sin(enemy.tentaclePhase) * 0.12;
      const pulseScale = 1 + Math.sin(enemy.tentaclePhase * 1.4) * 0.04;
      const drawW = r * 2.55 * pulseScale;
      const drawH = drawW * (sprite.naturalHeight / sprite.naturalWidth);

      ctx.save();
      ctx.rotate(wobbleAngle);
      ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.48, drawW, drawH);
      ctx.restore();

      if (isMinion) {
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (isHit) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.strokeStyle = '#FDA4AF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
      continue;
    }

    // Fallback procedural rendering
    for (let t = 0; t < 8; t++) {
      const baseAngle = (Math.PI * 2 * t) / 8 + Math.sin(enemy.tentaclePhase + t * 0.7) * 0.16;
      const curl = Math.sin(enemy.tentaclePhase * 1.2 + t * 1.4) * 0.34;
      const midX = Math.cos(baseAngle - curl * 0.45) * r * 0.98;
      const midY = Math.sin(baseAngle - curl * 0.45) * r * 0.98;
      const tipX = Math.cos(baseAngle + curl) * r * 1.54;
      const tipY = Math.sin(baseAngle + curl) * r * 1.54;

      ctx.strokeStyle = isHit ? '#F5D0FE' : isMinion ? '#6B21A8' : '#4C1D95';
      ctx.lineWidth = Math.max(2.6, r * 0.24);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(baseAngle) * r * 0.3, Math.sin(baseAngle) * r * 0.3);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      ctx.fillStyle = isMinion ? '#F472B6' : '#E879F9';
      ctx.beginPath();
      ctx.arc(midX, midY, Math.max(1.2, r * 0.08), 0, Math.PI * 2);
      ctx.arc((midX + tipX) * 0.5, (midY + tipY) * 0.5, Math.max(1, r * 0.065), 0, Math.PI * 2);
      ctx.fill();
    }

    const headGrad = ctx.createRadialGradient(-r * 0.18, -r * 0.22, r * 0.1, 0, 0, r * 0.85);
    if (isHit) {
      headGrad.addColorStop(0, '#FFFFFF');
      headGrad.addColorStop(1, '#F0ABFC');
    } else {
      headGrad.addColorStop(0, isMinion ? '#E879F9' : '#C084FC');
      headGrad.addColorStop(0.55, '#7E22CE');
      headGrad.addColorStop(1, '#3B0764');
    }

    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const lookAngle =
      Math.hypot(enemy.vx, enemy.vy) > 1 ? Math.atan2(enemy.vy, enemy.vx) : Math.PI * 0.5;
    const eyeDist = r * 0.36;
    for (const side of [-0.45, 0.45]) {
      const ex = Math.cos(lookAngle + side) * eyeDist;
      const ey = Math.sin(lookAngle + side) * eyeDist;
      const er = Math.max(2.2, r * 0.17);
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(ex, ey, er * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

/**
 * Draws OCTA-842 using the extracted mechanical armored octopus sprite with
 * rotating purple cosmic vortex aura, articulated orange-lit steel 5s tentacle strikes,
 * and purple plasma bubble volleys (10s attack).
 */
function drawBossAndAttacks(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  camera: CameraState,
  vw: number,
  vh: number
): void {
  if (!boss.active) return;
  const pos = worldToScreen(boss.x, boss.y, camera, vw, vh);
  const r = boss.radius * camera.pixelsPerMeter;
  const sprites = getGameSprites();

  // 1. Draw extending mechanical S-curved Tentacle Attacks beneath boss (every 5s)
  for (const tentacle of boss.tentacles) {
    const startX = boss.x + Math.cos(tentacle.baseAngle) * (boss.radius * 0.7);
    const startY = boss.y + Math.sin(tentacle.baseAngle) * (boss.radius * 0.7);
    const sPos = worldToScreen(startX, startY, camera, vw, vh);

    if (tentacle.elapsed < tentacle.telegraphDuration) {
      // Crisp glowing amber-violet telegraph warning line so player can recoil-dodge
      const maxEnd = worldToScreen(
        startX + Math.cos(tentacle.targetAngle) * tentacle.maxReach,
        startY + Math.sin(tentacle.targetAngle) * tentacle.maxReach,
        camera,
        vw,
        vh
      );
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.58)';
      ctx.lineWidth = tentacle.width * camera.pixelsPerMeter * 0.42;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(sPos.x, sPos.y);
      ctx.lineTo(maxEnd.x, maxEnd.y);
      ctx.stroke();
      ctx.restore();
    } else {
      const endX = startX + Math.cos(tentacle.targetAngle) * tentacle.length;
      const endY = startY + Math.sin(tentacle.targetAngle) * tentacle.length;
      const ePos = worldToScreen(endX, endY, camera, vw, vh);

      const dx = ePos.x - sPos.x;
      const dy = ePos.y - sPos.y;
      const segLen = Math.hypot(dx, dy);
      const perpX = segLen > 0.01 ? -dy / segLen : 0;
      const perpY = segLen > 0.01 ? dx / segLen : 0;
      const sway = Math.sin(boss.swayPhase * 4 + tentacle.id) * 18;

      const cp1x = sPos.x + dx * 0.35 + perpX * (22 + sway);
      const cp1y = sPos.y + dy * 0.35 + perpY * (22 + sway);
      const cp2x = sPos.x + dx * 0.72 - perpX * (24 - sway);
      const cp2y = sPos.y + dy * 0.72 - perpY * (24 - sway);
      const baseWidth = tentacle.width * camera.pixelsPerMeter;

      ctx.save();
      ctx.lineCap = 'round';

      // Dark violet-gunmetal armored outer casing
      ctx.strokeStyle = '#241836';
      ctx.lineWidth = baseWidth * 1.04;
      ctx.beginPath();
      ctx.moveTo(sPos.x, sPos.y);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ePos.x, ePos.y);
      ctx.stroke();

      // Brushed titanium-indigo armor dorsal plates
      ctx.strokeStyle = '#6D598A';
      ctx.lineWidth = baseWidth * 0.56;
      ctx.beginPath();
      ctx.moveTo(sPos.x, sPos.y);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ePos.x, ePos.y);
      ctx.stroke();

      // Metallic rim highlight
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.38)';
      ctx.lineWidth = baseWidth * 0.16;
      ctx.beginPath();
      ctx.moveTo(sPos.x, sPos.y);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ePos.x, ePos.y);
      ctx.stroke();

      // Glowing orange-amber suction rings matching octa_boss & octa_tentacle sprites
      for (let s = 0.14; s <= 0.9; s += 0.14) {
        const inv = 1 - s;
        const px =
          inv * inv * inv * sPos.x +
          3 * inv * inv * s * cp1x +
          3 * inv * s * s * cp2x +
          s * s * s * ePos.x;
        const py =
          inv * inv * inv * sPos.y +
          3 * inv * inv * s * cp1y +
          3 * inv * s * s * cp2y +
          s * s * s * ePos.y;
        const cupR = Math.max(2.4, baseWidth * 0.24 * (1 - s * 0.32));
        const ox = px + perpX * (baseWidth * 0.14);
        const oy = py + perpY * (baseWidth * 0.14);

        ctx.fillStyle = '#EA580C';
        ctx.beginPath();
        ctx.arc(ox, oy, cupR * 1.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(ox, oy, cupR * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }

      // Armored spear-blade tip with glowing orange core
      if (segLen > 12) {
        const tipAngle = Math.atan2(ePos.y - cp2y, ePos.x - cp2x);
        const tipSize = Math.max(8, baseWidth * 0.72);
        ctx.save();
        ctx.translate(ePos.x, ePos.y);
        ctx.rotate(tipAngle);
        ctx.fillStyle = '#3B2B54';
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tipSize * 0.95, 0);
        ctx.lineTo(-tipSize * 0.35, -tipSize * 0.44);
        ctx.lineTo(-tipSize * 0.15, 0);
        ctx.lineTo(-tipSize * 0.35, tipSize * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.ellipse(tipSize * 0.25, 0, tipSize * 0.28, tipSize * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // 2. Draw OCTA-842 armored mechanical octopus sprite + cosmic vortex aura
  ctx.save();
  ctx.translate(pos.x, pos.y);

  // Outer cosmic violet/amber aura
  const bossAura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.25);
  bossAura.addColorStop(0, 'rgba(168, 85, 247, 0.32)');
  bossAura.addColorStop(0.55, 'rgba(249, 115, 22, 0.14)');
  bossAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bossAura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.25, 0, Math.PI * 2);
  ctx.fill();

  // Gently spinning purple cosmic vortex behind OCTA-842
  if (isSpriteReady(sprites.octaVortex)) {
    const vortexSize = r * 3.1;
    ctx.save();
    ctx.rotate(boss.swayPhase * 0.85);
    ctx.globalAlpha = 0.32 + Math.sin(boss.swayPhase * 2.1) * 0.07;
    ctx.drawImage(sprites.octaVortex, -vortexSize * 0.5, -vortexSize * 0.5, vortexSize, vortexSize);
    ctx.restore();
  }

  if (isSpriteReady(sprites.octaBoss)) {
    const breathe = 1 + Math.sin(boss.swayPhase * 2.0) * 0.025;
    const tilt = Math.sin(boss.swayPhase * 1.1) * 0.035;
    const drawW = r * 4.55 * breathe;
    const drawH = drawW * (sprites.octaBoss.naturalHeight / sprites.octaBoss.naturalWidth);

    ctx.save();
    ctx.rotate(tilt);
    // Align armored central core over (0, 0) hitbox while letting curling arms flare outward
    ctx.drawImage(sprites.octaBoss, -drawW * 0.5, -drawH * 0.31, drawW, drawH);
    ctx.restore();

    if (boss.hitFlashTimer > 0) {
      const p = 1 - boss.hitFlashTimer / 0.1;
      const hitFlash = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
      hitFlash.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      hitFlash.addColorStop(0.5, 'rgba(249, 115, 22, 0.4)');
      hitFlash.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = hitFlash;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(251, 146, 60, ${0.9 - p * 0.6})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.1 + p * 0.55), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Fallback procedural OCTA-842
    const bodyGrad = ctx.createRadialGradient(-r * 0.16, -r * 0.28, r * 0.12, 0, 0, r * 1.05);
    bodyGrad.addColorStop(0, boss.hitFlashTimer > 0 ? '#FFFFFF' : '#E879F9');
    bodyGrad.addColorStop(0.5, '#7E22CE');
    bodyGrad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.06, r * 0.96, r * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // 3. Draw Purple Plasma Bubble Attack orbs (every 10s)
  for (const bubble of boss.bubbles) {
    const bPos = worldToScreen(bubble.x, bubble.y, camera, vw, vh);
    const br = bubble.radius * camera.pixelsPerMeter;
    const wobble = 1 + Math.sin(bubble.wobblePhase) * 0.06;

    ctx.save();
    ctx.translate(bPos.x, bPos.y);

    // Outer plasma halo
    const bHalo = ctx.createRadialGradient(0, 0, br * 0.35, 0, 0, br * 1.7);
    bHalo.addColorStop(0, 'rgba(192, 132, 252, 0.38)');
    bHalo.addColorStop(0.65, 'rgba(168, 85, 247, 0.2)');
    bHalo.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = bHalo;
    ctx.beginPath();
    ctx.arc(0, 0, br * 1.7, 0, Math.PI * 2);
    ctx.fill();

    if (isSpriteReady(sprites.octaBubble)) {
      const size = br * 2.95 * wobble;
      ctx.save();
      ctx.rotate(bubble.wobblePhase * 0.35);
      ctx.drawImage(sprites.octaBubble, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();

      ctx.strokeStyle = 'rgba(216, 180, 254, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, br * wobble, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const bGrad = ctx.createRadialGradient(-br * 0.3, -br * 0.3, br * 0.1, 0, 0, br * wobble);
      bGrad.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
      bGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.38)');
      bGrad.addColorStop(0.85, 'rgba(168, 85, 247, 0.45)');
      bGrad.addColorStop(1, 'rgba(232, 121, 249, 0.72)');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, br * wobble, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

/**
 * Draws electric-cyan plasma bolts with luminous white core and directional trail,
 * matching the plasma bolt & cyan energy effects in the reference sheet.
 */
export function drawBullets(
  ctx: CanvasRenderingContext2D,
  bullets: Bullet[],
  camera: CameraState,
  vw: number,
  vh: number
): void {
  for (const bullet of bullets) {
    const pos = worldToScreen(bullet.x, bullet.y, camera, vw, vh);
    const r = Math.max(3.2, bullet.radius * camera.pixelsPerMeter);
    const angle = Math.atan2(bullet.vy, bullet.vx);

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);

    // Outer electric-cyan aura
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.7);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
    glow.addColorStop(0.55, 'rgba(14, 165, 233, 0.35)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Elongated plasma bolt tail
    const trailGrad = ctx.createLinearGradient(-r * 2.8, 0, r * 1.8, 0);
    trailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    trailGrad.addColorStop(0.6, '#38BDF8');
    trailGrad.addColorStop(1, '#F0F9FF');
    ctx.fillStyle = trailGrad;
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, 0, r * 2.2, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp bright white-cyan core
    ctx.fillStyle = '#F0F9FF';
    ctx.beginPath();
    ctx.ellipse(r * 0.35, 0, r * 1.15, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Draws the customized player astronaut in 2D top-down view, reflecting the player's
 * skin tone, hair color, and spacesuit trim inside the EVA helmet visor,
 * upgraded with crisp white/titanium armor shading and warm amber muzzle flash.
 */
export function drawPlayerAstronaut(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  identity: PlayerIdentity,
  camera: CameraState,
  vw: number,
  vh: number
): void {
  const pos = worldToScreen(player.x, player.y, camera, vw, vh);
  const r = player.radius * camera.pixelsPerMeter;
  const skin = SKIN_TONE_PALETTE[identity.appearance.skinTone];
  const hair = HAIR_COLOR_PALETTE[identity.appearance.hairColor];
  const suit = SUIT_TRIM_PALETTE[identity.appearance.suitTrim];
  const sprites = getGameSprites();

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(player.aimAngle);

  if (isSpriteReady(sprites.astronaut)) {
    // Subtle zero-G momentum vector wake
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 20) {
      ctx.save();
      ctx.rotate(-player.aimAngle);
      const moveAngle = Math.atan2(player.vy, player.vx);
      ctx.rotate(moveAngle);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 1.1, 0);
      ctx.lineTo(-r * (1.25 + Math.min(1.5, speed / 150)), 0);
      ctx.stroke();
      ctx.restore();
    }

    const drawH = r * 4.45;
    const drawW = drawH * (sprites.astronaut.naturalWidth / sprites.astronaut.naturalHeight);
    const anchorX = 0.51;
    const anchorY = 0.4;

    // Warm amber-orange muzzle flash aligned to the Space Gun barrel tip (top-left of astronaut.png, rotated +90°)
    if (player.recoilFlashTimer > 0) {
      const muzzleX = (anchorY - 0.008) * drawH;
      const muzzleY = (0.07 - anchorX) * drawW;
      const flashGrad = ctx.createRadialGradient(muzzleX, muzzleY, 1, muzzleX + r * 0.15, muzzleY, r * 1.1);
      flashGrad.addColorStop(0, '#FEF08A');
      flashGrad.addColorStop(0.5, 'rgba(251, 146, 60, 0.85)');
      flashGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.moveTo(muzzleX - r * 0.12, muzzleY);
      ctx.lineTo(muzzleX + r * 0.95, muzzleY - r * 0.38);
      ctx.lineTo(muzzleX + r * 0.68, muzzleY);
      ctx.lineTo(muzzleX + r * 0.95, muzzleY + r * 0.38);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(sprites.astronaut, -drawW * anchorX, -drawH * anchorY, drawW, drawH);
    ctx.restore();

    if (player.invulnerableFlashTimer > 0) {
      const hitGlow = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.45);
      hitGlow.addColorStop(0, 'rgba(239, 68, 68, 0.48)');
      hitGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = hitGlow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // Warm amber-orange muzzle flash & recoil spark burst on firing
  if (player.recoilFlashTimer > 0) {
    const flashGrad = ctx.createRadialGradient(r * 1.48, 0, 1, r * 1.55, 0, r * 1.15);
    flashGrad.addColorStop(0, '#FEF08A');
    flashGrad.addColorStop(0.5, 'rgba(251, 146, 60, 0.85)');
    flashGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = flashGrad;
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(r * 2.35, -r * 0.46);
    ctx.lineTo(r * 2.05, 0);
    ctx.lineTo(r * 2.35, r * 0.46);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle zero-G momentum vector wake
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > 20) {
    ctx.save();
    ctx.rotate(-player.aimAngle);
    const moveAngle = Math.atan2(player.vy, player.vx);
    ctx.rotate(moveAngle);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 1.1, 0);
    ctx.lineTo(-r * (1.25 + Math.min(1.5, speed / 150)), 0);
    ctx.stroke();
    ctx.restore();
  }

  // EVA life-support backpack
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-r * 1.08, -r * 0.58, r * 0.48, r * 1.16, 4);
  ctx.fill();
  ctx.stroke();

  // Suit trim thruster vents on backpack
  ctx.fillStyle = suit.primary;
  ctx.fillRect(-r * 1.02, -r * 0.42, r * 0.14, r * 0.24);
  ctx.fillRect(-r * 1.02, r * 0.18, r * 0.14, r * 0.24);

  // Armored white/titanium EVA suit shoulders
  const suitGrad = ctx.createLinearGradient(-r * 0.6, -r * 0.85, r * 0.5, r * 0.85);
  if (player.invulnerableFlashTimer > 0) {
    suitGrad.addColorStop(0, '#FCA5A5');
    suitGrad.addColorStop(1, '#EF4444');
  } else {
    suitGrad.addColorStop(0, '#F8FAFC');
    suitGrad.addColorStop(0.55, '#E2E8F0');
    suitGrad.addColorStop(1, '#94A3B8');
  }
  ctx.fillStyle = suitGrad;
  ctx.strokeStyle = suit.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-r * 0.05, 0, r * 0.66, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Indian Tricolour shoulder patch on spacesuit
  const pfX = -r * 0.28;
  const pfY = r * 0.54;
  const pfW = r * 0.34;
  const pfH = r * 0.075;
  ctx.fillStyle = '#FF9933';
  ctx.fillRect(pfX, pfY - pfH, pfW, pfH);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(pfX, pfY, pfW, pfH);
  ctx.fillStyle = '#138808';
  ctx.fillRect(pfX, pfY + pfH, pfW, pfH);
  ctx.fillStyle = '#000080';
  ctx.beginPath();
  ctx.arc(pfX + pfW * 0.5, pfY + pfH * 0.5, pfH * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Left forearm & permanent Left-Wrist Communication Device (-y is anatomical left in local aim space)
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.05, -r * 1.12, r * 0.58, r * 0.34, 3.5);
  ctx.fill();
  ctx.stroke();

  // Tactical wrist communicator cuff mounted on left wrist
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = suit.primary;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(r * 0.16, -r * 1.16, r * 0.34, r * 0.3, 2.5);
  ctx.fill();
  ctx.stroke();

  // Glowing micro display & comm status LED on left wrist
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(r * 0.21, -r * 1.1, r * 0.18, r * 0.14);
  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.arc(r * 0.44, -r * 1.03, Math.max(1.1, r * 0.065), 0, Math.PI * 2);
  ctx.fill();

  // Heavy titanium Space Gun barrel with electric-cyan energy coil (right side / forward mount)
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(r * 0.36, -r * 0.17, r * 1.06, r * 0.34, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(r * 0.95, -r * 0.09, r * 0.38, r * 0.18);

  // Top-down EVA Helmet ring
  ctx.fillStyle = '#090E1A';
  ctx.strokeStyle = suit.primary;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Customized pilot head visible inside helmet visor
  ctx.fillStyle = skin.base;
  ctx.beginPath();
  ctx.arc(r * 0.06, 0, r * 0.46, 0, Math.PI * 2);
  ctx.fill();

  if (identity.appearance.hairStyle !== 'bald') {
    ctx.fillStyle = hair.primary;
    ctx.beginPath();
    ctx.arc(-r * 0.06, 0, r * 0.44, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();
  }

  // Clear cyan-tinted glass visor sheen
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.53, -0.75, 0.75);
  ctx.stroke();

  ctx.restore();
}

export function drawParticlesAndNotices(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  notices: FloatingNotice[],
  camera: CameraState,
  vw: number,
  vh: number
): void {
  for (const p of particles) {
    const pos = worldToScreen(p.x, p.y, camera, vw, vh);
    const alpha = Math.max(0, p.life / p.maxLife);
    const rad = Math.max(1.2, p.radius * (camera.pixelsPerMeter * 0.52));

    ctx.save();
    ctx.globalAlpha = alpha * 0.4;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, rad * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const n of notices) {
    const pos = worldToScreen(n.x, n.y, camera, vw, vh);
    ctx.globalAlpha = Math.max(0, n.life / n.maxLife);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = n.color;
    ctx.textAlign = 'center';
    ctx.fillText(n.text, pos.x, pos.y);
  }
  ctx.globalAlpha = 1;
}

export function drawAimReticle(
  ctx: CanvasRenderingContext2D,
  mouseScreenX: number,
  mouseScreenY: number,
  player: PlayerState,
  camera: CameraState,
  vw: number,
  vh: number,
  showCursorReticle: boolean
): void {
  const pPos = worldToScreen(player.x, player.y, camera, vw, vh);
  const recoilAngle = player.aimAngle + Math.PI;
  const arrowLen = 36;
  const ax = pPos.x + Math.cos(recoilAngle) * arrowLen;
  const ay = pPos.y + Math.sin(recoilAngle) * arrowLen;

  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pPos.x + Math.cos(recoilAngle) * 20, pPos.y + Math.sin(recoilAngle) * 20);
  ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.setLineDash([]);

  if (showCursorReticle) {
    // Crisp cyan sci-fi reticle at pointer location
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(mouseScreenX, mouseScreenY, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(mouseScreenX - 15, mouseScreenY);
    ctx.lineTo(mouseScreenX - 6, mouseScreenY);
    ctx.moveTo(mouseScreenX + 6, mouseScreenY);
    ctx.lineTo(mouseScreenX + 15, mouseScreenY);
    ctx.moveTo(mouseScreenX, mouseScreenY - 15);
    ctx.lineTo(mouseScreenX, mouseScreenY - 6);
    ctx.moveTo(mouseScreenX, mouseScreenY + 6);
    ctx.lineTo(mouseScreenX, mouseScreenY + 15);
    ctx.stroke();
  } else {
    // Forward laser-sight chevron ahead of Space Gun when aiming via touch joystick
    const sightDist = Math.max(46, player.radius * camera.pixelsPerMeter * 3.1);
    const sx = pPos.x + Math.cos(player.aimAngle) * sightDist;
    const sy = pPos.y + Math.sin(player.aimAngle) * sightDist;

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(
      pPos.x + Math.cos(player.aimAngle) * (player.radius * camera.pixelsPerMeter * 1.4),
      pPos.y + Math.sin(player.aimAngle) * (player.radius * camera.pixelsPerMeter * 1.4)
    );
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(sx, sy);
    ctx.rotate(player.aimAngle);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(5, 0);
    ctx.lineTo(-4, 5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawExplorationRadar(
  ctx: CanvasRenderingContext2D,
  world: GameWorldState,
  vw: number,
  vh: number,
  isPhoneLayout: boolean,
  topInsetPx: number
): void {
  const radarRadius = isPhoneLayout ? 36 : 62;
  const cx = isPhoneLayout ? vw - 14 - radarRadius : 24 + radarRadius;
  const cy = isPhoneLayout ? Math.max(topInsetPx + 10, 96) + radarRadius : vh - 24 - radarRadius;
  const rangeMeters = 1200;

  ctx.save();
  // Chamfered glow radar background
  ctx.fillStyle = 'rgba(7, 11, 22, 0.88)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radarRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner range ring
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, radarRadius * 0.5, 0, Math.PI * 2);
  ctx.stroke();

  // Crosshair axes
  ctx.beginPath();
  ctx.moveTo(cx - radarRadius, cy);
  ctx.lineTo(cx + radarRadius, cy);
  ctx.moveTo(cx, cy - radarRadius);
  ctx.lineTo(cx, cy + radarRadius);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radarRadius - 2, 0, Math.PI * 2);
  ctx.clip();

  // Next boss perimeter ring projected relative to player
  const originDx = ((0 - world.player.x) / rangeMeters) * radarRadius;
  const originDy = ((0 - world.player.y) / rangeMeters) * radarRadius;
  const nextTriggerM = !world.octaDefeated
    ? GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS
    : !world.bb55Defeated
      ? GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS
      : GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS;
  const boundaryR = (nextTriggerM / rangeMeters) * radarRadius;
  ctx.strokeStyle = !world.octaDefeated
    ? 'rgba(192, 132, 252, 0.55)'
    : !world.bb55Defeated
      ? 'rgba(203, 213, 225, 0.45)'
      : 'rgba(74, 222, 128, 0.52)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(cx + originDx, cy + originDy, boundaryR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Post-Boss-1 asteroid hurdle blips
  for (const ast of world.asteroids) {
    const dx = ast.x - world.player.x;
    const dy = ast.y - world.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > rangeMeters) continue;
    const rx = cx + (dx / rangeMeters) * radarRadius;
    const ry = cy + (dy / rangeMeters) * radarRadius;
    ctx.fillStyle = '#A8A29E';
    ctx.beginPath();
    ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Post-BB-55 unpredictable energy strike blips (distinct golden-amber)
  for (const strike of world.energyStrikes) {
    const dx = (strike.x + strike.endX) * 0.5 - world.player.x;
    const dy = (strike.y + strike.endY) * 0.5 - world.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > rangeMeters) continue;
    const rx = cx + (dx / rangeMeters) * radarRadius;
    const ry = cy + (dy / rangeMeters) * radarRadius;
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nearby loot blips
  for (const item of world.loot) {
    const dx = item.x - world.player.x;
    const dy = item.y - world.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > rangeMeters) continue;
    const rx = cx + (dx / rangeMeters) * radarRadius;
    const ry = cy + (dy / rangeMeters) * radarRadius;
    ctx.fillStyle =
      item.type === 'AMMO' ? '#F59E0B' : item.type === 'HEALTH' ? '#EF4444' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(rx, ry, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nearby small octopuses
  for (const enemy of world.enemies) {
    const dx = enemy.x - world.player.x;
    const dy = enemy.y - world.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > rangeMeters) continue;
    const rx = cx + (dx / rangeMeters) * radarRadius;
    const ry = cy + (dy / rangeMeters) * radarRadius;
    ctx.fillStyle = '#E879F9';
    ctx.beginPath();
    ctx.arc(rx, ry, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Base Ship marker clamped to radar edge
  const shipDist = Math.hypot(-world.player.x, -world.player.y);
  if (shipDist > 1) {
    const clamped = Math.min(shipDist, rangeMeters - 60);
    const sx = cx + (-world.player.x / shipDist) * (clamped / rangeMeters) * radarRadius;
    const sy = cy + (-world.player.y / shipDist) * (clamped / rangeMeters) * radarRadius;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player center dot & velocity vector
  const speed = Math.hypot(world.player.vx, world.player.vy);
  if (speed > 2) {
    const vLen = Math.min(18, (speed / GAME_CONFIG.MAX_PLAYER_SPEED_MPS) * 18);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (world.player.vx / speed) * vLen, cy + (world.player.vy / speed) * vLen);
    ctx.stroke();
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `${isPhoneLayout ? '600 8px' : '600 10px'} "JetBrains Mono", monospace`;
  ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.textAlign = 'center';
  ctx.fillText(isPhoneLayout ? '1.2 km' : 'RADAR · 1.2 km', cx, cy + radarRadius + (isPhoneLayout ? 11 : 14));

  ctx.restore();
}

/**
 * Draws unpredictable golden-amber & electric-cyan/white energy strikes during the 5.5 km -> 8.0 km journey.
 * Visually distinct from the final boss's green eye lasers and causes ZERO damage.
 */
function drawEnergyStrikes(
  ctx: CanvasRenderingContext2D,
  strikes: EnergyStrike[],
  camera: CameraState,
  vw: number,
  vh: number
): void {
  if (strikes.length === 0) return;

  const readyLightnings = getGameSprites().lightnings.filter(isSpriteReady);

  for (const strike of strikes) {
    const p1 = worldToScreen(strike.x, strike.y, camera, vw, vh);
    const p2 = worldToScreen(strike.endX, strike.endY, camera, vw, vh);
    const minX = Math.min(p1.x, p2.x) - 110;
    const maxX = Math.max(p1.x, p2.x) + 110;
    const minY = Math.min(p1.y, p2.y) - 110;
    const maxY = Math.max(p1.y, p2.y) + 110;
    if (maxX < 0 || minX > vw || maxY < 0 || minY > vh) continue;

    const t = strike.elapsed / strike.duration;
    // Rapid flash-in, steady electric crackle, smooth fade-out
    const baseAlpha = t < 0.14 ? t / 0.14 : t > 0.72 ? (1 - t) / 0.28 : 1;
    const clampedAlpha = Math.max(0, Math.min(1, baseAlpha));

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.max(1, Math.hypot(dx, dy));

    if (readyLightnings.length > 0) {
      const spriteIdx = Math.abs(strike.id) % readyLightnings.length;
      const sprite = readyLightnings[spriteIdx];
      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.y + p2.y) * 0.5;
      const angle = Math.atan2(dy, dx);
      const shimmer = 0.84 + 0.16 * Math.sin(strike.seed + strike.elapsed * 42);
      const scaleJitter = 0.96 + 0.05 * Math.cos(strike.seed * 1.7 + strike.elapsed * 28);
      const flipX = (strike.id & 1) === 1 ? -1 : 1;
      const flipY = (strike.id & 2) === 2 ? -1 : 1;

      const aspect = sprite.naturalHeight / sprite.naturalWidth;
      const drawW = len * 1.18 * scaleJitter;
      const drawH = Math.max(drawW * aspect * 1.12, len * 0.28);

      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(angle);
      ctx.scale(flipX, flipY);

      ctx.globalAlpha = clampedAlpha * shimmer;
      ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

      // Subtle additive electric bloom pass
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clampedAlpha * shimmer * 0.28;
      ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

      ctx.restore();
      continue;
    }

    const perpX = -dy / len;
    const perpY = dx / len;

    ctx.save();
    ctx.globalAlpha = clampedAlpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Procedural fallback while sprite images finish loading
    const nodes: { x: number; y: number }[] = [{ x: p1.x, y: p1.y }];
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const f = s / steps;
      const jitter =
        Math.sin(strike.seed + s * 4.7 + strike.elapsed * 32) * (10 + (s % 2) * 8);
      nodes.push({
        x: p1.x + dx * f + perpX * jitter,
        y: p1.y + dy * f + perpY * jitter,
      });
    }
    nodes.push({ x: p2.x, y: p2.y });

    const tracePath = () => {
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      for (let i = 1; i < nodes.length; i++) {
        ctx.lineTo(nodes[i].x, nodes[i].y);
      }
    };

    tracePath();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
    ctx.lineWidth = 10;
    ctx.stroke();

    tracePath();
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    tracePath();
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    for (const pt of [p1, p2]) {
      const burst = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, 16);
      burst.addColorStop(0, 'rgba(254, 243, 199, 0.9)');
      burst.addColorStop(0.5, 'rgba(245, 158, 11, 0.45)');
      burst.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = burst;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export interface RenderWorldOptions {
  isPhoneLayout?: boolean;
  topInsetPx?: number;
  showCursorReticle?: boolean;
  hardwareTier?: 'low' | 'medium' | 'high';
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorldState,
  identity: PlayerIdentity,
  settings: GameSettings,
  vw: number,
  vh: number,
  mouseScreenX: number,
  mouseScreenY: number,
  arenaImage: HTMLImageElement | null,
  opts?: RenderWorldOptions
): void {
  const isPhoneLayout = opts?.isPhoneLayout ?? false;
  const topInsetPx = opts?.topInsetPx ?? 96;
  const showCursorReticle = opts?.showCursorReticle ?? true;
  const hardwareTier = opts?.hardwareTier ?? 'high';

  ctx.save();

  let shakeX = 0;
  let shakeY = 0;
  if (settings.screenShake && world.camera.shakeTimer > 0) {
    const shakeScale = settings.effectsQuality === 'low' ? 0.5 : 1;
    shakeX = (Math.random() - 0.5) * world.camera.shakeIntensity * 2 * shakeScale;
    shakeY = (Math.random() - 0.5) * world.camera.shakeIntensity * 2 * shakeScale;
  }
  ctx.translate(shakeX, shakeY);

  if (world.arena) {
    drawBossArenaBackground(
      ctx,
      world.arena,
      world.camera,
      vw,
      vh,
      arenaImage,
      world.activeBossType
    );
  } else {
    drawExplorationBackground(
      ctx,
      world.camera,
      vw,
      vh,
      settings,
      world.octaDefeated,
      world.bb55Defeated,
      hardwareTier,
      arenaImage
    );
    drawSpacecraft(ctx, world.spacecraft, world.camera, vw, vh);
    drawAsteroids(ctx, world.asteroids, world.camera, vw, vh);
    drawEnergyStrikes(ctx, world.energyStrikes, world.camera, vw, vh);
    drawLootItems(ctx, world.loot, world.camera, vw, vh);
  }

  drawSmallOctopuses(ctx, world.enemies, world.camera, vw, vh);
  drawBossAndAttacks(ctx, world.boss, world.camera, vw, vh);
  drawBB55Encounter(ctx, world.bb55, world.player, world.camera, vw, vh);
  drawFinalBossEncounter(ctx, world.finalBoss, world.player, world.camera, vw, vh);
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

  ctx.restore();

  if (world.phase === 'EXPLORATION') {
    drawExplorationRadar(ctx, world, vw, vh, isPhoneLayout, topInsetPx);
  }

  if (world.phase === 'EXPLORATION' || world.phase === 'BOSS_ARENA') {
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
}
