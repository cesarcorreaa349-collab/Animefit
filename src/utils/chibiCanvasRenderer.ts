import type { AnimeAccessoryDef } from '../types/animefit';
import type { MiniPetDef } from '../data/petsCatalog';
import {
  getCharacterSpriteCandidates,
  type ArenaBiomeTheme,
  type ArenaObstacle,
  type ChibiVisualProfile,
  type EnemyTelegraphPattern,
  type ProjectileVisualStyle,
} from '../data/roomVisualCatalog';
import { getArenaAssetPath } from '../data/sagasCatalog';

interface SpriteEntry {
  img: HTMLImageElement;
  candidates: string[];
  idx: number;
  failed: boolean;
}

const SPRITE_CACHE = new Map<string, SpriteEntry>();

function getSpriteImage(key: string, candidates: string[]): HTMLImageElement | null {
  if (typeof Image === 'undefined' || candidates.length === 0) return null;

  let entry = SPRITE_CACHE.get(key);
  if (!entry) {
    const img = new Image();
    const newEntry: SpriteEntry = {
      img,
      candidates,
      idx: 0,
      failed: false,
    };
    img.onerror = () => {
      newEntry.idx += 1;
      if (newEntry.idx < newEntry.candidates.length) {
        img.src = newEntry.candidates[newEntry.idx];
      } else {
        newEntry.failed = true;
      }
    };
    img.src = candidates[0];
    SPRITE_CACHE.set(key, newEntry);
    entry = newEntry;
  }

  if (entry.failed) return null;
  return entry.img.complete && entry.img.naturalWidth > 0 ? entry.img : null;
}

export function preloadRoomTowerVisuals(): void {
  const staticPaths = [
    '/assets/chibi/obstacles/stone.png',
    '/assets/chibi/obstacles/water.png',
    '/assets/chibi/obstacles/lava.png',
    '/assets/chibi/arenas/arena_konoha.png',
    '/assets/chibi/arenas/arena_wastelands.png',
    '/assets/chibi/arenas/arena_grandline.png',
    '/assets/chibi/arenas/arena_wisteria.png',
    '/assets/chibi/arenas/floor_domain.png',
    '/assets/chibi/arenas/floor_stadium.png',
    '/assets/chibi/arenas/floor_soulsociety.png',
    '/assets/chibi/arenas/floor_monarch.png',
  ];
  for (const p of staticPaths) {
    getSpriteImage(`static:${p}`, [p]);
  }
}

export function preloadWaveSprites(
  entries: Array<{ profile: ChibiVisualProfile; isBoss: boolean }>
): void {
  for (const item of entries) {
    const candidates = getCharacterSpriteCandidates(
      item.profile.charId,
      item.profile,
      item.isBoss
    );
    getSpriteImage(`char:${item.profile.charId}:${item.isBoss ? 'B' : 'H'}`, candidates);
  }
}

export function drawFullViewportArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  vpW: number,
  vpH: number,
  biome: ArenaBiomeTheme
): void {
  const backdropKey = biome.backdropKey || 'konoha';
  const arenaAsset = getArenaAssetPath(backdropKey);
  const bgImg = getSpriteImage(`arena:${arenaAsset.src}`, [arenaAsset.src]);

  if (bgImg && !arenaAsset.isTexturedFloor) {
    ctx.fillStyle = biome.wallSide;
    ctx.fillRect(0, 0, vpW, vpH);
    const imgRatio = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
    const canvasRatio = vpW / Math.max(1, vpH);
    let drawW = vpW;
    let drawH = vpH;
    let dx = 0;
    let dy = 0;
    if (imgRatio > canvasRatio) {
      drawH = vpH;
      drawW = vpH * imgRatio;
      dx = (vpW - drawW) / 2;
    } else {
      drawW = vpW;
      drawH = vpW / imgRatio;
      dy = (vpH - drawH) / 2;
    }
    ctx.drawImage(bgImg, dx, dy, drawW, drawH);
  } else {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, vpH);
    skyGrad.addColorStop(0, '#0F172A');
    skyGrad.addColorStop(0.5, biome.wallSide);
    skyGrad.addColorStop(1, '#07090F');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, vpW, vpH);
  }

  if (biome.tintOverlay) {
    ctx.fillStyle = biome.tintOverlay;
    ctx.fillRect(0, 0, vpW, vpH);
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawClanEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  type: ArenaBiomeTheme['emblemType'],
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.4, r * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'leaf') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0.2, Math.PI * 1.9);
    ctx.arc(0, 0, r * 0.34, Math.PI * 1.9, 0.2, true);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.55, r * 0.2);
    ctx.lineTo(r * 0.92, r * 0.62);
    ctx.moveTo(-r * 0.3, -r * 0.52);
    ctx.lineTo(-r * 0.52, -r * 0.88);
    ctx.stroke();
  } else if (type === 'capsule_z') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.55);
    ctx.lineTo(r * 0.55, -r * 0.55);
    ctx.lineTo(-r * 0.55, r * 0.55);
    ctx.lineTo(r * 0.55, r * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === 'pirate_marine') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.12);
    ctx.lineTo(r * 0.72, -r * 0.12);
    ctx.moveTo(-r * 0.55, r * 0.55);
    ctx.lineTo(r * 0.55, -r * 0.55);
    ctx.moveTo(r * 0.55, r * 0.55);
    ctx.lineTo(-r * 0.55, -r * 0.55);
    ctx.stroke();
  } else if (type === 'demon_ward') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r * 0.8);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.56, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(0, r * 0.45);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, r * 0.45);
    ctx.lineTo(0, r * 0.82);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAnimeArenaEnvironment(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  wallPad: number,
  biome: ArenaBiomeTheme,
  obstacles: ArenaObstacle[],
  animTime: number,
  portalOpen: boolean,
  transparentOuterBackdrop = false
): void {
  const innerX = wallPad;
  const innerY = wallPad + 22;
  const innerW = width - wallPad * 2;
  const innerH = height - wallPad * 2 - 22;

  const backdropKey = biome.backdropKey || 'konoha';
  const arenaAsset = getArenaAssetPath(backdropKey);
  const bgImg = getSpriteImage(`arena:${arenaAsset.src}`, [arenaAsset.src]);

  // 1. Base Backdrop & Playable Arena Courtyard
  if (!arenaAsset.isTexturedFloor && bgImg) {
    if (!transparentOuterBackdrop) {
      ctx.fillStyle = biome.wallSide;
      ctx.fillRect(0, 0, width, height);

      const imgRatio = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
      const canvasRatio = width / Math.max(1, height);
      let drawW = width;
      let drawH = height;
      let dx = 0;
      let dy = 0;
      if (imgRatio > canvasRatio) {
        drawH = height;
        drawW = height * imgRatio;
        dx = (width - drawW) / 2;
      } else {
        drawW = width;
        drawH = width / imgRatio;
        dy = (height - drawH) / 2;
      }
      ctx.drawImage(bgImg, dx, dy, drawW, drawH);

      if (biome.tintOverlay) {
        ctx.fillStyle = biome.tintOverlay;
        ctx.fillRect(0, 0, width, height);
      }
    }

    // Crisp playable boundary shadow trim so player always sees exact wall collision lines
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.lineWidth = 4;
    ctx.strokeRect(innerX - 1, innerY - 1, innerW + 2, innerH + 2);
    ctx.strokeStyle = `${biome.accentColor}44`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(innerX, innerY, innerW, innerH);
    ctx.restore();
  } else {
    // Textured Floor + Extruded 2.5D Perimeter Stone Walls
    if (!transparentOuterBackdrop) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#0F172A');
      skyGrad.addColorStop(0.5, biome.wallSide);
      skyGrad.addColorStop(1, '#07090F');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // Playable Floor (using extracted PNG texture with safe inner crop to prevent corner bleed)
    ctx.save();
    drawRoundedRectPath(ctx, innerX, innerY, innerW, innerH, 8);
    ctx.clip();

    if (bgImg) {
      const iw = bgImg.naturalWidth;
      const ih = bgImg.naturalHeight;
      const sx = Math.round(iw * 0.08);
      const sy = Math.round(ih * 0.08);
      const sw = Math.round(iw * 0.84);
      const sh = Math.round(ih * 0.84);
      const tileH = Math.round(innerH * 0.56);
      ctx.drawImage(bgImg, sx, sy, sw, sh, innerX, innerY, innerW, tileH);
      ctx.drawImage(
        bgImg,
        sx,
        sy,
        sw,
        sh,
        innerX,
        innerY + tileH - 6,
        innerW,
        innerH - tileH + 8
      );
    } else {
      const tileSize = 46;
      const cols = Math.ceil(innerW / tileSize);
      const rows = Math.ceil(innerH / tileSize);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          ctx.fillStyle = (r + c) % 2 === 0 ? biome.floorBase : biome.floorAlt;
          ctx.fillRect(
            innerX + c * tileSize,
            innerY + r * tileSize,
            tileSize + 0.6,
            tileSize + 0.6
          );
        }
      }
    }

    if (biome.tintOverlay) {
      ctx.fillStyle = biome.tintOverlay;
      ctx.fillRect(innerX, innerY, innerW, innerH);
    }

    // Center emblem watermark
    ctx.globalAlpha = 0.18;
    drawClanEmblem(
      ctx,
      width / 2,
      innerY + innerH * 0.5,
      46,
      biome.emblemType,
      biome.accentColor
    );
    ctx.restore();

    // 2.5D Extruded Top & Side Stone Walls
    const wallGrad = ctx.createLinearGradient(0, 0, 0, innerY);
    wallGrad.addColorStop(0, biome.wallTop);
    wallGrad.addColorStop(1, biome.wallSide);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, width, innerY);
    ctx.fillRect(0, 0, innerX, height);
    ctx.fillRect(innerX + innerW, 0, wallPad, height);
    ctx.fillRect(0, innerY + innerH, width, wallPad);

    ctx.strokeStyle = `${biome.accentColor}66`;
    ctx.lineWidth = 2;
    ctx.strokeRect(innerX, innerY, innerW, innerH);

    // Carved wall emblems on left/right of portal
    drawClanEmblem(ctx, innerX + 46, innerY - 11, 10, biome.emblemType, 'rgba(255,255,255,0.22)');
    drawClanEmblem(
      ctx,
      innerX + innerW - 46,
      innerY - 11,
      10,
      biome.emblemType,
      'rgba(255,255,255,0.22)'
    );
  }

  // 2. Top Exit Portal (Sealed Crimson Seal vs Open Glowing Archway)
  const portalX = width / 2;
  const portalY = innerY;
  const gateW = 68;
  const gateH = 26;

  ctx.save();
  if (portalOpen) {
    const pulse = 0.72 + Math.sin(animTime * 6) * 0.25;
    const glowGrad = ctx.createRadialGradient(portalX, portalY + 4, 4, portalX, portalY + 6, 46);
    glowGrad.addColorStop(0, '#FFFFFF');
    glowGrad.addColorStop(0.35, biome.portalGlow);
    glowGrad.addColorStop(0.75, `${biome.portalColor}AA`);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(portalX, portalY + 4, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = biome.portalGlow;
    drawRoundedRectPath(ctx, portalX - gateW / 2 + 10, portalY - gateH + 8, gateW - 20, gateH, 16);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲ PORTAL', portalX, portalY + 14);
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    drawRoundedRectPath(ctx, portalX - gateW / 2 + 10, portalY - gateH + 10, gateW - 20, gateH - 4, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // 3. Obstacles Drawn via Real Shaded PNG Sprites (`stone`, `water`, `lava`)
  const stoneImg = getSpriteImage('static:/assets/chibi/obstacles/stone.png', [
    '/assets/chibi/obstacles/stone.png',
  ]);
  const waterImg = getSpriteImage('static:/assets/chibi/obstacles/water.png', [
    '/assets/chibi/obstacles/water.png',
  ]);
  const lavaImg = getSpriteImage('static:/assets/chibi/obstacles/lava.png', [
    '/assets/chibi/obstacles/lava.png',
  ]);

  for (const obs of obstacles) {
    ctx.save();
    if (obs.kind === 'stone') {
      // Soft ambient shadow beneath rock
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      drawRoundedRectPath(ctx, obs.x + 2, obs.y + 6, obs.w + 2, obs.h, 10);
      ctx.fill();

      if (stoneImg) {
        ctx.drawImage(stoneImg, obs.x - 5, obs.y - 7, obs.w + 10, obs.h + 12);
      } else {
        ctx.fillStyle = '#64748B';
        drawRoundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 8);
        ctx.fill();
      }
    } else if (obs.kind === 'water') {
      // Shallow water pool glow + PNG sprite + gentle wave shimmer
      const shimmer = 0.85 + Math.sin(animTime * 3.5 + obs.x) * 0.15;
      ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
      drawRoundedRectPath(ctx, obs.x - 2, obs.y - 2, obs.w + 4, obs.h + 4, 14);
      ctx.fill();

      if (waterImg) {
        ctx.globalAlpha = 0.94;
        ctx.drawImage(waterImg, obs.x - 4, obs.y - 4, obs.w + 8, obs.h + 8);
      } else {
        ctx.fillStyle = '#0284C7';
        drawRoundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 12);
        ctx.fill();
      }

      ctx.globalAlpha = 0.35 * shimmer;
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.6;
      const waveY = obs.y + obs.h * 0.48 + Math.sin(animTime * 4 + obs.y) * 2.5;
      ctx.beginPath();
      ctx.moveTo(obs.x + 12, waveY);
      ctx.quadraticCurveTo(obs.x + obs.w * 0.5, waveY - 4, obs.x + obs.w - 12, waveY);
      ctx.stroke();
    } else if (obs.kind === 'quicksand') {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.42)';
      drawRoundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 12);
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(obs.x + obs.w * 0.5, obs.y + obs.h * 0.5, Math.min(obs.w, obs.h) * 0.28, 0, Math.PI * 1.6);
      ctx.stroke();
    } else if (obs.kind === 'wind') {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      drawRoundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 10);
      ctx.fill();
    } else if (obs.kind === 'ice') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
      drawRoundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 10);
      ctx.fill();
    } else if (obs.kind === 'shock') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      drawRoundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 10);
      ctx.fill();
    } else {
      // Molten lava hazard glow + PNG sprite + rising ember dots
      const glowPulse = 0.72 + Math.sin(animTime * 5 + obs.x) * 0.25;
      ctx.fillStyle = `rgba(249, 115, 22, ${0.32 * glowPulse})`;
      drawRoundedRectPath(ctx, obs.x - 4, obs.y - 4, obs.w + 8, obs.h + 8, 15);
      ctx.fill();

      if (lavaImg) {
        ctx.drawImage(lavaImg, obs.x - 4, obs.y - 4, obs.w + 8, obs.h + 8);
      } else {
        ctx.fillStyle = '#EA580C';
        drawRoundedRectPath(ctx, obs.x, obs.y, obs.w, obs.h, 12);
        ctx.fill();
      }

      ctx.fillStyle = '#FEF08A';
      for (let b = 0; b < 3; b += 1) {
        const bx = obs.x + obs.w * (0.24 + b * 0.26);
        const by =
          obs.y +
          obs.h * (0.55 - ((animTime * 0.65 + b * 0.33) % 0.45));
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export interface DrawChibiFighterOptions {
  x: number;
  y: number;
  radius: number;
  facingAngle: number;
  profile: ChibiVisualProfile;
  levelLabel: string;
  hpPct: number;
  isPlayer: boolean;
  isBoss: boolean;
  bossPhase2?: boolean;
  animTime: number;
  walkPhase: number;
  isMoving: boolean;
  attackAnimTimer: number;
  hitFlashTimer: number;
  equippedAccessories?: AnimeAccessoryDef[];
  invulnBlink?: boolean;
  shieldCharges?: number;
}

export function drawChibiFighter(
  ctx: CanvasRenderingContext2D,
  opts: DrawChibiFighterOptions
): void {
  const {
    x,
    y,
    radius,
    facingAngle,
    profile,
    levelLabel,
    hpPct,
    isPlayer,
    isBoss,
    bossPhase2 = false,
    animTime,
    walkPhase,
    isMoving,
    attackAnimTimer,
    hitFlashTimer,
    equippedAccessories = [],
    invulnBlink = false,
    shieldCharges = 0,
  } = opts;

  const s = (radius / 17) * (profile.bulky ? 1.12 : 1.0);
  const spriteSize = isBoss ? radius * 3.4 : radius * 3.08;
  const bob = isMoving
    ? Math.abs(Math.sin(walkPhase * 1.45)) * -3.5 * s
    : Math.sin(animTime * profile.bobSpeed) * profile.bobAmp * s;
  const hoverLift = profile.hover ? -3.2 * s + Math.sin(animTime * 4) * 1.8 * s : 0;
  const atkPulse = Math.max(0, Math.min(1, attackAnimTimer / 0.18));
  const dirX = Math.cos(facingAngle);
  const dirY = Math.sin(facingAngle);
  const lungeX = dirX * atkPulse * 6.0 * s;
  const lungeY = dirY * atkPulse * 6.0 * s;
  const cx = x + lungeX;
  const cy = y + bob + hoverLift + lungeY;

  ctx.save();
  if (invulnBlink) {
    ctx.globalAlpha = 0.48;
  }

  // 1. Soft 2.5D Contact Shadow on Ground
  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(x, y + radius * 0.78, radius * 0.92, radius * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Active Phase Aura & Boss Phase 2 Surge Ring (beneath character sprite)
  const auraHex = bossPhase2 ? '#EF4444' : profile.auraColor || '#38BDF8';
  const auraPulse = 1 + Math.sin(animTime * (bossPhase2 ? 11 : 6)) * 0.1;
  const auraGrad = ctx.createRadialGradient(
    cx,
    cy + 2,
    radius * 0.25,
    cx,
    cy + 2,
    radius * 1.62 * auraPulse
  );
  auraGrad.addColorStop(0, `${auraHex}55`);
  auraGrad.addColorStop(0.65, `${auraHex}22`);
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + 2, radius * 1.62 * auraPulse, 0, Math.PI * 2);
  ctx.fill();

  if (isPlayer || isBoss) {
    ctx.strokeStyle = bossPhase2 ? '#EF4444' : auraHex;
    ctx.lineWidth = isBoss ? 2.2 : 1.6;
    ctx.globalAlpha = (invulnBlink ? 0.35 : 0.72) * (0.75 + Math.sin(animTime * 5) * 0.25);
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.7, radius * 1.15, radius * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = invulnBlink ? 0.48 : 1;
  }

  // 3. Subtle Non-Obscuring Equipped Accessory Shimmer (Armor cloak behind fighter)
  const armorAcc = equippedAccessories.find((a) => a.slot === 'armor');
  if (isPlayer && armorAcc) {
    ctx.save();
    ctx.strokeStyle = armorAcc.accentColor;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.28, Math.PI * 0.72, Math.PI * 2.28);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Shaded Chibi PNG / SVG Sprite via ctx.drawImage()
  const candidates = getCharacterSpriteCandidates(profile.charId, profile, isBoss);
  const spriteImg = getSpriteImage(`char:${profile.charId}:${isBoss ? 'B' : 'H'}`, candidates);

  const strideTilt = isMoving ? Math.sin(walkPhase * 1.45) * 0.08 : 0;
  const breathScaleY = isMoving
    ? 1 + Math.sin(walkPhase * 2.9) * 0.05
    : 1 + Math.sin(animTime * 3.5) * 0.025 + atkPulse * 0.09;
  const breathScaleX = 2 - breathScaleY;
  const flipX = dirX < -0.25 ? -1 : 1;

  ctx.save();
  ctx.translate(cx, cy - radius * 0.14);
  ctx.rotate(strideTilt);
  ctx.scale(flipX * breathScaleX, breathScaleY);

  if (spriteImg) {
    ctx.drawImage(
      spriteImg,
      -spriteSize / 2,
      -spriteSize / 2,
      spriteSize,
      spriteSize
    );
  } else {
    // Ultra-brief placeholder until local SVG decodes (<1 frame)
    ctx.fillStyle = profile.primaryColor;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hitFlashTimer > 0) {
    ctx.globalAlpha = Math.min(0.65, hitFlashTimer * 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Non-Obscuring Orbiting Accessories (Never cover face!)
  if (isPlayer && equippedAccessories.length > 0) {
    for (const acc of equippedAccessories) {
      if (acc.slot === 'ring') {
        const orbAng = animTime * 3.2;
        const ox = cx + Math.cos(orbAng) * (radius * 1.38);
        const oy = cy + Math.sin(orbAng) * (radius * 0.55);
        ctx.fillStyle = acc.accentColor;
        ctx.beginPath();
        ctx.arc(ox, oy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (acc.slot === 'amulet') {
        const ax = cx + radius * 1.22;
        const ay = cy - radius * 0.35 + Math.sin(animTime * 4.5) * 3;
        ctx.fillStyle = acc.accentColor;
        ctx.beginPath();
        ctx.moveTo(ax, ay - 4.5);
        ctx.lineTo(ax + 4, ay);
        ctx.lineTo(ax, ay + 4.5);
        ctx.lineTo(ax - 4, ay);
        ctx.closePath();
        ctx.fill();
      } else if (acc.slot === 'helm') {
        // Floating halo/crest badge safely above head
        const hx = cx;
        const hy = cy - spriteSize * 0.54;
        ctx.strokeStyle = acc.accentColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 7, 2.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // 6. Protective Shield Bubble
  if (isPlayer && shieldCharges > 0) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy - 2, radius * 1.46, animTime * 2, animTime * 2 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 7. Clean Floating Level Label & Compact HP Bar Above Sprite
  const barTopY = cy - spriteSize * 0.52 - 12;
  const bw = isBoss ? 52 : 34;
  const bh = isBoss ? 5 : 4;

  ctx.font = isBoss ? '900 10px system-ui, sans-serif' : '800 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#020617';
  ctx.strokeText(levelLabel, cx, barTopY - 3);
  ctx.fillStyle = isPlayer ? '#86EFAC' : isBoss ? '#FCA5A5' : '#E2E8F0';
  ctx.fillText(levelLabel, cx, barTopY - 3);

  ctx.fillStyle = '#020617';
  drawRoundedRectPath(ctx, cx - bw / 2 - 1, barTopY, bw + 2, bh + 2, 3);
  ctx.fill();
  const clampedHp = Math.max(0, Math.min(1, hpPct));
  ctx.fillStyle = isPlayer ? '#22C55E' : isBoss ? '#F97316' : '#EF4444';
  if (clampedHp > 0) {
    drawRoundedRectPath(ctx, cx - bw / 2, barTopY + 1, Math.max(2, bw * clampedHp), bh, 2);
    ctx.fill();
  }

  ctx.restore();
}

export interface DrawMiniPetOptions {
  pet: MiniPetDef;
  x: number;
  y: number;
  animTime: number;
  castFlashTimer: number;
  shockwaveProgress: number; // 0..1 when expanding shockwave, <= 0 otherwise
  shockwaveColor?: string;
}

export function drawMiniPet(
  ctx: CanvasRenderingContext2D,
  opts: DrawMiniPetOptions
): void {
  const { pet, x, y, animTime, castFlashTimer, shockwaveProgress, shockwaveColor } = opts;

  // Optional active shockwave / heal pulse ring centered on pet
  if (shockwaveProgress > 0 && shockwaveProgress < 1) {
    ctx.save();
    ctx.globalAlpha = (1 - shockwaveProgress) * 0.72;
    ctx.strokeStyle = shockwaveColor || pet.accentColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(x, y, 16 + shockwaveProgress * 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const floatY = y + Math.sin(animTime * 4.8) * 3.2;
  const img = getSpriteImage(`pet:${pet.id}`, [pet.spritePath]);
  const size = 28;

  ctx.save();
  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 9.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pet aura pulse
  const auraR = castFlashTimer > 0 ? 19 : 14;
  const grad = ctx.createRadialGradient(x, floatY, 2, x, floatY, auraR);
  grad.addColorStop(0, `${pet.accentColor}77`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, floatY, auraR, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, floatY);
  const scalePop = castFlashTimer > 0 ? 1 + castFlashTimer * 0.7 : 1;
  ctx.scale(scalePop, scalePop);

  if (img) {
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
  } else {
    ctx.fillStyle = pet.accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawAnimeProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  radius: number,
  style: ProjectileVisualStyle,
  color: string,
  coreColor: string,
  animTime: number
): void {
  const ang = Math.atan2(vy, vx);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);

  if (style === 'sword_crescent') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-4, 0, radius * 2.1, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-2, 0, radius * 1.9, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();
  } else if (style === 'rasengan_kunai') {
    const r = radius * 1.35;
    ctx.fillStyle = `${color}55`;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, animTime * 14, animTime * 14 + Math.PI * 1.4);
    ctx.stroke();
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'lightning_spear') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-6, -4);
    ctx.lineTo(0, 3);
    ctx.lineTo(10, 0);
    ctx.stroke();
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (style === 'haki_fist') {
    ctx.strokeStyle = `${color}88`;
    ctx.lineWidth = radius * 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(2, 0, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'flame_arc') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(radius * 1.8, 0);
    ctx.quadraticCurveTo(0, -radius * 1.3, -radius * 2.2, 0);
    ctx.quadraticCurveTo(0, radius * 1.3, radius * 1.8, 0);
    ctx.fill();
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(radius * 0.3, 0, radius * 0.65, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'shadow_dagger') {
    ctx.fillStyle = color;
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(radius * 2.1, 0);
    ctx.lineTo(-radius * 1.5, -radius * 0.85);
    ctx.lineTo(-radius * 0.8, 0);
    ctx.lineTo(-radius * 1.5, radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const beamTail = style === 'ki_beam' ? 16 : 6;
    ctx.strokeStyle = color;
    ctx.lineWidth = radius * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-beamTail, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(1, 0, radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawAttackTelegraph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetX: number,
  targetY: number,
  pattern: EnemyTelegraphPattern,
  color: string,
  progress: number,
  aoePoints: Array<{ x: number; y: number; r: number }>,
  isBoss: boolean,
  phase2: boolean
): void {
  ctx.save();
  if (pattern === 'dash_strike' || pattern === 'beam_line') {
    ctx.beginPath();
    ctx.setLineDash([7, 5]);
    ctx.moveTo(x, y);
    ctx.lineTo(targetX, targetY);
    ctx.lineWidth = pattern === 'beam_line' ? (isBoss ? 18 : 10) : isBoss ? 24 : 12;
    ctx.strokeStyle = `${color}44`;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else if (pattern === 'aoe_blast') {
    for (const z of aoePoints) {
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
      ctx.fillStyle = `${color}22`;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r * progress, 0, Math.PI * 2);
      ctx.fillStyle = `${color}4D`;
      ctx.fill();
    }
  } else if (pattern === 'radial_orbs' || pattern === 'slash_fan') {
    const count = pattern === 'slash_fan' ? (phase2 ? 7 : 5) : phase2 ? 12 : 8;
    const baseAng = Math.atan2(targetY - y, targetX - x);
    ctx.strokeStyle = `${color}88`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    for (let k = 0; k < count; k++) {
      const a =
        pattern === 'slash_fan'
          ? baseAng + (k - (count - 1) / 2) * 0.22
          : baseAng + (Math.PI * 2 * k) / count;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 185, y + Math.sin(a) * 185);
      ctx.stroke();
    }
  }
  ctx.restore();
}
