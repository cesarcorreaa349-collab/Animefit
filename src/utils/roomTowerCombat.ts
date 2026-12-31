import { evaluateDynamicObstacleBounds, type ArenaObstacle } from '../data/roomVisualCatalog';
import type { ArenaDomRegistry } from '../components/ChibiArenaStage';
import {
  ARENA_H,
  ARENA_W,
  MAX_ENEMY_PROJECTILES_ON_SCREEN,
  MAX_FLOATS_ON_SCREEN,
  MAX_PARTICLES_ON_SCREEN,
  MAX_PLAYER_PROJECTILES_ON_SCREEN,
  WALL_PAD,
  WALL_TOP,
  type FloatingText,
  type PlayerRunState,
  type RoomEnemy,
  type RoomParticle,
  type RoomProjectile,
} from './roomTowerTypes';

export function isSolidObstacle(obs: ArenaObstacle): boolean {
  return obs.kind === 'stone' || obs.kind === 'mini_wall' || obs.kind === 'low_pillar';
}

export function doesBlockProjectiles(obs: ArenaObstacle): boolean {
  return obs.kind === 'stone' || obs.kind === 'mini_wall' || obs.kind === 'low_pillar';
}

export function angleDiffRad(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function distPointToRaySegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 0.0001 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  const projX = x1 + t * vx;
  const projY = y1 + t * vy;
  return Math.hypot(px - projX, py - projY);
}

export function pointInRect(
  px: number,
  py: number,
  rect: ArenaObstacle,
  pad = 0,
  animTime = 0
): boolean {
  const dyn = evaluateDynamicObstacleBounds(rect, animTime);
  const dx = px - dyn.cx;
  const dy = py - dyn.cy;
  const cos = Math.cos(-dyn.rotRad);
  const sin = Math.sin(-dyn.rotRad);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= dyn.halfW + pad && Math.abs(ly) <= dyn.halfH + pad;
}

export function circleRectResolve(
  cx: number,
  cy: number,
  r: number,
  rect: ArenaObstacle,
  animTime = 0
): { x: number; y: number; hit: boolean } {
  const dyn = evaluateDynamicObstacleBounds(rect, animTime);
  const dx = cx - dyn.cx;
  const dy = cy - dyn.cy;
  const cos = Math.cos(-dyn.rotRad);
  const sin = Math.sin(-dyn.rotRad);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;

  const closestX = Math.max(-dyn.halfW, Math.min(lx, dyn.halfW));
  const closestY = Math.max(-dyn.halfH, Math.min(ly, dyn.halfH));
  const offX = lx - closestX;
  const offY = ly - closestY;
  const distSq = offX * offX + offY * offY;
  if (distSq >= r * r) return { x: cx, y: cy, hit: false };

  let resolvedLx = lx;
  let resolvedLy = ly;
  const dist = Math.sqrt(distSq);
  if (dist < 0.001) {
    const penX = dyn.halfW - Math.abs(lx);
    const penY = dyn.halfH - Math.abs(ly);
    if (penX < penY) {
      resolvedLx = (lx >= 0 ? 1 : -1) * (dyn.halfW + r);
    } else {
      resolvedLy = (ly >= 0 ? 1 : -1) * (dyn.halfH + r);
    }
  } else {
    const push = r - dist;
    resolvedLx += (offX / dist) * push;
    resolvedLy += (offY / dist) * push;
  }

  const wCos = Math.cos(dyn.rotRad);
  const wSin = Math.sin(dyn.rotRad);
  return {
    x: dyn.cx + resolvedLx * wCos - resolvedLy * wSin,
    y: dyn.cy + resolvedLx * wSin + resolvedLy * wCos,
    hit: true,
  };
}

/**
 * Ensures any point (spawn, berry drop, meteor target) is safely inside arena
 * bounds and outside solid obstacles (stone, mini_wall, low_pillar).
 */
export function resolveSafeArenaPoint(
  x: number,
  y: number,
  radius: number,
  obstacles: ArenaObstacle[],
  animTime = 0
): { x: number; y: number } {
  let sx = Math.max(WALL_PAD + radius, Math.min(ARENA_W - WALL_PAD - radius, x));
  let sy = Math.max(WALL_TOP + radius, Math.min(ARENA_H - WALL_PAD - radius, y));
  for (let pass = 0; pass < 3; pass += 1) {
    let anyHit = false;
    for (const obs of obstacles) {
      if (!isSolidObstacle(obs)) continue;
      const res = circleRectResolve(sx, sy, radius, obs, animTime);
      if (res.hit) {
        anyHit = true;
        sx = Math.max(WALL_PAD + radius, Math.min(ARENA_W - WALL_PAD - radius, res.x));
        sy = Math.max(WALL_TOP + radius, Math.min(ARENA_H - WALL_PAD - radius, res.y));
      }
    }
    if (!anyHit) break;
  }
  return { x: sx, y: sy };
}

export function rayClipToSolidObstacles(
  ox: number,
  oy: number,
  ang: number,
  maxDist: number,
  obstacles: ArenaObstacle[],
  animTime = 0
): number {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  let bestDist = maxDist;
  for (const obs of obstacles) {
    if (!doesBlockProjectiles(obs)) continue;
    const dyn = evaluateDynamicObstacleBounds(obs, animTime);
    const relX = ox - dyn.cx;
    const relY = oy - dyn.cy;
    const cos = Math.cos(-dyn.rotRad);
    const sin = Math.sin(-dyn.rotRad);
    const lx = relX * cos - relY * sin;
    const ly = relX * sin + relY * cos;
    const ldx = dx * cos - dy * sin;
    const ldy = dx * sin + dy * cos;

    let tx1 = -Infinity;
    let tx2 = Infinity;
    if (Math.abs(ldx) < 1e-6) {
      if (Math.abs(lx) > dyn.halfW) continue;
    } else {
      tx1 = (-dyn.halfW - lx) / ldx;
      tx2 = (dyn.halfW - lx) / ldx;
      if (tx1 > tx2) {
        const tmp = tx1;
        tx1 = tx2;
        tx2 = tmp;
      }
    }

    let ty1 = -Infinity;
    let ty2 = Infinity;
    if (Math.abs(ldy) < 1e-6) {
      if (Math.abs(ly) > dyn.halfH) continue;
    } else {
      ty1 = (-dyn.halfH - ly) / ldy;
      ty2 = (dyn.halfH - ly) / ldy;
      if (ty1 > ty2) {
        const tmp = ty1;
        ty1 = ty2;
        ty2 = tmp;
      }
    }

    const tEnter = Math.max(tx1, ty1);
    const tExit = Math.min(tx2, ty2);
    if (tExit >= Math.max(0, tEnter) && tEnter >= 0 && tEnter < bestDist) {
      bestDist = tEnter;
    }
  }
  return bestDist;
}

export function hasLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: ArenaObstacle[],
  animTime = 0
): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist <= 6) return true;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const clipped = rayClipToSolidObstacles(x1, y1, ang, dist, obstacles, animTime);
  return clipped >= dist - 8;
}

/**
 * Soft-lock cone target selection:
 * 1. Strongly prefers unoccluded enemies inside the frontal sight cone.
 * 2. Falls back to unoccluded nearest enemy anywhere.
 * 3. Only picks occluded targets if every enemy is behind solid cover.
 */
export function findBestConeTarget(
  p: PlayerRunState,
  enemies: RoomEnemy[],
  obstacles: ArenaObstacle[],
  animTime = 0
): RoomEnemy | null {
  const refAngle = Number.isFinite(p.facingAngle)
    ? p.facingAngle
    : p.lastUsefulAimAngle;
  const coneHalfRad = Math.PI * 0.44;

  let bestOpenCone: RoomEnemy | null = null;
  let bestOpenConeScore = Infinity;
  let nearestOpen: RoomEnemy | null = null;
  let nearestOpenDist = Infinity;

  let bestBlockedCone: RoomEnemy | null = null;
  let bestBlockedConeScore = Infinity;
  let nearestAny: RoomEnemy | null = null;
  let nearestAnyDist = Infinity;

  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy);
    const los = hasLineOfSight(p.x, p.y, e.x, e.y, obstacles, animTime);

    if (d < nearestAnyDist) {
      nearestAnyDist = d;
      nearestAny = e;
    }
    if (los && d < nearestOpenDist) {
      nearestOpenDist = d;
      nearestOpen = e;
    }

    const angDiff = Math.abs(angleDiffRad(Math.atan2(dy, dx), refAngle));
    if (angDiff <= coneHalfRad) {
      const score = angDiff * 135 + d * 0.44;
      if (los) {
        if (score < bestOpenConeScore) {
          bestOpenConeScore = score;
          bestOpenCone = e;
        }
      } else if (score < bestBlockedConeScore) {
        bestBlockedConeScore = score;
        bestBlockedCone = e;
      }
    }
  }

  return bestOpenCone || nearestOpen || bestBlockedCone || nearestAny;
}

/**
 * Autonomous obstacle-avoidance & unstuck steering for enemies:
 * Tracks spatial progress. When an enemy gets stalled against cover/walls
 * (especially if the player is standing still behind a pillar/wall), samples
 * clear lateral angles and commits to a smooth detour until past the blocker.
 */
export function computeEnemyUnstuckSteering(
  e: RoomEnemy,
  goalDirX: number,
  goalDirY: number,
  speed: number,
  obstacles: ArenaObstacle[],
  animTime: number,
  dt: number
): { vx: number; vy: number } {
  const safeSpeed = Math.max(0, speed);
  const gMag = Math.hypot(goalDirX, goalDirY);
  const uGoalX = gMag > 0.0001 ? goalDirX / gMag : 0;
  const uGoalY = gMag > 0.0001 ? goalDirY / gMag : 1;

  if ((e.detourTimer || 0) > 0 && e.detourDirX !== undefined && e.detourDirY !== undefined) {
    e.detourTimer = Math.max(0, (e.detourTimer || 0) - dt);
    const dMag = Math.hypot(e.detourDirX, e.detourDirY);
    const uDetX = dMag > 0.0001 ? e.detourDirX / dMag : uGoalX;
    const uDetY = dMag > 0.0001 ? e.detourDirY / dMag : uGoalY;
    const detourAng = Math.atan2(uDetY, uDetX);
    const probeDist = rayClipToSolidObstacles(
      e.x,
      e.y,
      detourAng,
      e.radius + 32,
      obstacles,
      animTime
    );
    if (probeDist >= e.radius + 14) {
      return {
        vx: uDetX * safeSpeed * 0.86,
        vy: uDetY * safeSpeed * 0.86,
      };
    }
    // Detour path itself hit a wall: clear detour to pick a better angle
    e.detourTimer = 0;
  }

  if (e.lastProgressX === undefined || e.lastProgressY === undefined) {
    e.lastProgressX = e.x;
    e.lastProgressY = e.y;
    e.stuckTimer = 0;
  } else {
    const moved = Math.hypot(e.x - e.lastProgressX, e.y - e.lastProgressY);
    if (moved < Math.max(2.5, safeSpeed * dt * 0.25)) {
      e.stuckTimer = (e.stuckTimer || 0) + dt;
    } else {
      e.stuckTimer = Math.max(0, (e.stuckTimer || 0) - dt * 1.5);
      e.lastProgressX = e.x;
      e.lastProgressY = e.y;
    }
  }

  const baseAng = Math.atan2(uGoalY, uGoalX);
  const directClear = rayClipToSolidObstacles(
    e.x,
    e.y,
    baseAng,
    e.radius + 44,
    obstacles,
    animTime
  );
  const needsDetour = (e.stuckTimer || 0) >= 0.36 || directClear < e.radius + 20;

  if (!needsDetour) {
    return {
      vx: uGoalX * safeSpeed,
      vy: uGoalY * safeSpeed,
    };
  }

  const flankSign = e.aiFlankSign || 1;
  const candidateOffsets = [
    flankSign * (Math.PI * 0.38),
    -flankSign * (Math.PI * 0.38),
    flankSign * (Math.PI * 0.56),
    -flankSign * (Math.PI * 0.56),
    flankSign * (Math.PI * 0.78),
    -flankSign * (Math.PI * 0.78),
  ];

  let bestAng = baseAng + flankSign * (Math.PI * 0.5);
  let bestScore = -1;
  const checkDist = 84;
  for (let i = 0; i < candidateOffsets.length; i += 1) {
    const candAng = baseAng + candidateOffsets[i];
    const cx = e.x + Math.cos(candAng) * (e.radius + 26);
    const cy = e.y + Math.sin(candAng) * (e.radius + 26);
    if (
      cx <= WALL_PAD + e.radius ||
      cx >= ARENA_W - WALL_PAD - e.radius ||
      cy <= WALL_TOP + e.radius ||
      cy >= ARENA_H - WALL_PAD - e.radius
    ) {
      continue;
    }
    const clear = rayClipToSolidObstacles(e.x, e.y, candAng, checkDist, obstacles, animTime);
    const goalAlign = Math.cos(candidateOffsets[i]) * 16;
    const score = clear + goalAlign;
    if (score > bestScore) {
      bestScore = score;
      bestAng = candAng;
    }
  }

  e.detourDirX = Math.cos(bestAng);
  e.detourDirY = Math.sin(bestAng);
  e.detourTimer = 0.62;
  e.stuckTimer = 0;
  e.lastProgressX = e.x;
  e.lastProgressY = e.y;

  return {
    vx: e.detourDirX * safeSpeed * 0.86,
    vy: e.detourDirY * safeSpeed * 0.86,
  };
}

export function pushCappedParticle(list: RoomParticle[], particle: RoomParticle): void {
  if (list.length >= MAX_PARTICLES_ON_SCREEN) {
    list.shift();
  }
  list.push(particle);
}

export function pushCappedFloat(list: FloatingText[], floatItem: FloatingText): void {
  if (list.length >= MAX_FLOATS_ON_SCREEN) {
    const dropIdx = list.findIndex((fl) => !fl.isPlayerDamage);
    if (dropIdx >= 0) {
      list.splice(dropIdx, 1);
    } else {
      list.shift();
    }
  }
  list.push(floatItem);
}

export function pushCappedProjectile(
  list: RoomProjectile[],
  proj: RoomProjectile
): void {
  if (proj.fromPlayer) {
    let playerCount = 0;
    let firstPlayerIdx = -1;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].fromPlayer) {
        if (firstPlayerIdx < 0) firstPlayerIdx = i;
        playerCount += 1;
      }
    }
    if (playerCount >= MAX_PLAYER_PROJECTILES_ON_SCREEN && firstPlayerIdx >= 0) {
      // Never drop Attack 2 / Attack 3 shots when trimming
      const oldestDeletable = list.findIndex(
        (p) => p.fromPlayer && p.attackTier !== 2 && p.attackTier !== 3
      );
      if (oldestDeletable >= 0) {
        list.splice(oldestDeletable, 1);
      } else {
        list.splice(firstPlayerIdx, 1);
      }
    }
  } else {
    let enemyCount = 0;
    let firstEnemyIdx = -1;
    for (let i = 0; i < list.length; i += 1) {
      if (!list[i].fromPlayer) {
        if (firstEnemyIdx < 0) firstEnemyIdx = i;
        enemyCount += 1;
      }
    }
    if (enemyCount >= MAX_ENEMY_PROJECTILES_ON_SCREEN && firstEnemyIdx >= 0) {
      list.splice(firstEnemyIdx, 1);
    }
  }
  list.push(proj);
}

export function resetPooledDomRegistry(reg: ArenaDomRegistry): void {
  if (reg.floatLayer) {
    for (let i = 0; i < reg.floatLayer.children.length; i += 1) {
      (reg.floatLayer.children[i] as HTMLElement).style.display = 'none';
    }
  }
  if (reg.playerBarWrap) reg.playerBarWrap.style.display = 'none';
  if (reg.hurtVignette) reg.hurtVignette.style.opacity = '0';
  if (reg.lowHpVignette) reg.lowHpVignette.style.opacity = '0';
  if (reg.lowHpSplatter) reg.lowHpSplatter.style.opacity = '0';
  if (reg.joystickWrap) reg.joystickWrap.style.display = 'none';
  if (reg.flankIndicators) {
    for (let i = 0; i < reg.flankIndicators.length; i += 1) {
      const el = reg.flankIndicators[i];
      if (el) el.style.display = 'none';
    }
  }
  reg.enemyBars.clear();
}
