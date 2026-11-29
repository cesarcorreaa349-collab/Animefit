import type { AnimeAccessoryDef } from '../types/animefit';
import type {
  ArenaBiomeTheme,
  ArenaObstacle,
  ChibiVisualProfile,
  EnemyTelegraphPattern,
  ProjectileVisualStyle,
} from '../data/roomVisualCatalog';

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
    // Konoha spiral + stem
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
    // Z emblem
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
    // Straw-hat / Marine anchor-skull glyph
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
    // Wisteria diamond ward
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
    // Uchiha fan / Monarch crest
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
  portalOpen: boolean
): void {
  const innerX = wallPad;
  const innerY = wallPad + 22;
  const innerW = width - wallPad * 2;
  const innerH = height - wallPad * 2 - 22;

  // 1. Exterior Anime Atmosphere Backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (biome.backdropType === 'konoha_cliff') {
    skyGrad.addColorStop(0, '#5B7C5E');
    skyGrad.addColorStop(0.35, '#2E4332');
    skyGrad.addColorStop(1, '#1A241C');
  } else if (biome.backdropType === 'city_cranes') {
    skyGrad.addColorStop(0, '#4B6584');
    skyGrad.addColorStop(0.35, '#2D3A4A');
    skyGrad.addColorStop(1, '#1A1F29');
  } else if (biome.backdropType === 'ocean_ships') {
    skyGrad.addColorStop(0, '#0E7490');
    skyGrad.addColorStop(0.4, '#155E75');
    skyGrad.addColorStop(1, '#082F49');
  } else if (biome.backdropType === 'wisteria_night') {
    skyGrad.addColorStop(0, '#3B1D5E');
    skyGrad.addColorStop(0.4, '#24123D');
    skyGrad.addColorStop(1, '#120820');
  } else {
    skyGrad.addColorStop(0, '#1E293B');
    skyGrad.addColorStop(0.4, '#0F172A');
    skyGrad.addColorStop(1, '#050811');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Backdrop subtle silhouettes
  ctx.save();
  if (biome.backdropType === 'konoha_cliff') {
    // Hokage rock cliff silhouette at very top + lush canopy sides
    ctx.fillStyle = 'rgba(130, 110, 88, 0.35)';
    ctx.fillRect(wallPad, 0, innerW, wallPad + 16);
    ctx.fillStyle = 'rgba(34, 84, 48, 0.55)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(wallPad + i * 75, 16, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome.backdropType === 'ocean_ships') {
    // Ocean wave ripples outside walls
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.lineWidth = 2;
    for (let wy = 40; wy < height; wy += 48) {
      const shift = Math.sin(animTime * 2 + wy) * 6;
      ctx.beginPath();
      ctx.moveTo(4, wy + shift);
      ctx.lineTo(wallPad - 6, wy + shift);
      ctx.moveTo(width - wallPad + 6, wy - shift);
      ctx.lineTo(width - 4, wy - shift);
      ctx.stroke();
    }
  } else if (biome.backdropType === 'wisteria_night') {
    // Glowing wisteria petals floating outside wall
    for (let i = 0; i < 12; i++) {
      const px = (i * 41 + animTime * 14) % width;
      const py = (i * 53 + animTime * 9) % height;
      ctx.fillStyle = 'rgba(232, 121, 249, 0.32)';
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Arena Stone Floor & Cobblestone Grid
  ctx.save();
  ctx.fillStyle = biome.floorBase;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  const tileSize = 46;
  const cols = Math.ceil(innerW / tileSize);
  const rows = Math.ceil(innerH / tileSize);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = innerX + c * tileSize;
      const ty = innerY + r * tileSize;
      const tw = Math.min(tileSize, innerX + innerW - tx);
      const th = Math.min(tileSize, innerY + innerH - ty);
      if ((r + c) % 2 === 1) {
        ctx.fillStyle = biome.floorAlt;
        ctx.fillRect(tx, ty, tw, th);
      }
      ctx.strokeStyle = biome.tileCrack;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tx + 0.5, ty + 0.5, tw - 1, th - 1);
      // Subtle bevel highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(tx + 2, ty + th - 2);
      ctx.lineTo(tx + 2, ty + 2);
      ctx.lineTo(tx + tw - 2, ty + 2);
      ctx.stroke();
    }
  }

  // Central carved clan emblem on the floor
  drawClanEmblem(
    ctx,
    width / 2,
    innerY + innerH * 0.48,
    56,
    biome.emblemType,
    'rgba(15, 23, 42, 0.34)'
  );
  ctx.restore();

  // 3. 2.5D Extruded Stone Walls + Corner Clan Emblems
  ctx.save();
  // Top back wall face (gives 2.5D depth like the screenshots!)
  ctx.fillStyle = biome.wallSide;
  ctx.fillRect(innerX - 6, innerY - 28, innerW + 12, 28);
  // Wall top ledge
  ctx.fillStyle = biome.wallTop;
  ctx.fillRect(innerX - 10, innerY - 34, innerW + 20, 8);
  // Left & Right side parapet ledges
  ctx.fillRect(innerX - 10, innerY - 28, 10, innerH + 34);
  ctx.fillRect(innerX + innerW, innerY - 28, 10, innerH + 34);
  // Bottom parapet ledge
  ctx.fillRect(innerX - 10, innerY + innerH, innerW + 20, 12);

  // Wall carved emblems flanking top portal
  drawClanEmblem(
    ctx,
    innerX + 54,
    innerY - 14,
    11,
    biome.emblemType,
    'rgba(15, 23, 42, 0.55)'
  );
  drawClanEmblem(
    ctx,
    innerX + innerW - 54,
    innerY - 14,
    11,
    biome.emblemType,
    'rgba(15, 23, 42, 0.55)'
  );

  // Crisp wall inner trim
  ctx.strokeStyle = biome.wallTrim;
  ctx.lineWidth = 2;
  ctx.strokeRect(innerX, innerY, innerW, innerH);
  ctx.restore();

  // 4. Thematic Top Exit Gate / Portal
  const gateX = width / 2;
  const gateY = innerY - 4;
  ctx.save();
  const pulse = 0.78 + Math.sin(animTime * 5) * 0.22;

  // Floor light spill when portal open
  if (portalOpen) {
    const spill = ctx.createRadialGradient(gateX, gateY + 12, 4, gateX, gateY + 18, 62);
    spill.addColorStop(0, `${biome.portalGlow}AA`);
    spill.addColorStop(0.5, `${biome.portalColor}44`);
    spill.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.arc(gateX, gateY + 18, 62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gate doorway
  ctx.fillStyle = portalOpen ? biome.portalColor : '#1E293B';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(gateX - 28, gateY - 28, 56, 32, [6, 6, 0, 0]);
  ctx.fill();
  ctx.stroke();

  if (portalOpen) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.55 * pulse})`;
    ctx.fillRect(gateX - 5, gateY - 26, 10, 28);
  }

  // Gate frame / Torii crossbeam
  if (biome.gateStyle === 'torii' || biome.gateStyle === 'shoji_demon') {
    ctx.fillStyle = biome.gateStyle === 'torii' ? '#B45309' : '#9F1239';
    ctx.fillRect(gateX - 36, gateY - 34, 72, 7);
    ctx.fillRect(gateX - 30, gateY - 27, 7, 30);
    ctx.fillRect(gateX + 23, gateY - 27, 7, 30);
  } else if (biome.gateStyle === 'marine_fort') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(gateX - 34, gateY - 34, 14, 36);
    ctx.fillRect(gateX + 20, gateY - 34, 14, 36);
  } else {
    ctx.strokeStyle = biome.portalGlow;
    ctx.lineWidth = 2;
    ctx.strokeRect(gateX - 28, gateY - 28, 56, 32);
  }

  ctx.fillStyle = portalOpen ? '#FEF08A' : '#CBD5E1';
  ctx.font = '900 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(portalOpen ? 'PORTAL ABIERTO ▲' : 'SALA SELLADA', gateX, gateY - 38);
  ctx.restore();

  // 5. Rotating Wave Obstacles (`stone`, `water`, `lava`)
  for (const obs of obstacles) {
    ctx.save();
    if (obs.kind === 'stone') {
      // Cast shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.roundRect(obs.x + 3, obs.y + 5, obs.w, obs.h, 7);
      ctx.fill();

      // Solid stone block with 3D top face
      ctx.fillStyle = biome.wallSide;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 7);
      ctx.fill();

      ctx.fillStyle = biome.wallTop;
      ctx.beginPath();
      ctx.roundRect(obs.x + 2, obs.y + 2, obs.w - 4, Math.max(10, obs.h - 10), 5);
      ctx.fill();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 7);
      ctx.stroke();

      // Cracks on stone
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(obs.x + obs.w * 0.25, obs.y + 6);
      ctx.lineTo(obs.x + obs.w * 0.52, obs.y + obs.h * 0.48);
      ctx.lineTo(obs.x + obs.w * 0.72, obs.y + obs.h * 0.36);
      ctx.stroke();
    } else if (obs.kind === 'water') {
      // Shallow shimmering anime water pool
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 12);
      ctx.fill();

      const wGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
      wGrad.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
      wGrad.addColorStop(1, 'rgba(14, 116, 144, 0.88)');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6, 10);
      ctx.fill();

      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 12);
      ctx.stroke();

      // Animated ripples
      const ripple = (animTime * 1.4) % 1;
      ctx.strokeStyle = `rgba(224, 242, 254, ${0.75 * (1 - ripple)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(
        obs.x + obs.w * 0.5,
        obs.y + obs.h * 0.5,
        (obs.w * 0.32) * (0.35 + ripple * 0.65),
        (obs.h * 0.28) * (0.35 + ripple * 0.65),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    } else if (obs.kind === 'lava') {
      // Glowing molten lava hazard pit
      const glow = 0.75 + Math.sin(animTime * 6 + obs.x) * 0.25;
      ctx.fillStyle = '#7C2D12';
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 10);
      ctx.fill();

      const lGrad = ctx.createRadialGradient(
        obs.x + obs.w / 2,
        obs.y + obs.h / 2,
        4,
        obs.x + obs.w / 2,
        obs.y + obs.h / 2,
        Math.max(obs.w, obs.h) * 0.65
      );
      lGrad.addColorStop(0, '#FEF08A');
      lGrad.addColorStop(0.45, '#F97316');
      lGrad.addColorStop(1, '#DC2626');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6, 8);
      ctx.fill();

      ctx.strokeStyle = `rgba(254, 240, 138, ${glow})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 10);
      ctx.stroke();

      // Lava magma cracks & bubble sparks
      ctx.fillStyle = '#FEF9C3';
      const bx = obs.x + obs.w * (0.3 + 0.4 * ((Math.sin(animTime * 2 + obs.y) + 1) / 2));
      const by = obs.y + obs.h * (0.3 + 0.4 * ((Math.cos(animTime * 2.3 + obs.x) + 1) / 2));
      ctx.beginPath();
      ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
      ctx.fill();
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
    bossPhase2,
    animTime,
    walkPhase,
    isMoving,
    attackAnimTimer,
    hitFlashTimer,
    equippedAccessories = [],
    invulnBlink = false,
    shieldCharges = 0,
  } = opts;

  const s = radius / 17; // Normal player = 1.0, Boss ~ 1.85
  const bob = isMoving
    ? Math.abs(Math.sin(walkPhase * 1.4)) * -3.2 * s
    : Math.sin(animTime * profile.bobSpeed) * profile.bobAmp * s;
  const hoverLift = profile.hover ? -3.5 * s + Math.sin(animTime * 4) * 2 * s : 0;
  const dy = y + bob + hoverLift;
  const dirX = Math.cos(facingAngle);
  const dirY = Math.sin(facingAngle);
  const atkPulse = Math.max(0, Math.min(1, attackAnimTimer / 0.18));
  const lungeX = dirX * atkPulse * 5 * s;
  const lungeY = dirY * atkPulse * 5 * s;
  const cx = x + lungeX;
  const cy = dy + lungeY;

  ctx.save();

  // 1. Ground Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14 * s, 14 * s, 6.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Ground Anime Aura Flames / Ring (for player, super bosses, or phase2)
  const auraColor = bossPhase2 ? '#EF4444' : profile.trimColor || profile.auraColor;
  if (isPlayer || isBoss) {
    ctx.save();
    const auraPulse = 1 + Math.sin(animTime * 8) * 0.1;
    const auraGrad = ctx.createRadialGradient(
      cx,
      cy + 4 * s,
      4 * s,
      cx,
      cy + 4 * s,
      24 * s * auraPulse
    );
    auraGrad.addColorStop(0, `${auraColor}66`);
    auraGrad.addColorStop(0.6, `${auraColor}28`);
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, cy + 4 * s, 24 * s * auraPulse, 0, Math.PI * 2);
    ctx.fill();

    // Jagged anime flame wisps around feet
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 1.6 * s;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + animTime * 2.2;
      const r1 = 13 * s;
      const r2 = (18 + Math.sin(animTime * 11 + i) * 3) * s;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + 4 * s + Math.sin(a) * r1 * 0.6);
      ctx.lineTo(cx + Math.cos(a) * r2, cy - 3 * s + Math.sin(a) * r2 * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Blink alpha if player invulnerable
  if (invulnBlink) {
    ctx.globalAlpha = 0.52;
  }

  // 3. Back Gear (Cape, Cell Wings, Truth-Seeking Orbs, Nika Cloud, Swords, Scroll)
  if (profile.backGear === 'orbs_truth') {
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI + (Math.PI * i) / 5 + Math.sin(animTime * 2 + i) * 0.08;
      const ox = cx + Math.cos(ang) * 20 * s;
      const oy = cy - 6 * s + Math.sin(ang) * 18 * s;
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.arc(ox, oy, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.backGear === 'wings_cell') {
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8 * s;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 4 * s, cy - 2 * s);
      ctx.quadraticCurveTo(cx + side * 22 * s, cy - 4 * s, cx + side * 16 * s, cy + 12 * s);
      ctx.lineTo(cx + side * 5 * s, cy + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.backGear === 'nika_cloud') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5 * s;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.85 + (Math.PI * 1.3 * i) / 6;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(a) * 15 * s,
        cy - 2 * s + Math.sin(a) * 12 * s,
        4.6 * s,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    }
  } else if (
    profile.backGear === 'cape' ||
    equippedAccessories.some((a) => a.slot === 'armor')
  ) {
    const capeColor =
      equippedAccessories.find((a) => a.slot === 'armor')?.accentColor ||
      profile.secondaryColor;
    ctx.fillStyle = capeColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6 * s;
    const flutter = Math.sin(animTime * 9) * 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, cy - 2 * s);
    ctx.lineTo(cx + 8 * s, cy - 2 * s);
    ctx.lineTo(cx + 11 * s + flutter, cy + 12 * s);
    ctx.lineTo(cx - 11 * s + flutter, cy + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.backGear === 'katana_3' || profile.backGear === 'sword' || profile.backGear === 'dual_swords') {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 10 * s, cy - 11 * s);
    ctx.lineTo(cx + 10 * s, cy + 7 * s);
    if (profile.backGear !== 'sword') {
      ctx.moveTo(cx + 10 * s, cy - 11 * s);
      ctx.lineTo(cx - 10 * s, cy + 7 * s);
    }
    ctx.stroke();
  } else if (profile.backGear === 'scroll') {
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.roundRect(cx - 11 * s, cy + 2 * s, 22 * s, 6 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Feet & Legs (with walk cycle step bob!)
  const leftStep = isMoving ? Math.sin(walkPhase) * 3.5 * s : 0;
  const rightStep = isMoving ? -Math.sin(walkPhase) * 3.5 * s : 0;
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.ellipse(cx - 4.5 * s, cy + 11 * s + leftStep, 3.6 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 4.5 * s, cy + 11 * s + rightStep, 3.6 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 5. Chibi Torso / Outfit
  ctx.save();
  ctx.fillStyle = profile.primaryColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.roundRect(cx - 8.5 * s, cy - 2 * s, 17 * s, 12.5 * s, 5 * s);
  ctx.fill();
  ctx.stroke();

  // Outfit pattern accents
  if (profile.outfitStyle === 'haori_checker') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cx - 7 * s, cy, 4.5 * s, 4.5 * s);
    ctx.fillRect(cx + 2 * s, cy, 4.5 * s, 4.5 * s);
    ctx.fillRect(cx - 2.5 * s, cy + 4.5 * s, 4.5 * s, 4.5 * s);
  } else if (profile.outfitStyle === 'akatsuki_cloak') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(cx - 4 * s, cy + 4 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 4 * s, cy + 6 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (profile.outfitStyle === 'saiyan_armor') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(cx - 7 * s, cy - 1 * s, 14 * s, 5 * s);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - 8.5 * s, cy - 2 * s, 4 * s, 3 * s);
    ctx.fillRect(cx + 4.5 * s, cy - 2 * s, 4 * s, 3 * s);
  } else {
    // Belt / collar trim
    ctx.fillStyle = profile.secondaryColor;
    ctx.fillRect(cx - 8 * s, cy + 5.5 * s, 16 * s, 2.8 * s);
  }

  // Subtle Amulet chest gem if equipped
  const amulet = equippedAccessories.find((a) => a.slot === 'amulet');
  if (amulet) {
    ctx.fillStyle = amulet.accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy + 2.5 * s, 2.7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1 * s;
    ctx.stroke();
  }
  ctx.restore();

  // 6. Hands & Weapon (animate outward on attack!)
  const handOffset = atkPulse * 6 * s;
  const handSide = dirX >= 0 ? 1 : -1;
  ctx.fillStyle = profile.skinColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.arc(cx - 10 * s, cy + 3 * s, 3 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(
    cx + 10 * s + dirX * handOffset,
    cy + 3 * s + dirY * handOffset,
    3.2 * s,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.stroke();

  if (profile.handItem === 'katana') {
    const bladeAng = facingAngle + (atkPulse > 0 ? Math.sin(atkPulse * Math.PI) * 1.1 : -0.4);
    const hx = cx + handSide * 10 * s;
    const hy = cy + 2 * s;
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(bladeAng) * 18 * s, hy + Math.sin(bladeAng) * 18 * s);
    ctx.stroke();
  } else if (profile.handItem === 'staff') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 10 * s, cy + 12 * s);
    ctx.lineTo(cx + 12 * s, cy - 18 * s);
    ctx.stroke();
  } else if (profile.handItem === 'aura_fist' && atkPulse > 0) {
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.arc(
      cx + dirX * (13 + handOffset) * s,
      cy + dirY * (13 + handOffset) * s,
      5 * s,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // 7. Chibi Head (Large expressive proportion matching screenshots!)
  const headR = 10.5 * s;
  const headY = cy - 9.5 * s;
  ctx.fillStyle = profile.skinColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.9 * s;
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes / Facial Marks (always crisp and readable)
  if (profile.headgear === 'blindfold') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cx - headR * 0.9, headY - 3 * s, headR * 1.8, 5.5 * s);
  } else {
    const eyeY = headY + 1.2 * s;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(cx - 3.6 * s, eyeY, 1.5 * s, 2.1 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 3.6 * s, eyeY, 1.5 * s, 2.1 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye glint
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 4.1 * s, eyeY - 1 * s, 1 * s, 1 * s);
    ctx.fillRect(cx + 3.1 * s, eyeY - 1 * s, 1 * s, 1 * s);

    if (profile.facialMark === 'whiskers') {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 8 * s, eyeY + 1.5 * s);
      ctx.lineTo(cx - 5.5 * s, eyeY + 2 * s);
      ctx.moveTo(cx + 8 * s, eyeY + 1.5 * s);
      ctx.lineTo(cx + 5.5 * s, eyeY + 2 * s);
      ctx.stroke();
    } else if (profile.facialMark === 'visor') {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(cx, headY + 2.2 * s, headR * 0.85, 0.15, Math.PI - 0.15);
      ctx.fill();
    }
  }

  // 8. Iconic Anime Hair Silhouette
  ctx.save();
  ctx.fillStyle = profile.hairColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6 * s;

  if (profile.hairStyle === 'spiky_saiyan' || profile.hairStyle === 'spiky_naruto') {
    ctx.beginPath();
    ctx.moveTo(cx - 10 * s, headY - 1 * s);
    ctx.lineTo(cx - 14 * s, headY - 8 * s);
    ctx.lineTo(cx - 7 * s, headY - 8 * s);
    ctx.lineTo(cx - 8 * s, headY - 17 * s);
    ctx.lineTo(cx - 1 * s, headY - 11 * s);
    ctx.lineTo(cx + 2 * s, headY - 18 * s);
    ctx.lineTo(cx + 6 * s, headY - 10 * s);
    ctx.lineTo(cx + 13 * s, headY - 12 * s);
    ctx.lineTo(cx + 10 * s, headY - 2 * s);
    ctx.arc(cx, headY - 1 * s, 10 * s, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'kakashi_slant') {
    ctx.beginPath();
    ctx.moveTo(cx - 10 * s, headY - 2 * s);
    ctx.lineTo(cx - 13 * s, headY - 14 * s);
    ctx.lineTo(cx - 3 * s, headY - 13 * s);
    ctx.lineTo(cx + 4 * s, headY - 19 * s);
    ctx.lineTo(cx + 9 * s, headY - 11 * s);
    ctx.lineTo(cx + 13 * s, headY - 13 * s);
    ctx.lineTo(cx + 10 * s, headY - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'cell_crown') {
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.moveTo(cx - 9 * s, headY - 3 * s);
    ctx.lineTo(cx - 12 * s, headY - 20 * s);
    ctx.lineTo(cx - 3 * s, headY - 11 * s);
    ctx.lineTo(cx + 3 * s, headY - 11 * s);
    ctx.lineTo(cx + 12 * s, headY - 20 * s);
    ctx.lineTo(cx + 9 * s, headY - 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'madara_mane' || profile.hairStyle === 'long_wild') {
    ctx.beginPath();
    ctx.arc(cx, headY - 3 * s, 12.5 * s, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(cx + 12 * s, headY + 9 * s);
    ctx.lineTo(cx - 12 * s, headY + 9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'cloud_nika') {
    ctx.fillStyle = '#F8FAFC';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + (Math.PI * i) / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 9 * s, headY - 4 * s + Math.sin(a) * 8 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.hairStyle === 'moss_crop' || profile.hairStyle === 'short_crop' || profile.hairStyle === 'bob_cut' || profile.hairStyle === 'sanji_swoop') {
    ctx.beginPath();
    ctx.arc(cx, headY - 2.2 * s, 10.6 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 9. Headgear + Equipped Helm Accessory
  const equippedHelm = equippedAccessories.find((a) => a.slot === 'helm');
  const activeHeadgear =
    equippedHelm?.visualShape === 'straw_hat'
      ? 'straw_hat'
      : profile.headgear;

  if (activeHeadgear === 'straw_hat') {
    ctx.save();
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.ellipse(cx, headY - 6 * s, 15 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, headY - 7 * s, 8.2 * s, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(cx - 8 * s, headY - 9 * s, 16 * s, 2.4 * s);
    ctx.restore();
  } else if (activeHeadgear === 'headband' || equippedHelm) {
    ctx.save();
    ctx.fillStyle = equippedHelm?.accentColor || '#1E293B';
    ctx.fillRect(cx - 10 * s, headY - 6.5 * s, 20 * s, 3.6 * s);
    ctx.fillStyle = equippedHelm?.secondaryColor || '#CBD5E1';
    ctx.fillRect(cx - 4 * s, headY - 6 * s, 8 * s, 2.8 * s);
    ctx.restore();
  } else if (activeHeadgear === 'horns') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4 * s;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 6 * s, headY - 7 * s);
      ctx.quadraticCurveTo(cx + side * 16 * s, headY - 12 * s, cx + side * 12 * s, headY - 19 * s);
      ctx.lineTo(cx + side * 4 * s, headY - 10 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Orbiting Ring Accessory
  const ring = equippedAccessories.find((a) => a.slot === 'ring');
  if (ring) {
    const orbAng = animTime * 3.3;
    const ox = cx + Math.cos(orbAng) * 19 * s;
    const oy = cy - 4 * s + Math.sin(orbAng) * 11 * s;
    ctx.fillStyle = ring.accentColor;
    ctx.strokeStyle = ring.secondaryColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ox, oy, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Shield indicator around player
  if (shieldCharges > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy - 2 * s, 21 * s, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hit white flash overlay
  if (hitFlashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy - 4 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 10. Level & Compact HP Bar (drawn crisp above head, un-alpha'd)
  const barTopY = headY - headR - 14 * s;
  ctx.save();
  ctx.font = `900 ${isBoss ? 11 : 9.5}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3;
  ctx.strokeText(levelLabel, cx, barTopY - 3);
  ctx.fillStyle = isPlayer ? '#F8FAFC' : isBoss ? '#FDE047' : '#E2E8F0';
  ctx.fillText(levelLabel, cx, barTopY - 3);

  if (!isBoss) {
    const bw = isPlayer ? 32 : 28;
    const bh = isPlayer ? 4.5 : 3.8;
    ctx.fillStyle = '#020617';
    ctx.fillRect(cx - bw / 2 - 1, barTopY, bw + 2, bh + 2);
    ctx.fillStyle = isPlayer ? '#22C55E' : '#EF4444';
    ctx.fillRect(cx - bw / 2, barTopY + 1, bw * Math.max(0, Math.min(1, hpPct)), bh);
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
    // Glowing anime crescent slash arc (Zoro / Trunks / Ichigo)
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.5;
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
    // Spinning Rasengan spiral energy ball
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
    // Jagged electric bolt spear (Kakashi / Zenitsu / Killua)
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
    // Extending Haki/Gear5 fist punch!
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
    // Fiery flame streak (Sanji / Ace / Rengoku)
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
    // Dark sleek kunai/shadow blade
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
    // ki_beam or meteor_orb
    const beamTail = style === 'ki_beam' ? 14 : 6;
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
