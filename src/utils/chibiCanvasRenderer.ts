import type { AnimeAccessoryDef } from '../types/animefit';
import type {
  ArenaBiomeTheme,
  ArenaObstacle,
  ChibiVisualProfile,
  EnemyTelegraphPattern,
  ProjectileVisualStyle,
} from '../data/roomVisualCatalog';

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function make3DSphereGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  baseHex: string
): CanvasGradient {
  const grad = ctx.createRadialGradient(
    x - r * 0.32,
    y - r * 0.35,
    r * 0.1,
    x,
    y,
    r * 1.05
  );
  grad.addColorStop(0, adjustHex(baseHex, 42));
  grad.addColorStop(0.55, baseHex);
  grad.addColorStop(1, adjustHex(baseHex, -46));
  return grad;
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
  portalOpen: boolean
): void {
  const innerX = wallPad;
  const innerY = wallPad + 22;
  const innerW = width - wallPad * 2;
  const innerH = height - wallPad * 2 - 22;

  // 1. Exterior 3D Anime Atmosphere Backdrop (matching Wastelands / Konoha / Ocean / Wisteria)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (biome.backdropType === 'konoha_cliff') {
    skyGrad.addColorStop(0, '#658A63');
    skyGrad.addColorStop(0.32, '#344B37');
    skyGrad.addColorStop(1, '#1A241C');
  } else if (biome.backdropType === 'city_cranes') {
    skyGrad.addColorStop(0, '#C89B6E');
    skyGrad.addColorStop(0.28, '#9A6F49');
    skyGrad.addColorStop(1, '#4B3623');
  } else if (biome.backdropType === 'ocean_ships') {
    skyGrad.addColorStop(0, '#0E7490');
    skyGrad.addColorStop(0.4, '#155E75');
    skyGrad.addColorStop(1, '#082F49');
  } else if (biome.backdropType === 'wisteria_night') {
    skyGrad.addColorStop(0, '#44206E');
    skyGrad.addColorStop(0.4, '#24123D');
    skyGrad.addColorStop(1, '#120820');
  } else {
    skyGrad.addColorStop(0, '#273449');
    skyGrad.addColorStop(0.4, '#0F172A');
    skyGrad.addColorStop(1, '#050811');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  if (biome.backdropType === 'konoha_cliff') {
    ctx.fillStyle = 'rgba(136, 114, 92, 0.45)';
    ctx.fillRect(wallPad, 0, innerW, wallPad + 16);
    ctx.fillStyle = 'rgba(34, 84, 48, 0.65)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(wallPad + i * 75, 16, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome.backdropType === 'city_cranes') {
    // Distant Wastelands mesas & rocky spires like reference screenshot!
    ctx.fillStyle = 'rgba(124, 82, 48, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(68, 10);
    ctx.lineTo(116, 24);
    ctx.lineTo(180, 6);
    ctx.lineTo(240, 26);
    ctx.lineTo(310, 8);
    ctx.lineTo(370, 22);
    ctx.lineTo(width, 12);
    ctx.lineTo(width, 44);
    ctx.lineTo(0, 44);
    ctx.closePath();
    ctx.fill();
  } else if (biome.backdropType === 'ocean_ships') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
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
    for (let i = 0; i < 14; i++) {
      const px = (i * 41 + animTime * 14) % width;
      const py = (i * 53 + animTime * 9) % height;
      ctx.fillStyle = 'rgba(232, 121, 249, 0.35)';
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Sculpted 3D Cobblestone Arena Floor
  ctx.save();
  ctx.fillStyle = biome.floorBase;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  const tileSize = 46;
  const cols = Math.ceil(innerW / tileSize);
  const rows = Math.ceil(innerH / tileSize);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const stagger = r % 2 === 1 ? 14 : 0;
      const tx = innerX + c * tileSize - (c > 0 ? stagger * 0.25 : 0);
      const ty = innerY + r * tileSize;
      const tw = Math.min(tileSize, innerX + innerW - tx);
      const th = Math.min(tileSize, innerY + innerH - ty);
      if (tw <= 2 || th <= 2) continue;

      const tileTone = (r * 3 + c * 5) % 3 === 0 ? biome.floorAlt : biome.floorBase;
      const tGrad = ctx.createLinearGradient(tx, ty, tx, ty + th);
      tGrad.addColorStop(0, adjustHex(tileTone, 10));
      tGrad.addColorStop(1, adjustHex(tileTone, -12));
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.roundRect(tx + 1.5, ty + 1.5, tw - 3, th - 3, 4);
      ctx.fill();

      // Top-left 3D stone bevel highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(tx + 3, ty + th - 4);
      ctx.lineTo(tx + 3, ty + 3);
      ctx.lineTo(tx + tw - 4, ty + 3);
      ctx.stroke();

      // Dark stone mortar seam
      ctx.strokeStyle = biome.tileCrack;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(tx + 0.5, ty + 0.5, tw - 1, th - 1);

      // Subtle organic crack on every few stones
      if ((r * 7 + c * 11) % 5 === 0) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx + tw * 0.28, ty + th * 0.35);
        ctx.lineTo(tx + tw * 0.52, ty + th * 0.55);
        ctx.lineTo(tx + tw * 0.72, ty + th * 0.45);
        ctx.stroke();
      }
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

  // Ambient Occlusion Shadow along inner walls (gives instant 3D recessed pit depth!)
  const topAo = ctx.createLinearGradient(0, innerY, 0, innerY + 28);
  topAo.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
  topAo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topAo;
  ctx.fillRect(innerX, innerY, innerW, 28);

  const leftAo = ctx.createLinearGradient(innerX, 0, innerX + 20, 0);
  leftAo.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
  leftAo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = leftAo;
  ctx.fillRect(innerX, innerY, 20, innerH);

  const rightAo = ctx.createLinearGradient(innerX + innerW - 20, 0, innerX + innerW, 0);
  rightAo.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rightAo.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = rightAo;
  ctx.fillRect(innerX + innerW - 20, innerY, 20, innerH);
  ctx.restore();

  // 3. 2.5D Extruded Segmented Stone Walls + Corner Clan Emblems
  ctx.save();
  // Top back wall face with brick seams
  const wallGrad = ctx.createLinearGradient(0, innerY - 30, 0, innerY);
  wallGrad.addColorStop(0, adjustHex(biome.wallSide, 14));
  wallGrad.addColorStop(1, adjustHex(biome.wallSide, -16));
  ctx.fillStyle = wallGrad;
  ctx.fillRect(innerX - 8, innerY - 30, innerW + 16, 30);

  // Brick blocks on wall face
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.2;
  for (let bx = innerX; bx < innerX + innerW; bx += 48) {
    ctx.strokeRect(bx, innerY - 30, Math.min(48, innerX + innerW - bx), 15);
    ctx.strokeRect(bx + 18, innerY - 15, Math.min(48, innerX + innerW - bx - 18), 15);
  }

  // Wall top ledge & side parapets with segmented capstones
  ctx.fillStyle = biome.wallTop;
  ctx.fillRect(innerX - 11, innerY - 36, innerW + 22, 9);
  ctx.fillRect(innerX - 11, innerY - 30, 11, innerH + 38);
  ctx.fillRect(innerX + innerW, innerY - 30, 11, innerH + 38);
  ctx.fillRect(innerX - 11, innerY + innerH, innerW + 22, 13);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
  for (let py = innerY - 24; py < innerY + innerH; py += 40) {
    ctx.strokeRect(innerX - 11, py, 11, 40);
    ctx.strokeRect(innerX + innerW, py, 11, 40);
  }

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

  ctx.strokeStyle = adjustHex(biome.wallTop, -55);
  ctx.lineWidth = 2;
  ctx.strokeRect(innerX, innerY, innerW, innerH);
  ctx.restore();

  // 4. Thematic Top Exit Archway / Gate (warm floor glow spill matching reference!)
  const gateX = width / 2;
  const gateY = innerY - 2;
  ctx.save();
  const pulse = 0.8 + Math.sin(animTime * 5) * 0.2;

  // Floor light spill (soft warm spill even before unlock, brighter when open!)
  const spillR = portalOpen ? 76 : 44;
  const spill = ctx.createRadialGradient(gateX, gateY + 10, 4, gateX, gateY + 18, spillR);
  spill.addColorStop(0, portalOpen ? `${biome.portalGlow}CC` : `${biome.portalColor}44`);
  spill.addColorStop(0.55, portalOpen ? `${biome.portalColor}55` : `${biome.portalColor}18`);
  spill.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.arc(gateX, gateY + 18, spillR, 0, Math.PI * 2);
  ctx.fill();

  // Arched stone portal doorway
  ctx.fillStyle = portalOpen ? biome.portalGlow : '#334155';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(gateX, gateY - 16, 22, Math.PI, 0);
  ctx.lineTo(gateX + 22, gateY);
  ctx.lineTo(gateX - 22, gateY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (portalOpen) {
    const innerPortalGrad = ctx.createLinearGradient(gateX, gateY - 36, gateX, gateY);
    innerPortalGrad.addColorStop(0, '#FFFFFF');
    innerPortalGrad.addColorStop(1, biome.portalColor);
    ctx.fillStyle = innerPortalGrad;
    ctx.globalAlpha = 0.85 * pulse;
    ctx.beginPath();
    ctx.arc(gateX, gateY - 15, 16, Math.PI, 0);
    ctx.lineTo(gateX + 16, gateY);
    ctx.lineTo(gateX - 16, gateY);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Stone arch frame / Torii crossbeam
  if (biome.gateStyle === 'torii' || biome.gateStyle === 'shoji_demon') {
    ctx.fillStyle = biome.gateStyle === 'torii' ? '#B45309' : '#9F1239';
    ctx.fillRect(gateX - 36, gateY - 38, 72, 7);
    ctx.fillRect(gateX - 28, gateY - 31, 6, 31);
    ctx.fillRect(gateX + 22, gateY - 31, 6, 31);
  } else {
    ctx.strokeStyle = adjustHex(biome.wallTop, 16);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(gateX, gateY - 16, 25, Math.PI, 0);
    ctx.lineTo(gateX + 25, gateY);
    ctx.moveTo(gateX - 25, gateY);
    ctx.lineTo(gateX - 25, gateY - 16);
    ctx.stroke();
  }

  ctx.fillStyle = portalOpen ? '#FEF08A' : '#E2E8F0';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.6;
  ctx.font = '900 9.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText(portalOpen ? 'PORTAL ABIERTO ▲' : 'SALA SELLADA', gateX, gateY - 41);
  ctx.fillText(portalOpen ? 'PORTAL ABIERTO ▲' : 'SALA SELLADA', gateX, gateY - 41);
  ctx.restore();

  // 5. High-Contrast 3D Obstacles (`stone`, `water`, `lava`)
  for (const obs of obstacles) {
    ctx.save();
    if (obs.kind === 'stone') {
      // Drop shadow onto floor tiles
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.roundRect(obs.x + 4, obs.y + 6, obs.w, obs.h, 8);
      ctx.fill();

      // Side cliff face of 3D boulder/pillar
      const sideGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
      sideGrad.addColorStop(0, biome.wallSide);
      sideGrad.addColorStop(1, adjustHex(biome.wallSide, -28));
      ctx.fillStyle = sideGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
      ctx.fill();

      // Elevated bevel top rock face
      const topGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.w, obs.y + obs.h);
      topGrad.addColorStop(0, adjustHex(biome.wallTop, 28));
      topGrad.addColorStop(1, adjustHex(biome.wallTop, -18));
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x + 3, obs.y + 2, obs.w - 6, Math.max(12, obs.h - 11), 6);
      ctx.fill();

      // Specular rim & dark outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(obs.x + 6, obs.y + 4);
      ctx.lineTo(obs.x + obs.w - 6, obs.y + 4);
      ctx.stroke();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
      ctx.stroke();

      // Carved fracture lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(obs.x + obs.w * 0.24, obs.y + 8);
      ctx.lineTo(obs.x + obs.w * 0.52, obs.y + obs.h * 0.46);
      ctx.lineTo(obs.x + obs.w * 0.74, obs.y + obs.h * 0.34);
      ctx.stroke();
    } else if (obs.kind === 'water') {
      // Recessed stone pool rim + deep translucent water + animated caustics
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.roundRect(obs.x - 2, obs.y - 2, obs.w + 4, obs.h + 4, 14);
      ctx.fill();

      const wGrad = ctx.createRadialGradient(
        obs.x + obs.w * 0.45,
        obs.y + obs.h * 0.4,
        4,
        obs.x + obs.w * 0.5,
        obs.y + obs.h * 0.5,
        Math.max(obs.w, obs.h) * 0.65
      );
      wGrad.addColorStop(0, '#7DD3FC');
      wGrad.addColorStop(0.5, '#0EA5E9');
      wGrad.addColorStop(1, '#0369A1');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x + 2, obs.y + 2, obs.w - 4, obs.h - 4, 11);
      ctx.fill();

      // Foam edge highlight
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2, 12);
      ctx.stroke();

      // Animated caustics & twin ripples
      for (let k = 0; k < 2; k++) {
        const ripple = (animTime * 1.15 + k * 0.5) % 1;
        ctx.strokeStyle = `rgba(240, 249, 255, ${0.72 * (1 - ripple)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          obs.x + obs.w * (k === 0 ? 0.42 : 0.64),
          obs.y + obs.h * (k === 0 ? 0.52 : 0.46),
          obs.w * 0.28 * (0.25 + ripple * 0.75),
          obs.h * 0.24 * (0.25 + ripple * 0.75),
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    } else if (obs.kind === 'lava') {
      // Warm orange magma glow spill onto floor around pit
      const glow = 0.75 + Math.sin(animTime * 6 + obs.x) * 0.25;
      ctx.fillStyle = `rgba(249, 115, 22, ${0.28 * glow})`;
      ctx.beginPath();
      ctx.roundRect(obs.x - 6, obs.y - 6, obs.w + 12, obs.h + 12, 16);
      ctx.fill();

      // Charred volcanic rock rim
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 11);
      ctx.fill();

      // Bubbling white-hot -> orange -> crimson magma gradient
      const lGrad = ctx.createRadialGradient(
        obs.x + obs.w * 0.5,
        obs.y + obs.h * 0.5,
        3,
        obs.x + obs.w * 0.5,
        obs.y + obs.h * 0.5,
        Math.max(obs.w, obs.h) * 0.62
      );
      lGrad.addColorStop(0, '#FEF9C3');
      lGrad.addColorStop(0.38, '#FACC15');
      lGrad.addColorStop(0.7, '#F97316');
      lGrad.addColorStop(1, '#B91C1C');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6, 8);
      ctx.fill();

      // Dark cooled magma crust plates floating slowly
      ctx.fillStyle = 'rgba(67, 20, 7, 0.78)';
      const crustShift = Math.sin(animTime * 1.8 + obs.x) * 3;
      ctx.beginPath();
      ctx.ellipse(
        obs.x + obs.w * 0.34 + crustShift,
        obs.y + obs.h * 0.42,
        obs.w * 0.14,
        obs.h * 0.12,
        0.3,
        0,
        Math.PI * 2
      );
      ctx.ellipse(
        obs.x + obs.w * 0.68 - crustShift,
        obs.y + obs.h * 0.6,
        obs.w * 0.12,
        obs.h * 0.1,
        -0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.strokeStyle = `rgba(254, 240, 138, ${glow})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 11);
      ctx.stroke();

      // Rising molten spark bubbles
      for (let b = 0; b < 2; b++) {
        const bx =
          obs.x +
          obs.w * (0.28 + 0.44 * ((Math.sin(animTime * 2.2 + obs.y + b * 2) + 1) / 2));
        const by =
          obs.y +
          obs.h * (0.28 + 0.44 * ((Math.cos(animTime * 2.5 + obs.x + b * 3) + 1) / 2));
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(bx, by, 2.6 + Math.sin(animTime * 7 + b) * 0.9, 0, Math.PI * 2);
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

  const s = (radius / 17) * (profile.bulky ? 1.12 : 1.0);
  const bob = isMoving
    ? Math.abs(Math.sin(walkPhase * 1.45)) * -3.4 * s
    : Math.sin(animTime * profile.bobSpeed) * profile.bobAmp * s;
  const hoverLift = profile.hover ? -3.6 * s + Math.sin(animTime * 4) * 2 * s : 0;
  const dy = y + bob + hoverLift;
  const dirX = Math.cos(facingAngle);
  const dirY = Math.sin(facingAngle);
  const atkPulse = Math.max(0, Math.min(1, attackAnimTimer / 0.18));
  const lungeX = dirX * atkPulse * 5.2 * s;
  const lungeY = dirY * atkPulse * 5.2 * s;
  const cx = x + lungeX;
  const cy = dy + lungeY;

  ctx.save();

  // 1. Soft 3D Ground Contact Shadow
  const shGrad = ctx.createRadialGradient(x, y + 14 * s, 2 * s, x, y + 14 * s, 16 * s);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(x, y + 14 * s, 16 * s, 7.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Ground Anime Energy Aura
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
      25 * s * auraPulse
    );
    auraGrad.addColorStop(0, `${auraColor}77`);
    auraGrad.addColorStop(0.6, `${auraColor}2C`);
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, cy + 4 * s, 25 * s * auraPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 1.6 * s;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + animTime * 2.2;
      const r1 = 13 * s;
      const r2 = (18.5 + Math.sin(animTime * 11 + i) * 3) * s;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + 4 * s + Math.sin(a) * r1 * 0.6);
      ctx.lineTo(cx + Math.cos(a) * r2, cy - 3 * s + Math.sin(a) * r2 * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (invulnBlink) {
    ctx.globalAlpha = 0.52;
  }

  // 3. Back Gear (Tail, Wings, Orbs, Capes, Shells, Gourds, Chainsaws, Halos, Swords)
  if (profile.backGear === 'orbs_truth') {
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI + (Math.PI * i) / 5 + Math.sin(animTime * 2 + i) * 0.08;
      const ox = cx + Math.cos(ang) * 20 * s;
      const oy = cy - 6 * s + Math.sin(ang) * 18 * s;
      ctx.fillStyle = make3DSphereGrad(ctx, ox, oy, 3.4 * s, '#312E81');
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.arc(ox, oy, 3.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.backGear === 'halo_gold') {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.arc(cx, cy - 8 * s, 19 * s, Math.PI * 0.85, Math.PI * 2.15);
    ctx.stroke();
  } else if (
    profile.backGear === 'wings_cell' ||
    profile.backGear === 'wings_crimson' ||
    profile.backGear === 'wings_butterfly' ||
    profile.backGear === 'wings_devil'
  ) {
    const wingCol =
      profile.backGear === 'wings_crimson'
        ? '#DC2626'
        : profile.backGear === 'wings_butterfly'
        ? '#C084FC'
        : profile.backGear === 'wings_devil'
        ? '#111827'
        : '#1E1B4B';
    ctx.fillStyle = wingCol;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6 * s;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 4 * s, cy - 2 * s);
      ctx.quadraticCurveTo(cx + side * 23 * s, cy - 8 * s, cx + side * 17 * s, cy + 12 * s);
      ctx.lineTo(cx + side * 5 * s, cy + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.backGear === 'tail') {
    ctx.strokeStyle = profile.primaryColor;
    ctx.lineWidth = 3.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 4 * s, cy + 7 * s);
    ctx.quadraticCurveTo(cx - 17 * s, cy + 11 * s, cx - 14 * s, cy - 1 * s);
    ctx.stroke();
  } else if (profile.backGear === 'turtle_shell') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, cy + 3 * s, 12 * s, '#DC2626');
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3 * s, 12 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (profile.backGear === 'gourd') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx + 8 * s, cy + 1 * s, 8 * s, '#B45309');
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(cx + 8 * s, cy + 1 * s, 7.5 * s, 9.5 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
    ctx.fillStyle = make3DSphereGrad(ctx, cx, cy + 6 * s, 12 * s, capeColor);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5 * s;
    const flutter = Math.sin(animTime * 9) * 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, cy - 2 * s);
    ctx.lineTo(cx + 8 * s, cy - 2 * s);
    ctx.lineTo(cx + 11.5 * s + flutter, cy + 13 * s);
    ctx.lineTo(cx - 11.5 * s + flutter, cy + 13 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (
    profile.backGear === 'katana_3' ||
    profile.backGear === 'sword' ||
    profile.backGear === 'dual_swords'
  ) {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 10 * s, cy - 11 * s);
    ctx.lineTo(cx + 10 * s, cy + 7 * s);
    if (profile.backGear !== 'sword') {
      ctx.moveTo(cx + 10 * s, cy - 11 * s);
      ctx.lineTo(cx - 10 * s, cy + 7 * s);
    }
    ctx.stroke();
  } else if (profile.backGear === 'scroll') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, cy + 4 * s, 10 * s, '#991B1B');
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.roundRect(cx - 11 * s, cy + 2 * s, 22 * s, 6 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Sculpted 3D Boots / Feet with walk step bob
  const leftStep = isMoving ? Math.sin(walkPhase) * 3.5 * s : 0;
  const rightStep = isMoving ? -Math.sin(walkPhase) * 3.5 * s : 0;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.5 * s;
  for (const [fx, fy] of [
    [cx - 4.5 * s, cy + 11.5 * s + leftStep],
    [cx + 4.5 * s, cy + 11.5 * s + rightStep],
  ]) {
    ctx.fillStyle = make3DSphereGrad(ctx, fx, fy, 4 * s, '#334155');
    ctx.beginPath();
    ctx.ellipse(fx, fy, 3.9 * s, 2.7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 5. 3D Shaded Compact Chibi Torso & Iconic Outfit
  ctx.save();
  const torsoGrad = ctx.createLinearGradient(cx - 9 * s, cy - 2 * s, cx + 9 * s, cy + 11 * s);
  torsoGrad.addColorStop(0, adjustHex(profile.primaryColor, 30));
  torsoGrad.addColorStop(0.55, profile.primaryColor);
  torsoGrad.addColorStop(1, adjustHex(profile.primaryColor, -36));
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.roundRect(cx - 8.5 * s, cy - 2 * s, 17 * s, 12.5 * s, 5.5 * s);
  ctx.fill();
  ctx.stroke();

  if (profile.outfitStyle === 'haori_checker') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cx - 7 * s, cy, 4.5 * s, 4.5 * s);
    ctx.fillRect(cx + 2 * s, cy, 4.5 * s, 4.5 * s);
    ctx.fillRect(cx - 2.5 * s, cy + 4.5 * s, 4.5 * s, 4.5 * s);
  } else if (profile.outfitStyle === 'haori_triangle') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx - 5 * s, cy + 5 * s);
    ctx.lineTo(cx - 2 * s, cy + 1 * s);
    ctx.lineTo(cx + 1 * s, cy + 5 * s);
    ctx.fill();
  } else if (profile.outfitStyle === 'haori_split') {
    ctx.fillStyle = profile.secondaryColor;
    ctx.fillRect(cx, cy - 1.5 * s, 8 * s, 11 * s);
  } else if (profile.outfitStyle === 'akatsuki_cloak') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(cx - 4 * s, cy + 4 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 4 * s, cy + 6 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (profile.outfitStyle === 'saiyan_armor' || profile.outfitStyle === 'bio_carapace') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, cy + 1 * s, 7 * s, profile.secondaryColor);
    ctx.fillRect(cx - 7 * s, cy - 1 * s, 14 * s, 5.2 * s);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - 8.5 * s, cy - 2 * s, 4.2 * s, 3.2 * s);
    ctx.fillRect(cx + 4.3 * s, cy - 2 * s, 4.2 * s, 3.2 * s);
  } else {
    ctx.fillStyle = profile.secondaryColor;
    ctx.fillRect(cx - 8 * s, cy + 5.4 * s, 16 * s, 2.8 * s);
  }

  const amulet = equippedAccessories.find((a) => a.slot === 'amulet');
  if (amulet) {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, cy + 2.5 * s, 3 * s, amulet.accentColor);
    ctx.beginPath();
    ctx.arc(cx, cy + 2.5 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1 * s;
    ctx.stroke();
  }
  ctx.restore();

  // 6. 3D Arms & Character Signature Weapons
  const handOffset = atkPulse * 6.2 * s;
  const handSide = dirX >= 0 ? 1 : -1;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4 * s;

  const lx = cx - 10 * s;
  const ly = cy + 3 * s;
  const rx = cx + 10 * s + dirX * handOffset;
  const ry = cy + 3 * s + dirY * handOffset;

  ctx.fillStyle = make3DSphereGrad(
    ctx,
    lx,
    ly,
    3.4 * s,
    profile.handItem === 'gauntlets' ? profile.secondaryColor : profile.skinColor
  );
  ctx.beginPath();
  ctx.arc(lx, ly, (profile.handItem === 'gauntlets' ? 4.4 : 3.2) * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = make3DSphereGrad(
    ctx,
    rx,
    ry,
    3.6 * s,
    profile.handItem === 'gauntlets'
      ? profile.secondaryColor
      : profile.handItem === 'automail'
      ? '#CBD5E1'
      : profile.skinColor
  );
  ctx.beginPath();
  ctx.arc(rx, ry, (profile.handItem === 'gauntlets' ? 4.6 : 3.4) * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (
    profile.handItem === 'katana' ||
    profile.handItem === 'dual_katana' ||
    profile.handItem === 'great_sword'
  ) {
    const bladeAng =
      facingAngle + (atkPulse > 0 ? Math.sin(atkPulse * Math.PI) * 1.1 : -0.38);
    const bladeLen = profile.handItem === 'great_sword' ? 23 * s : 17 * s;
    const hx = cx + handSide * 10 * s;
    const hy = cy + 2 * s;
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = (profile.handItem === 'great_sword' ? 3.8 : 2.5) * s;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(bladeAng) * bladeLen, hy + Math.sin(bladeAng) * bladeLen);
    ctx.stroke();
    if (profile.handItem === 'dual_katana') {
      const bladeAng2 = facingAngle + 0.55;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + Math.cos(bladeAng2) * 15 * s, ly + Math.sin(bladeAng2) * 15 * s);
      ctx.stroke();
    }
  } else if (profile.handItem === 'staff') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(rx, ry + 10 * s);
    ctx.lineTo(rx + 2 * s, ry - 18 * s);
    ctx.stroke();
  } else if (profile.handItem === 'hammer') {
    ctx.fillStyle = make3DSphereGrad(ctx, rx + 2 * s, ry - 9 * s, 5 * s, '#475569');
    ctx.beginPath();
    ctx.roundRect(rx - 3 * s, ry - 13 * s, 10 * s, 7 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
  } else if (profile.handItem === 'cards') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(rx - 1 * s, ry - 6 * s, 4.5 * s, 6 * s);
  } else if (profile.handItem === 'aura_fist' && atkPulse > 0) {
    ctx.fillStyle = make3DSphereGrad(
      ctx,
      cx + dirX * (13 + handOffset) * s,
      cy + dirY * (13 + handOffset) * s,
      5.5 * s,
      auraColor
    );
    ctx.beginPath();
    ctx.arc(
      cx + dirX * (13 + handOffset) * s,
      cy + dirY * (13 + handOffset) * s,
      5.2 * s,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // 7. 3D Sculpted Big Chibi Head (50%+ toy proportion like latest screenshot!)
  const headR = 11.2 * s;
  const headY = cy - 10 * s;
  ctx.fillStyle = make3DSphereGrad(ctx, cx, headY, headR, profile.skinColor);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.9 * s;
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft glossy forehead specular reflection
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx - 3.5 * s, headY - 5 * s, 3.6 * s, 2 * s, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Facial Features, Eyes & Character Marks
  if (profile.headgear === 'blindfold') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cx - headR * 0.9, headY - 3 * s, headR * 1.8, 5.5 * s);
  } else if (profile.headgear === 'tobi_mask') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, headY, headR, '#EA580C');
    ctx.beginPath();
    ctx.arc(cx, headY, headR * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.arc(cx + 3 * s, headY - 1 * s, 3.5 * s, 0, Math.PI * 1.6);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(cx + 3 * s, headY - 1 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const eyeY = headY + 1.2 * s;
    if (profile.facialMark === 'cyborg_eyes') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(cx - 3.8 * s, eyeY, 2.3 * s, 0, Math.PI * 2);
      ctx.arc(cx + 3.8 * s, eyeY, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = profile.eyeColor || '#0F172A';
    ctx.beginPath();
    ctx.ellipse(cx - 3.8 * s, eyeY, 1.7 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 3.8 * s, eyeY, 1.7 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp anime iris highlight
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 4.3 * s, eyeY - 1.1 * s, 1.1 * s, 1.1 * s);
    ctx.fillRect(cx + 3.2 * s, eyeY - 1.1 * s, 1.1 * s, 1.1 * s);

    if (profile.facialMark === 'bushy_brows') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.1 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 6.2 * s, eyeY - 2.6 * s);
      ctx.lineTo(cx - 1.6 * s, eyeY - 2 * s);
      ctx.moveTo(cx + 6.2 * s, eyeY - 2.6 * s);
      ctx.lineTo(cx + 1.6 * s, eyeY - 2 * s);
      ctx.stroke();
    }
    if (profile.facialMark === 'whiskers') {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 8.2 * s, eyeY + 1.5 * s);
      ctx.lineTo(cx - 5.6 * s, eyeY + 2 * s);
      ctx.moveTo(cx + 8.2 * s, eyeY + 1.5 * s);
      ctx.lineTo(cx + 5.6 * s, eyeY + 2 * s);
      ctx.stroke();
    } else if (profile.facialMark === 'visor' || profile.facialMark === 'high_collar') {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(cx, headY + 2.4 * s, headR * 0.85, 0.15, Math.PI - 0.15);
      ctx.fill();
    } else if (profile.facialMark === 'bamboo') {
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.roundRect(cx - 4.5 * s, headY + 4 * s, 9 * s, 3.2 * s, 1.5 * s);
      ctx.fill();
      ctx.stroke();
    } else if (profile.facialMark === 'third_eye') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(cx, headY - 3.5 * s, 2.1 * s, 1.4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(cx - 0.6 * s, headY - 4.1 * s, 1.2 * s, 1.2 * s);
    } else if (profile.facialMark === 'shaolin_dots') {
      ctx.fillStyle = '#78350F';
      for (let d = 0; d < 3; d++) {
        ctx.fillRect(cx - 2.4 * s + d * 2.2 * s, headY - 4.5 * s, 1 * s, 1 * s);
      }
    } else if (profile.facialMark === 'beard_white' || profile.facialMark === 'beard_flame') {
      ctx.fillStyle = profile.facialMark === 'beard_flame' ? '#F97316' : '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(cx - 6 * s, headY + 4 * s);
      ctx.lineTo(cx, headY + 12 * s);
      ctx.lineTo(cx + 6 * s, headY + 4 * s);
      ctx.closePath();
      ctx.fill();
    } else if (profile.facialMark === 'sukuna') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 7 * s, eyeY + 2 * s);
      ctx.lineTo(cx - 5 * s, eyeY + 4 * s);
      ctx.moveTo(cx + 7 * s, eyeY + 2 * s);
      ctx.lineTo(cx + 5 * s, eyeY + 4 * s);
      ctx.stroke();
    } else if (profile.facialMark === 'jester_paint') {
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(cx - 5 * s, eyeY + 3 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.arc(cx + 5 * s, eyeY + 3 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (profile.facialMark === 'long_nose') {
      ctx.fillStyle = profile.skinColor;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.roundRect(cx - 1.2 * s, eyeY + 0.5 * s, 2.4 * s, 6.2 * s, 1.2 * s);
      ctx.fill();
      ctx.stroke();
    } else if (profile.facialMark === 'eye_scar' || profile.facialMark === 'scar') {
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 4.5 * s, eyeY - 3 * s);
      ctx.lineTo(cx - 3.2 * s, eyeY + 3 * s);
      ctx.stroke();
    }

    if (profile.headgear === 'sunglasses' || profile.headgear === 'glasses') {
      ctx.fillStyle =
        profile.headgear === 'sunglasses' ? '#0F172A' : 'rgba(186, 230, 253, 0.35)';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2 * s;
      ctx.fillRect(cx - 7 * s, eyeY - 2 * s, 5.5 * s, 3.6 * s);
      ctx.fillRect(cx + 1.5 * s, eyeY - 2 * s, 5.5 * s, 3.6 * s);
      ctx.strokeRect(cx - 7 * s, eyeY - 2 * s, 5.5 * s, 3.6 * s);
      ctx.strokeRect(cx + 1.5 * s, eyeY - 2 * s, 5.5 * s, 3.6 * s);
    } else if (profile.headgear === 'eyepatch') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(cx + 3.8 * s, eyeY, 2.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 8. Sculpted 3D Anime Hair Silhouettes (all 24 styles!)
  ctx.save();
  const hairGrad = make3DSphereGrad(ctx, cx, headY - 8 * s, 14 * s, profile.hairColor);
  ctx.fillStyle = hairGrad;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6 * s;

  if (
    profile.hairStyle === 'spiky_saiyan' ||
    profile.hairStyle === 'spiky_naruto' ||
    profile.hairStyle === 'vegeta_flame'
  ) {
    const spikeTop = profile.hairStyle === 'vegeta_flame' ? 21 : 18;
    ctx.beginPath();
    ctx.moveTo(cx - 10.5 * s, headY - 1 * s);
    ctx.lineTo(cx - 15 * s, headY - 8 * s);
    ctx.lineTo(cx - 8 * s, headY - 8.5 * s);
    ctx.lineTo(cx - 9 * s, headY - spikeTop * s);
    ctx.lineTo(cx - 1.5 * s, headY - 11.5 * s);
    ctx.lineTo(cx + 2 * s, headY - (spikeTop + 1) * s);
    ctx.lineTo(cx + 6.5 * s, headY - 10 * s);
    ctx.lineTo(cx + 14 * s, headY - 12.5 * s);
    ctx.lineTo(cx + 10.5 * s, headY - 2 * s);
    ctx.arc(cx, headY - 1 * s, 10.5 * s, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'tall_gon') {
    ctx.beginPath();
    ctx.moveTo(cx - 10 * s, headY - 2 * s);
    ctx.lineTo(cx - 11 * s, headY - 18 * s);
    ctx.lineTo(cx - 4 * s, headY - 14 * s);
    ctx.lineTo(cx, headY - 24 * s);
    ctx.lineTo(cx + 4 * s, headY - 14 * s);
    ctx.lineTo(cx + 11 * s, headY - 18 * s);
    ctx.lineTo(cx + 10 * s, headY - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'kakashi_slant') {
    ctx.beginPath();
    ctx.moveTo(cx - 10 * s, headY - 2 * s);
    ctx.lineTo(cx - 13 * s, headY - 14 * s);
    ctx.lineTo(cx - 3 * s, headY - 13 * s);
    ctx.lineTo(cx + 4 * s, headY - 19.5 * s);
    ctx.lineTo(cx + 9 * s, headY - 11 * s);
    ctx.lineTo(cx + 13 * s, headY - 13 * s);
    ctx.lineTo(cx + 10 * s, headY - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'cell_crown') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, headY - 10 * s, 14 * s, '#16A34A');
    ctx.beginPath();
    ctx.moveTo(cx - 9.5 * s, headY - 3 * s);
    ctx.lineTo(cx - 12.5 * s, headY - 20.5 * s);
    ctx.lineTo(cx - 3 * s, headY - 11 * s);
    ctx.lineTo(cx + 3 * s, headY - 11 * s);
    ctx.lineTo(cx + 12.5 * s, headY - 20.5 * s);
    ctx.lineTo(cx + 9.5 * s, headY - 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'freezer_dome') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, headY - 5 * s, 9 * s, profile.hairColor);
    ctx.beginPath();
    ctx.ellipse(cx, headY - 5.5 * s, 7.2 * s, 5.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'buu_tentacle') {
    ctx.fillStyle = make3DSphereGrad(ctx, cx, headY - 12 * s, 8 * s, profile.hairColor);
    ctx.beginPath();
    ctx.moveTo(cx - 4 * s, headY - 9 * s);
    ctx.quadraticCurveTo(cx - 2 * s, headY - 22 * s, cx + 8 * s, headY - 16 * s);
    ctx.quadraticCurveTo(cx + 4 * s, headY - 13 * s, cx + 4 * s, headY - 9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'split_half') {
    ctx.fillStyle = profile.hairColor;
    ctx.beginPath();
    ctx.arc(cx, headY - 2 * s, 11.2 * s, Math.PI, Math.PI * 1.5);
    ctx.lineTo(cx, headY - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = profile.hairSecondaryColor || '#DC2626';
    ctx.beginPath();
    ctx.arc(cx, headY - 2 * s, 11.2 * s, Math.PI * 1.5, Math.PI * 2);
    ctx.lineTo(cx, headY - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'afro') {
    ctx.beginPath();
    ctx.arc(cx, headY - 5 * s, 14.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'pompadour') {
    ctx.beginPath();
    ctx.roundRect(cx - 7 * s, headY - 18 * s, 14 * s, 11 * s, 5 * s);
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'madara_mane' || profile.hairStyle === 'long_wild') {
    ctx.beginPath();
    ctx.arc(cx, headY - 3 * s, 12.8 * s, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(cx + 12.2 * s, headY + 9 * s);
    ctx.lineTo(cx - 12.2 * s, headY + 9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'twintails' || profile.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.arc(cx, headY - 2.2 * s, 11 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.stroke();
    if (profile.hairStyle === 'twintails') {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + side * 12 * s, headY + 2 * s, 3.2 * s, 7 * s, side * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.ellipse(cx + 10 * s, headY + 3 * s, 3.2 * s, 6.8 * s, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.hairStyle === 'topknot') {
    ctx.beginPath();
    ctx.arc(cx, headY - 2.2 * s, 10.8 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, headY - 14.5 * s, 3.8 * s, 5.2 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'cloud_nika') {
    ctx.fillStyle = '#F8FAFC';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + (Math.PI * i) / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 9.5 * s, headY - 4 * s + Math.sin(a) * 8 * s, 5.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.hairStyle !== 'bald') {
    ctx.beginPath();
    ctx.arc(cx, headY - 2.2 * s, 11 * s, Math.PI * 0.94, Math.PI * 2.06);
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

  if (activeHeadgear === 'straw_hat' || activeHeadgear === 'pirate_hat') {
    const hatCol = activeHeadgear === 'pirate_hat' ? '#F97316' : '#FACC15';
    ctx.save();
    ctx.fillStyle = make3DSphereGrad(ctx, cx, headY - 7 * s, 12 * s, hatCol);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.ellipse(cx, headY - 6.5 * s, 15.5 * s, 4.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, headY - 7.5 * s, 8.5 * s, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(cx - 8.2 * s, headY - 9.5 * s, 16.4 * s, 2.4 * s);
    ctx.restore();
  } else if (activeHeadgear === 'chopper_hat' || activeHeadgear === 'spotted_hat') {
    const hatCol = activeHeadgear === 'chopper_hat' ? '#EC4899' : '#F8FAFC';
    ctx.save();
    ctx.fillStyle = make3DSphereGrad(ctx, cx, headY - 8 * s, 11 * s, hatCol);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.roundRect(cx - 10 * s, headY - 16 * s, 20 * s, 10 * s, 5 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (activeHeadgear === 'boar_mask') {
    ctx.save();
    ctx.fillStyle = make3DSphereGrad(ctx, cx, headY, headR, '#94A3B8');
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.arc(cx, headY, headR * 0.98, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.ellipse(cx, headY + 3.5 * s, 4.5 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(cx - 4 * s, headY - 1 * s, 2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 4 * s, headY - 1 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (activeHeadgear === 'student_cap') {
    ctx.save();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(cx - 10 * s, headY - 13 * s, 20 * s, 7 * s, 2.5 * s);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - 2 * s, headY - 10 * s, 4 * s, 2.4 * s);
    ctx.restore();
  } else if (activeHeadgear === 'headband' || equippedHelm) {
    ctx.save();
    ctx.fillStyle = equippedHelm?.accentColor || '#1E293B';
    ctx.fillRect(cx - 10.5 * s, headY - 6.8 * s, 21 * s, 3.8 * s);
    ctx.fillStyle = equippedHelm?.secondaryColor || '#CBD5E1';
    ctx.fillRect(cx - 4 * s, headY - 6.3 * s, 8 * s, 2.8 * s);
    ctx.restore();
  } else if (activeHeadgear === 'horns') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4 * s;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 6 * s, headY - 7 * s);
      ctx.quadraticCurveTo(
        cx + side * 16 * s,
        headY - 12 * s,
        cx + side * 12 * s,
        headY - 19 * s
      );
      ctx.lineTo(cx + side * 4 * s, headY - 10 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (activeHeadgear === 'crown' || activeHeadgear === 'tiara') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, headY - 9 * s);
    ctx.lineTo(cx - 4 * s, headY - 15 * s);
    ctx.lineTo(cx, headY - 11 * s);
    ctx.lineTo(cx + 4 * s, headY - 15 * s);
    ctx.lineTo(cx + 6 * s, headY - 9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Orbiting Ring Accessory
  const ring = equippedAccessories.find((a) => a.slot === 'ring');
  if (ring) {
    const orbAng = animTime * 3.3;
    const ox = cx + Math.cos(orbAng) * 19.5 * s;
    const oy = cy - 4 * s + Math.sin(orbAng) * 11 * s;
    ctx.fillStyle = make3DSphereGrad(ctx, ox, oy, 4 * s, ring.accentColor);
    ctx.strokeStyle = ring.secondaryColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ox, oy, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (shieldCharges > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 2 * s, 21 * s, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (hitFlashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.arc(cx, cy - 4 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 10. Level & Compact HP Bar (drawn crisp above head, matching reference)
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
