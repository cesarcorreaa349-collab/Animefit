import * as THREE from 'three';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiEyeShape, ChibiVisualProfile } from '../data/roomVisualCatalog';
import type { AnimeAccessoryDef } from '../types/animefit';
import { buildDetailedPetMesh3D, disposePetMesh3D } from './petBuilder3D';

// ============================================================================
// SCULPTED CHIBI 3D GEOMETRY FACTORY (Lathe, Extrude, Tube & Sculpted Mesh)
// Zero blocky Box/Cylinder/Cone primitive figures.
// ============================================================================

export function createSculptedAnimeHeadGeo(
  variant: 'balanced' | 'sharp_v' | 'square_jaw' | 'slender_oval' = 'balanced'
): THREE.BufferGeometry {
  // Sculpted organic anime chibi head (ZERO SphereGeometry, CCW outward winding):
  // Defined brow-ridge overhang, recessed orbital eye-socket plane, cheekbone contour & sharp anime jawline
  const rows = 30;
  const cols = 48;
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const isSharp = variant === 'sharp_v';
  const isSquare = variant === 'square_jaw';
  const isSlender = variant === 'slender_oval';

  // Softened, balanced anime-chibi jawline across all variants (zero pointed triangular chins)
  const jawWidthMin = isSquare ? 0.186 : isSharp ? 0.17 : isSlender ? 0.168 : 0.178;
  const jawWidthMid = isSquare ? 0.326 : isSharp ? 0.31 : isSlender ? 0.304 : 0.318;
  const cheekPeak = isSquare ? 0.418 : isSharp ? 0.408 : isSlender ? 0.402 : 0.414;
  const templeWidth = isSquare ? 0.398 : isSharp ? 0.388 : isSlender ? 0.384 : 0.394;
  const chinProjBoost = isSharp ? 0.012 : isSquare ? 0.012 : 0.012;
  const jawRiseAmt = isSharp ? 0.012 : isSquare ? 0.011 : isSlender ? 0.011 : 0.011;

  const yBottom = -0.342;
  const ySpan = 0.752;

  const pushVertex = (x: number, y: number, z: number, sinT: number) => {
    vertices.push(x, y, z);
    const uBase = THREE.MathUtils.clamp(0.5 + x / 0.82, 0.08, 0.92);
    const vBase = THREE.MathUtils.clamp(0.52 + y / 0.82, 0.12, 0.88);
    if (sinT >= 0) {
      uvs.push(uBase, vBase);
    } else {
      const backBlend = THREE.MathUtils.clamp(-sinT / 0.35, 0, 1);
      const safeU =
        x >= 0
          ? THREE.MathUtils.lerp(0.92, 0.5, backBlend)
          : THREE.MathUtils.lerp(0.08, 0.5, backBlend);
      const safeV = THREE.MathUtils.lerp(vBase, 0.04, backBlend);
      uvs.push(safeU, safeV);
    }
  };

  pushVertex(0, yBottom - 0.001, 0.192, 1);

  for (let i = 1; i < rows; i += 1) {
    const t = i / rows;
    const baseY = yBottom + t * ySpan;

    let rx: number;
    if (t < 0.18) {
      rx = THREE.MathUtils.lerp(jawWidthMin, jawWidthMid, Math.pow(t / 0.18, 0.56));
    } else if (t < 0.38) {
      rx = THREE.MathUtils.lerp(jawWidthMid, cheekPeak, THREE.MathUtils.smoothstep((t - 0.18) / 0.2, 0, 1));
    } else if (t < 0.66) {
      rx = THREE.MathUtils.lerp(cheekPeak, templeWidth, (t - 0.38) / 0.28);
    } else {
      const topT = (t - 0.66) / 0.34;
      rx = templeWidth * Math.pow(Math.cos(topT * Math.PI * 0.5), 0.72);
    }

    const rzFront =
      t < 0.32
        ? THREE.MathUtils.lerp(0.21, 0.342, Math.pow(t / 0.32, 0.66))
        : t < 0.68
        ? THREE.MathUtils.lerp(0.342, 0.328, (t - 0.32) / 0.36)
        : 0.328 * Math.pow(Math.cos(((t - 0.68) / 0.32) * Math.PI * 0.5), 0.75);

    const rzBack =
      t < 0.28
        ? THREE.MathUtils.lerp(0.148, 0.316, Math.pow(t / 0.28, 0.76))
        : t < 0.66
        ? THREE.MathUtils.lerp(0.316, 0.388, (t - 0.28) / 0.38)
        : 0.388 * Math.pow(Math.cos(((t - 0.66) / 0.34) * Math.PI * 0.5), 0.74);

    const chinZShift = t < 0.24 ? (1.0 - t / 0.24) * chinProjBoost : 0;

    for (let j = 0; j <= cols; j += 1) {
      const theta = (j / cols) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const x = cosT * rx;
      let y = baseY;
      let z: number;

      if (sinT >= 0) {
        const absCos = Math.abs(cosT);
        // Sculpted anime facial planes: subtle brow-ridge overhang, recessed orbital sockets, soft chibi cheek bevel
        const flatMask = 1.0 - Math.max(0, 1.0 - absCos * 1.45) * 0.15;
        const cheekBevel = Math.pow(absCos, 1.52) * 0.105;
        z = sinT * rzFront * flatMask * (1.0 - cheekBevel) + chinZShift;

        // Subtle orbital eye-socket recess (t = 0.36..0.54, eye X zone)
        if (t > 0.36 && t < 0.54 && absCos > 0.14 && absCos < 0.68) {
          const vSock = Math.sin(((t - 0.36) / 0.18) * Math.PI);
          const hSock = Math.sin(((absCos - 0.14) / 0.54) * Math.PI);
          z -= vSock * hSock * 0.0085;
        }
        // Subtle anime brow-ridge overhang & forehead plane (t = 0.53..0.66)
        if (t > 0.53 && t < 0.66 && absCos < 0.72) {
          const vBrow = Math.sin(((t - 0.53) / 0.13) * Math.PI);
          const hBrow = 1.0 - absCos / 0.72;
          z += vBrow * (0.0055 + hBrow * 0.005);
        }
        // Clean anime nasal bridge & zygomatic cheek transition
        if (t > 0.26 && t < 0.56 && absCos < 0.15) {
          z += (1.0 - absCos / 0.15) * 0.015;
        }

        if (t < 0.32) {
          const jawFactor = 1.0 - t / 0.32;
          const sideRise = Math.min(1.0, absCos * 1.35);
          y += jawFactor * sideRise * jawRiseAmt;
          const chinCenter = Math.max(0, 1.0 - absCos * (isSquare ? 1.5 : 1.75));
          z += jawFactor * chinCenter * 0.008;
        }
      } else {
        const backCorner = 1.0 - Math.pow(Math.abs(cosT), 2.0) * 0.07;
        z = sinT * rzBack * backCorner + chinZShift * 0.2;
      }

      if (t > 0.84) {
        y -= (t - 0.84) * 0.07;
      }

      pushVertex(x, y, z, sinT);
    }
  }

  const topPoleIdx = vertices.length / 3;
  pushVertex(0, isSharp ? 0.41 : 0.406, -0.025, -1);

  const stride = cols + 1;
  for (let j = 0; j < cols; j += 1) {
    indices.push(0, 1 + j, 1 + j + 1);
  }
  for (let i = 0; i < rows - 2; i += 1) {
    const rowA = 1 + i * stride;
    const rowB = 1 + (i + 1) * stride;
    for (let j = 0; j < cols; j += 1) {
      const a = rowA + j;
      const b = rowB + j;
      const c = rowB + j + 1;
      const d = rowA + j + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }
  const lastRingStart = 1 + (rows - 2) * stride;
  for (let j = 0; j < cols; j += 1) {
    indices.push(lastRingStart + j, topPoleIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedHairCapGeo(): THREE.BufferGeometry {
  const rows = 22;
  const cols = 42;
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  vertices.push(0, -0.25, -0.15);
  uvs.push(0.5, 0);

  for (let i = 1; i < rows; i += 1) {
    const t = i / rows;
    const baseY = -0.24 + t * 0.725;

    let rx: number;
    if (t < 0.28) {
      rx = THREE.MathUtils.lerp(0.275, 0.416, t / 0.28);
    } else if (t < 0.72) {
      rx = THREE.MathUtils.lerp(0.416, 0.402, (t - 0.28) / 0.44);
    } else {
      rx = 0.402 * Math.pow(Math.cos(((t - 0.72) / 0.28) * Math.PI * 0.5), 0.7);
    }

    const rzFront =
      t < 0.72
        ? THREE.MathUtils.lerp(0.225, 0.352, Math.sin(Math.min(1, t / 0.65) * Math.PI * 0.5))
        : 0.352 * Math.pow(Math.cos(((t - 0.72) / 0.28) * Math.PI * 0.5), 0.72);
    const rzBack =
      t < 0.7
        ? THREE.MathUtils.lerp(0.25, 0.416, Math.sin((t / 0.7) * Math.PI * 0.5))
        : 0.416 * Math.pow(Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.5), 0.7);

    for (let j = 0; j <= cols; j += 1) {
      const theta = (j / cols) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const absCos = Math.abs(cosT);

      const crownPart = t > 0.72 ? Math.abs(cosT) * 0.028 - (1 - absCos) * 0.01 : 0;
      let x = cosT * rx;
      let y = baseY + crownPart;
      let z: number;

      if (sinT > 0) {
        const windowT =
          THREE.MathUtils.clamp((0.7 - t) / 0.42, 0, 1) *
          Math.max(0, 1 - absCos * 0.74);
        z = sinT * rzFront * (1.0 - windowT * 0.66);
        x *= 1.0 - windowT * 0.15;
        // Subtle sculpted hairline ridge across upper brow line so bangs root naturally
        if (t > 0.64 && t < 0.8) {
          const ridgeEnv = Math.sin(((t - 0.64) / 0.16) * Math.PI);
          y -= (1.0 - absCos) * 0.018 * ridgeEnv;
          z += ridgeEnv * 0.014 * (1.0 - absCos * 0.5);
        }
      } else {
        z = sinT * rzBack * (1.0 - Math.pow(absCos, 2.2) * 0.08);
        if (t < 0.28) {
          y -= (0.28 - t) * 0.14 * (1 - absCos * 0.45);
        }
      }

      vertices.push(x, y, z);
      uvs.push(j / cols, t);
    }
  }

  const topPoleIdx = vertices.length / 3;
  vertices.push(0, 0.48, -0.02);
  uvs.push(0.5, 1);

  const stride = cols + 1;
  for (let j = 0; j < cols; j += 1) {
    indices.push(0, 1 + j, 1 + j + 1);
  }
  for (let i = 0; i < rows - 2; i += 1) {
    const rowA = 1 + i * stride;
    const rowB = 1 + (i + 1) * stride;
    for (let j = 0; j < cols; j += 1) {
      const a = rowA + j;
      const b = rowB + j;
      const c = rowB + j + 1;
      const d = rowA + j + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }
  const lastRingStart = 1 + (rows - 2) * stride;
  for (let j = 0; j < cols; j += 1) {
    indices.push(lastRingStart + j, topPoleIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedTorsoGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.24 : 1.0;
  // Continuous organic anime torso with pectoral breadth, subtle rib taper, waist crease & hip skirt transition
  const pts = [
    new THREE.Vector2(0.0, -0.35),
    new THREE.Vector2(0.255 * s, -0.33),
    new THREE.Vector2(0.275 * s, -0.22),
    new THREE.Vector2(0.224 * s, -0.08),
    new THREE.Vector2(0.252 * s, 0.03),
    new THREE.Vector2(0.292 * s, 0.14),
    new THREE.Vector2(0.278 * s, 0.23),
    new THREE.Vector2(0.186 * s, 0.3),
    new THREE.Vector2(0.118, 0.34),
    new THREE.Vector2(0.0, 0.35),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(1.08, 1.0, 0.82);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedNeckGeo(): THREE.BufferGeometry {
  // Compact organic chibi neck seamlessly seating torso collar into jawline
  const pts = [
    new THREE.Vector2(0.0, -0.08),
    new THREE.Vector2(0.132, -0.068),
    new THREE.Vector2(0.1, -0.015),
    new THREE.Vector2(0.095, 0.045),
    new THREE.Vector2(0.106, 0.102),
    new THREE.Vector2(0.0, 0.115),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.scale(1.02, 1.0, 0.92);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedSleeveArmGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.2 : 1.0;
  // Smooth continuous anime arm from rounded deltoid -> natural bicep -> slim elbow -> contoured wrist (no stacked beads)
  const pts = [
    new THREE.Vector2(0.0, -0.265),
    new THREE.Vector2(0.072 * s, -0.258),
    new THREE.Vector2(0.086 * s, -0.2),
    new THREE.Vector2(0.098 * s, -0.125),
    new THREE.Vector2(0.092 * s, -0.055),
    new THREE.Vector2(0.112 * s, 0.025),
    new THREE.Vector2(0.092 * s, 0.068),
    new THREE.Vector2(0.0, 0.082),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.scale(1.02, 1.0, 0.96);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedLegGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.16 : 1.0;
  // Continuous organic anime pant leg: hip flare -> muscular thigh/gi fold -> tapered ankle seated inside boot cuff
  const pts = [
    new THREE.Vector2(0.0, -0.345),
    new THREE.Vector2(0.082 * s, -0.335),
    new THREE.Vector2(0.112 * s, -0.255),
    new THREE.Vector2(0.126 * s, -0.175),
    new THREE.Vector2(0.132 * s, -0.08),
    new THREE.Vector2(0.136 * s, 0.01),
    new THREE.Vector2(0.0, 0.065),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBootGeo(): THREE.BufferGeometry {
  // Organic sculpted anime combat boot with curved ankle collar, instep arch, rounded toe & clean profile
  const shape = new THREE.Shape();
  shape.moveTo(-0.098, -0.042);
  shape.lineTo(0.108, -0.042);
  shape.quadraticCurveTo(0.195, -0.032, 0.196, 0.026);
  shape.quadraticCurveTo(0.174, 0.086, 0.066, 0.094);
  shape.quadraticCurveTo(0.005, 0.132, -0.072, 0.138);
  shape.quadraticCurveTo(-0.116, 0.112, -0.106, 0.01);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.134,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.032,
    bevelSegments: 5,
    curveSegments: 12,
  });
  geo.center();
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createArmSleeveCapGeo(): THREE.BufferGeometry {
  // Flowing flared martial-arts gi / t-shirt short sleeve fold hugging deltoid
  const pts = [
    new THREE.Vector2(0.0, -0.095),
    new THREE.Vector2(0.124, -0.082),
    new THREE.Vector2(0.136, -0.045),
    new THREE.Vector2(0.132, 0.012),
    new THREE.Vector2(0.11, 0.062),
    new THREE.Vector2(0.0, 0.082),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.computeVertexNormals();
  return geo;
}

function createBowlCrownGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.1),
    new THREE.Vector2(0.432, 0.12),
    new THREE.Vector2(0.448, 0.22),
    new THREE.Vector2(0.406, 0.36),
    new THREE.Vector2(0.22, 0.455),
    new THREE.Vector2(0.0, 0.475),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function createBowlBangPlateGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.074, -0.088);
  shape.lineTo(0.074, -0.088);
  shape.lineTo(0.072, 0.088);
  shape.lineTo(-0.072, 0.088);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBootSoleGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.115, -0.024);
  shape.lineTo(0.135, -0.024);
  shape.quadraticCurveTo(0.208, -0.016, 0.205, 0.024);
  shape.quadraticCurveTo(0.18, 0.042, 0.06, 0.04);
  shape.lineTo(-0.085, 0.042);
  shape.quadraticCurveTo(-0.13, 0.032, -0.115, -0.024);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.156,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.center();
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBeltBuckleGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.075, -0.048);
  shape.lineTo(0.075, -0.048);
  shape.quadraticCurveTo(0.095, 0, 0.075, 0.048);
  shape.lineTo(-0.075, 0.048);
  shape.quadraticCurveTo(-0.095, 0, -0.075, -0.048);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBracerGeo(): THREE.BufferGeometry {
  // Snug contoured anime forearm wristband / shin warmer cuff (zero sharp shelf)
  const pts = [
    new THREE.Vector2(0.0, -0.078),
    new THREE.Vector2(0.088, -0.074),
    new THREE.Vector2(0.104, -0.025),
    new THREE.Vector2(0.112, 0.035),
    new THREE.Vector2(0.102, 0.072),
    new THREE.Vector2(0.0, 0.08),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedFistGeo(): THREE.BufferGeometry {
  // Organic sculpted anime fist/hand (ZERO IcosahedronGeometry / SphereGeometry):
  // Tapered wrist -> rounded palm swell -> curled knuckle ridge & thumb contour
  const rows = 14;
  const cols = 20;
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  vertices.push(0, -0.098, 0.008);
  uvs.push(0.5, 0);

  for (let i = 1; i < rows; i += 1) {
    const t = i / rows;
    const y = -0.094 + t * 0.186;
    const env = Math.sin(t * Math.PI);
    const rx = 0.046 + env * 0.048;
    const rz = 0.044 + env * 0.056;
    for (let j = 0; j <= cols; j += 1) {
      const th = (j / cols) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      let x = cosT * rx;
      let z = sinT * rz;
      // Subtle curled finger knuckles forward (+Z) and thumb bulge (+X/+Z)
      if (sinT > 0 && t > 0.25 && t < 0.78) {
        z += sinT * 0.018;
      }
      if (cosT > 0.4 && t > 0.4 && t < 0.85) {
        x += 0.015 * Math.sin(((t - 0.4) / 0.45) * Math.PI);
      }
      vertices.push(x, y, z);
      uvs.push(j / cols, t);
    }
  }

  const topIdx = vertices.length / 3;
  vertices.push(0, 0.096, 0);
  uvs.push(0.5, 1);

  const stride = cols + 1;
  for (let j = 0; j < cols; j += 1) indices.push(0, 1 + j, 1 + j + 1);
  for (let i = 0; i < rows - 2; i += 1) {
    const rA = 1 + i * stride;
    const rB = 1 + (i + 1) * stride;
    for (let j = 0; j < cols; j += 1) {
      indices.push(rA + j, rB + j, rA + j + 1);
      indices.push(rB + j, rB + j + 1, rA + j + 1);
    }
  }
  const lastR = 1 + (rows - 2) * stride;
  for (let j = 0; j < cols; j += 1) indices.push(lastR + j, topIdx, lastR + j + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createAnimeNoseWedgeGeo(): THREE.BufferGeometry {
  // Crisp sculpted 3D anime nose bridge ridge with clean cel-shadow silhouette
  const shape = new THREE.Shape();
  shape.moveTo(-0.009, -0.015);
  shape.quadraticCurveTo(0, -0.022, 0.009, -0.015);
  shape.quadraticCurveTo(0.0046, 0.01, 0, 0.03);
  shape.quadraticCurveTo(-0.0046, 0.01, -0.009, -0.015);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.0048,
    bevelSize: 0.0032,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createBrowStripGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.065, -0.011);
  shape.quadraticCurveTo(0, 0.016, 0.068, -0.004);
  shape.lineTo(0.062, 0.014);
  shape.quadraticCurveTo(0, 0.032, -0.062, 0.008);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createCapVisorBrimGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.24, 0);
  shape.quadraticCurveTo(0, 0.24, 0.24, 0);
  shape.quadraticCurveTo(0, 0.07, -0.24, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createTurtleShellGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const rx = Math.cos(a) * 0.36;
    const ry = Math.sin(a) * 0.42;
    if (i === 0) shape.moveTo(rx, ry);
    else shape.lineTo(rx, ry);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createFlaredCoatSkirtGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.22 : 1.0;
  // Open-front flared coat / haori skirt wrapping around back & sides (bottom-to-top outward normals)
  const pts = [
    new THREE.Vector2(0.41 * s, -0.32),
    new THREE.Vector2(0.36 * s, -0.18),
    new THREE.Vector2(0.3 * s, 0.0),
    new THREE.Vector2(0.25 * s, 0.14),
  ];
  const geo = new THREE.LatheGeometry(pts, 24, 0.42, Math.PI * 2 - 0.84);
  geo.scale(1.06, 1.0, 0.88);
  geo.computeVertexNormals();
  return geo;
}

function createStandingCollarGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.2, -0.04),
    new THREE.Vector2(0.23, 0.06),
    new THREE.Vector2(0.25, 0.15),
  ];
  const geo = new THREE.LatheGeometry(pts, 20, 0.48, Math.PI * 2 - 0.96);
  geo.computeVertexNormals();
  return geo;
}

function createLapelGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.22);
  shape.quadraticCurveTo(0.08, 0.14, 0.07, -0.06);
  shape.quadraticCurveTo(0.06, -0.22, 0.01, -0.28);
  shape.lineTo(-0.05, -0.26);
  shape.quadraticCurveTo(-0.03, 0.0, -0.04, 0.2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createShoulderPauldronGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.14, -0.02);
  shape.quadraticCurveTo(0.0, 0.12, 0.16, 0.03);
  shape.quadraticCurveTo(0.15, -0.05, 0.0, -0.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createCurvedBladeGeo(length: number, width: number, curveAmt: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(curveAmt * 0.5, length * 0.55, curveAmt, length);
  shape.quadraticCurveTo(curveAmt - width * 0.35, length * 0.88, -width, length * 0.12);
  shape.lineTo(-width * 0.7, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedWingGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.28, 0.32, 0.62, 0.24);
  shape.quadraticCurveTo(0.48, 0.06, 0.54, -0.06);
  shape.quadraticCurveTo(0.36, -0.1, 0.4, -0.22);
  shape.quadraticCurveTo(0.18, -0.16, 0, -0.14);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.computeVertexNormals();
  return geo;
}

function createSculptedEarGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, 0.055, 0.085, 0, Math.PI * 2, false, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createPointedEarGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, -0.05);
  shape.quadraticCurveTo(0.06, -0.04, 0.14, 0.12);
  shape.quadraticCurveTo(0.03, 0.08, -0.04, 0.04);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createStrawHatGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.4, -0.01),
    new THREE.Vector2(0.7, -0.06),
    new THREE.Vector2(0.71, -0.045),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.41, 0.03),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.18, 0.21),
    new THREE.Vector2(0.0, 0.22),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedAuraFlameGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.11, 0);
  shape.quadraticCurveTo(-0.16, 0.35, -0.04, 0.72);
  shape.quadraticCurveTo(0.05, 0.92, 0.02, 1.08);
  shape.quadraticCurveTo(0.14, 0.68, 0.11, 0.28);
  shape.quadraticCurveTo(0.1, 0.08, 0.08, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an organic tapered, curved 3D anime hair lock along a 3D CatmullRom spline.
 * Full rounded 3D cross-section + smooth swell & sharp tapered tip.
 */
function createHairLockGeo(
  points: Array<[number, number, number]>,
  baseR: number,
  midR: number,
  tipR = 0.009,
  squash = 0.62,
  tubularSegs = 12,
  radialSegs = 12,
  bladeMode = true
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i += 1) {
    const t = i / tubularSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth anime strand taper: subtle root -> crisp narrow razor tip
    const r =
      t < 0.28
        ? THREE.MathUtils.lerp(baseR, midR, t / 0.28)
        : THREE.MathUtils.lerp(midR, tipR, Math.pow((t - 0.28) / 0.72, 1.12));

    for (let j = 0; j <= radialSegs; j += 1) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      let xFactor = cosA;
      let yFactor = sinA * squash;
      if (bladeMode) {
        // Faceted cel-shaded anime hair blade: sleek lateral edge + slightly flattened underside + sculpted ridge
        xFactor = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.86);
        yFactor =
          sinA >= 0
            ? Math.pow(sinA, 0.72) * squash * 1.08
            : -Math.pow(-sinA, 0.88) * squash * 0.56;
      }
      const vx = pt.x + (N.x * xFactor + B.x * yFactor) * r;
      const vy = pt.y + (N.y * xFactor + B.y * yFactor) * r;
      const vz = pt.z + (N.z * xFactor + B.z * yFactor) * r;
      vertices.push(vx, vy, vz);
      uvs.push(j / radialSegs, t);
    }
  }

  const stride = radialSegs + 1;
  // CCW outward body triangles
  for (let i = 0; i < tubularSegs; i += 1) {
    for (let j = 0; j < radialSegs; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Cap base and tip cleanly with CCW outward winding
  const baseCenterIdx = vertices.length / 3;
  const startPt = curve.getPointAt(0);
  vertices.push(startPt.x, startPt.y, startPt.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegs; j += 1) {
    indices.push(baseCenterIdx, j, j + 1);
  }

  const tipCenterIdx = vertices.length / 3;
  const endPt = curve.getPointAt(1);
  vertices.push(endPt.x, endPt.y, endPt.z);
  uvs.push(0.5, 1);
  const lastRow = tubularSegs * stride;
  for (let j = 0; j < radialSegs; j += 1) {
    indices.push(lastRow + j, lastRow + j + 1, tipCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedEnergyShellGeo(): THREE.BufferGeometry {
  // Smooth organic energy dome / ki aura shell (LatheGeometry, zero SphereGeometry/IcosahedronGeometry)
  const pts: THREE.Vector2[] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const ang = -Math.PI * 0.5 + t * Math.PI;
    const r = Math.max(0.0, Math.cos(ang));
    const y = Math.sin(ang);
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedOrbGeo(): THREE.BufferGeometry {
  // Smooth rounded anime orb / gem / earring bead / nose tip via LatheGeometry (zero Icosahedron/Sphere primitives)
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const ang = -Math.PI * 0.5 + t * Math.PI;
    pts.push(new THREE.Vector2(Math.max(0, Math.cos(ang)), Math.sin(ang)));
  }
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedRingBandGeo(tubeRatio = 0.14): THREE.BufferGeometry {
  // Smooth closed CatmullRom TubeGeometry band (replaces TorusGeometry donuts cleanly)
  const segs = 24;
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
  }
  const curve = new THREE.CatmullRomCurve3(ringPts, true);
  const geo = new THREE.TubeGeometry(curve, 36, tubeRatio, 12, true);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedMedalDiscGeo(): THREE.BufferGeometry {
  // Rounded beveled medallion / chest crest / lens disc (LatheGeometry, zero CylinderGeometry)
  const pts = [
    new THREE.Vector2(0.0, -0.24),
    new THREE.Vector2(0.88, -0.24),
    new THREE.Vector2(1.0, -0.11),
    new THREE.Vector2(1.0, 0.11),
    new THREE.Vector2(0.88, 0.24),
    new THREE.Vector2(0.0, 0.24),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedTaperedRodGeo(): THREE.BufferGeometry {
  // Smooth beveled cylindrical rod with rounded ends for hilts, bamboo, staff shafts & bridge bars
  const pts = [
    new THREE.Vector2(0.0, -0.56),
    new THREE.Vector2(0.68, -0.52),
    new THREE.Vector2(0.96, -0.44),
    new THREE.Vector2(1.0, 0.0),
    new THREE.Vector2(0.96, 0.44),
    new THREE.Vector2(0.68, 0.52),
    new THREE.Vector2(0.0, 0.56),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedDiamondGemGeo(): THREE.BufferGeometry {
  // Faceted beveled anime crystal / gem / buckle emblem (ExtrudeGeometry, zero OctahedronGeometry)
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.0);
  shape.lineTo(0.82, 0.08);
  shape.lineTo(0.56, -0.82);
  shape.lineTo(0, -1.0);
  shape.lineTo(-0.56, -0.82);
  shape.lineTo(-0.82, 0.08);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.24,
    bevelSize: 0.16,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedCurvedBarGeo(): THREE.BufferGeometry {
  // Smooth beveled strap / earring / blade bar (ExtrudeGeometry, zero BoxGeometry)
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, 0.5, 0.5, 0, Math.PI * 2, false, 0);
  // Rounded rectangle via smooth spline
  const rect = new THREE.Shape();
  const hw = 0.46;
  const hh = 0.46;
  const r = 0.14;
  rect.moveTo(-hw + r, -hh);
  rect.lineTo(hw - r, -hh);
  rect.quadraticCurveTo(hw, -hh, hw, -hh + r);
  rect.lineTo(hw, hh - r);
  rect.quadraticCurveTo(hw, hh, hw - r, hh);
  rect.lineTo(-hw + r, hh);
  rect.quadraticCurveTo(-hw, hh, -hw, hh - r);
  rect.lineTo(-hw, -hh + r);
  rect.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  rect.closePath();
  const geo = new THREE.ExtrudeGeometry(rect, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBeltWrapGeo(): THREE.BufferGeometry {
  // Elliptical torso-hugging cloth sash / waistband (LatheGeometry scaled to match torso cross-section)
  const pts = [
    new THREE.Vector2(0.84, -0.055),
    new THREE.Vector2(0.98, -0.042),
    new THREE.Vector2(1.03, 0.0),
    new THREE.Vector2(0.98, 0.042),
    new THREE.Vector2(0.84, 0.055),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(1.08, 1.0, 0.85);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedCuffSleeveGeo(): THREE.BufferGeometry {
  // Smooth contoured wrist/boot/ankle collar sleeve that hugs limbs cleanly (no bulbous donut)
  const pts = [
    new THREE.Vector2(0.76, -0.045),
    new THREE.Vector2(0.98, -0.036),
    new THREE.Vector2(1.03, 0.0),
    new THREE.Vector2(0.99, 0.036),
    new THREE.Vector2(0.78, 0.045),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedSpottedHatGeo(): THREE.BufferGeometry {
  // Law's plush rounded northern hat with thick furry brim & soft dome crown (zero Cylinder/Torus)
  const pts = [
    new THREE.Vector2(0.32, -0.06),
    new THREE.Vector2(0.43, -0.055),
    new THREE.Vector2(0.47, 0.0),
    new THREE.Vector2(0.44, 0.06),
    new THREE.Vector2(0.39, 0.095),
    new THREE.Vector2(0.38, 0.21),
    new THREE.Vector2(0.28, 0.29),
    new THREE.Vector2(0.0, 0.315),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(1.02, 1.0, 0.96);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedStudentCapGeo(): THREE.BufferGeometry {
  // Jotaro's sculpted rounded-crown anime gakuran cap (zero CylinderGeometry)
  const pts = [
    new THREE.Vector2(0.34, -0.02),
    new THREE.Vector2(0.4, 0.02),
    new THREE.Vector2(0.41, 0.11),
    new THREE.Vector2(0.36, 0.19),
    new THREE.Vector2(0.2, 0.23),
    new THREE.Vector2(0.0, 0.24),
  ];
  const geo = new THREE.LatheGeometry(pts, 26);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedSandGourdGeo(): THREE.BufferGeometry {
  // Gaara's iconic twin-bulbous cracked anime sand gourd (LatheGeometry)
  const pts = [
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.18, -0.4),
    new THREE.Vector2(0.29, -0.24),
    new THREE.Vector2(0.25, -0.08),
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.23, 0.14),
    new THREE.Vector2(0.22, 0.28),
    new THREE.Vector2(0.1, 0.38),
    new THREE.Vector2(0.13, 0.43),
    new THREE.Vector2(0.0, 0.44),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedObiKnotGeo(): THREE.BufferGeometry {
  // Sculpted martial-arts cloth sash knot (for Goku/Gohan/Piccolo obi belt)
  const shape = new THREE.Shape();
  shape.moveTo(-0.072, -0.024);
  shape.quadraticCurveTo(-0.024, 0.048, 0, 0.036);
  shape.quadraticCurveTo(0.024, 0.048, 0.072, -0.024);
  shape.quadraticCurveTo(0.028, -0.046, 0, -0.032);
  shape.quadraticCurveTo(-0.028, -0.046, -0.072, -0.024);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedSashTailGeo(): THREE.BufferGeometry {
  // Flowing curved cloth sash ribbon fluttering downward from waist obi knot
  const shape = new THREE.Shape();
  shape.moveTo(-0.026, 0.18);
  shape.quadraticCurveTo(0.034, 0.18, 0.046, 0.04);
  shape.quadraticCurveTo(0.068, -0.1, 0.04, -0.22);
  shape.lineTo(-0.036, -0.2);
  shape.quadraticCurveTo(-0.014, -0.06, -0.026, 0.18);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSculptedTeardropOrbGeo(): THREE.BufferGeometry {
  // Organic teardrop ki-energy flame orb for fist ki, energy wisp, caster orbs
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.82),
    new THREE.Vector2(0.58, -0.68),
    new THREE.Vector2(0.96, -0.24),
    new THREE.Vector2(0.92, 0.25),
    new THREE.Vector2(0.56, 0.68),
    new THREE.Vector2(0.18, 0.96),
    new THREE.Vector2(0.0, 1.08),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

// Shared sculpted geometries (never disposed per fighter) — ZERO primitive Box/Cylinder/Sphere/Cone/Capsule/Octahedron/Torus
const GEO = {
  head: createSculptedAnimeHeadGeo('balanced'),
  headSharp: createSculptedAnimeHeadGeo('sharp_v'),
  headSquare: createSculptedAnimeHeadGeo('square_jaw'),
  headSlender: createSculptedAnimeHeadGeo('slender_oval'),
  hairCap: createSculptedHairCapGeo(),
  torso: createSculptedTorsoGeo(false),
  torsoBulky: createSculptedTorsoGeo(true),
  neck: createSculptedNeckGeo(),
  arm: createSculptedSleeveArmGeo(false),
  armBulky: createSculptedSleeveArmGeo(true),
  armSleeveCap: createArmSleeveCapGeo(),
  bowlCrown: createBowlCrownGeo(),
  bowlBangPlate: createBowlBangPlateGeo(),
  leg: createSculptedLegGeo(false),
  legBulky: createSculptedLegGeo(true),
  boot: createSculptedBootGeo(),
  bootSole: createSculptedBootSoleGeo(),
  beltBuckle: createSculptedBeltBuckleGeo(),
  bracer: createSculptedBracerGeo(),
  fist: createSculptedFistGeo(),
  noseWedge: createAnimeNoseWedgeGeo(),
  browStrip: createBrowStripGeo(),
  capBrim: createCapVisorBrimGeo(),
  turtleShell: createTurtleShellGeo(),
  coatSkirt: createFlaredCoatSkirtGeo(false),
  coatSkirtBulky: createFlaredCoatSkirtGeo(true),
  collar: createStandingCollarGeo(),
  lapel: createLapelGeo(),
  pauldron: createShoulderPauldronGeo(),
  katanaBlade: createCurvedBladeGeo(0.76, 0.045, 0.06),
  greatSwordBlade: createCurvedBladeGeo(0.95, 0.13, 0.04),
  wing: createSculptedWingGeo(),
  ear: createSculptedEarGeo(),
  pointedEar: createPointedEarGeo(),
  strawHat: createStrawHatGeo(),
  auraFlame: createCurvedAuraFlameGeo(),

  // Organic sculpted replacements for all accessory/VFX shapes
  energyShell: createSculptedEnergyShellGeo(),
  sculptedOrb: createSculptedOrbGeo(),
  teardropOrb: createSculptedTeardropOrbGeo(),
  medalDisc: createSculptedMedalDiscGeo(),
  taperedRod: createSculptedTaperedRodGeo(),
  diamondGem: createSculptedDiamondGemGeo(),
  curvedBar: createSculptedCurvedBarGeo(),
  ringBand: createSculptedRingBandGeo(0.14),
  thinRingBand: createSculptedRingBandGeo(0.085),
  beltWrap: createSculptedBeltWrapGeo(),
  cuffSleeve: createSculptedCuffSleeveGeo(),
  spottedHat: createSculptedSpottedHatGeo(),
  studentCap: createSculptedStudentCapGeo(),
  sandGourd: createSculptedSandGourdGeo(),
  obiKnot: createSculptedObiKnotGeo(),
  sashTail: createSculptedSashTailGeo(),
  plane: new THREE.PlaneGeometry(1, 1),

  lockGokuWing: createHairLockGeo(
    [[-0.04, 0, 0], [0.15, 0.09, -0.02], [0.34, 0.135, -0.05], [0.56, 0.045, -0.08]],
    0.152,
    0.12,
    0.009,
    0.58
  ),
  lockGokuCrest: createHairLockGeo(
    [[0.02, -0.05, 0.01], [-0.07, 0.15, -0.02], [-0.21, 0.36, -0.04], [-0.39, 0.49, -0.05]],
    0.195,
    0.152,
    0.012,
    0.66
  ),
  lockGokuNapeSpike: createHairLockGeo(
    [[0, 0.02, 0.04], [0.06, 0.0, -0.1], [0.13, 0.04, -0.22], [0.2, 0.11, -0.28]],
    0.118,
    0.088,
    0.012,
    0.72
  ),
  lockSaiyanMain: createHairLockGeo(
    [[0, -0.04, 0], [0.09, 0.17, -0.01], [0.22, 0.37, -0.04], [0.39, 0.54, -0.07]],
    0.168,
    0.126,
    0.009,
    0.6
  ),
  lockSaiyanBroad: createHairLockGeo(
    [[0, -0.04, 0], [0.11, 0.14, -0.02], [0.25, 0.28, -0.05], [0.4, 0.37, -0.08]],
    0.168,
    0.132,
    0.01,
    0.58
  ),
  lockSaiyanFlame: createHairLockGeo(
    [[0, -0.05, 0], [0.02, 0.22, -0.02], [-0.02, 0.45, -0.05], [0.01, 0.66, -0.03]],
    0.205,
    0.148,
    0.01,
    0.64
  ),
  lockSsj2Core: createHairLockGeo(
    [[0, -0.06, 0.02], [0.015, 0.18, -0.01], [-0.015, 0.41, -0.04], [0.01, 0.62, -0.03]],
    0.235,
    0.165,
    0.01,
    0.66
  ),
  lockSsj2Wing: createHairLockGeo(
    [[-0.03, -0.04, 0.02], [0.09, 0.18, -0.01], [0.22, 0.39, -0.04], [0.34, 0.56, -0.07]],
    0.195,
    0.138,
    0.009,
    0.62
  ),
  lockSsj2Flank: createHairLockGeo(
    [[-0.03, -0.02, 0.02], [0.13, 0.13, -0.01], [0.29, 0.27, -0.04], [0.43, 0.36, -0.07]],
    0.185,
    0.132,
    0.009,
    0.58
  ),
  lockSsj2CenterBang: createHairLockGeo(
    [[0, 0.21, -0.06], [0.012, 0.15, 0.095], [0.022, 0.01, 0.162], [0.01, -0.155, 0.136]],
    0.092,
    0.066,
    0.0075,
    0.46
  ),
  lockSsj2TempleBang: createHairLockGeo(
    [[0, 0.2, -0.04], [0.035, 0.11, 0.09], [0.058, -0.03, 0.138], [0.028, -0.175, 0.116]],
    0.078,
    0.056,
    0.007,
    0.48
  ),
  lockHairCrownFill: createHairLockGeo(
    [[0, -0.04, 0.04], [0.04, 0.08, 0.02], [0.1, 0.22, -0.02], [0.16, 0.32, -0.05]],
    0.19,
    0.145,
    0.022,
    0.68
  ),
  lockBangArch: createHairLockGeo(
    [[0, 0.2, -0.04], [0.01, 0.13, 0.095], [0.02, 0.01, 0.145], [0.01, -0.115, 0.126]],
    0.076,
    0.058,
    0.007,
    0.48
  ),
  lockBangSweep: createHairLockGeo(
    [[0, 0.2, -0.03], [0.05, 0.12, 0.095], [0.095, 0.0, 0.145], [0.06, -0.125, 0.122]],
    0.084,
    0.064,
    0.0075,
    0.46
  ),
  lockSideCurl: createHairLockGeo(
    [[0, 0.17, -0.02], [0.035, 0.0, 0.06], [0.042, -0.16, 0.1], [0.0, -0.32, 0.08]],
    0.082,
    0.064,
    0.008,
    0.52
  ),
  lockBackLayer: createHairLockGeo(
    [[0, 0.18, 0.02], [0.02, -0.02, -0.1], [0.04, -0.22, -0.14], [0.02, -0.44, -0.09]],
    0.168,
    0.136,
    0.012,
    0.62
  ),
  lockTwinLush: createHairLockGeo(
    [[0, 0, 0], [0.06, -0.1, -0.14], [0.1, -0.28, -0.22], [0.05, -0.52, -0.14]],
    0.136,
    0.15,
    0.012,
    0.76
  ),

  lockSweepUp: createHairLockGeo(
    [[0, 0, 0], [0.15, 0.14, 0.03], [0.32, 0.24, 0.0], [0.49, 0.21, -0.06]],
    0.165,
    0.128,
    0.01,
    0.64
  ),
  lockFlameUp: createHairLockGeo(
    [[0, -0.05, 0], [0.02, 0.21, -0.02], [-0.03, 0.44, -0.06], [0.0, 0.64, -0.03]],
    0.22,
    0.16,
    0.011,
    0.68
  ),
  lockSpikeOut: createHairLockGeo(
    [[0, -0.03, 0.02], [0.12, 0.16, -0.02], [0.24, 0.34, -0.06], [0.33, 0.49, -0.08]],
    0.162,
    0.124,
    0.009,
    0.64
  ),
  lockBangForehead: createHairLockGeo(
    [[0, 0.2, -0.04], [0.018, 0.14, 0.095], [0.026, 0.0, 0.152], [0.01, -0.138, 0.13]],
    0.082,
    0.06,
    0.0075,
    0.46
  ),
  lockSideDrape: createHairLockGeo(
    [[0, 0.14, -0.02], [0.035, -0.02, 0.06], [0.042, -0.18, 0.09], [0.015, -0.32, 0.07]],
    0.098,
    0.078,
    0.009,
    0.56
  ),
  lockBackFlow: createHairLockGeo(
    [[0, 0.14, 0.02], [0.02, -0.04, -0.1], [0.05, -0.24, -0.15], [0.03, -0.46, -0.12]],
    0.174,
    0.142,
    0.012,
    0.64
  ),
  lockPonytail: createHairLockGeo(
    [[0, 0, 0], [0, -0.08, -0.16], [0, -0.26, -0.24], [0, -0.48, -0.18]],
    0.14,
    0.155,
    0.013,
    0.78
  ),
  lockHornCurved: createHairLockGeo(
    [[0, 0, 0], [0.05, 0.12, 0.04], [0.09, 0.24, 0.08], [0.05, 0.35, 0.04]],
    0.068,
    0.05,
    0.01,
    0.94,
    12,
    10,
    false
  ),
  lockTailCurved: createHairLockGeo(
    [[0, 0, 0], [0.1, -0.06, -0.2], [0.24, 0.04, -0.34], [0.3, 0.22, -0.3]],
    0.068,
    0.058,
    0.022,
    0.95,
    12,
    10,
    false
  ),
  lightningBolt: createHairLockGeo(
    [
      [0, 0, 0],
      [0.085, 0.13, 0.04],
      [-0.035, 0.24, 0.01],
      [0.075, 0.39, -0.025],
    ],
    0.016,
    0.013,
    0.004,
    0.62,
    14,
    6,
    true
  ),
};

// Cached pure-3D conformal face/torso geometries, outlines, toon ramps & DataTextures (ZERO <canvas> / CanvasTexture)
const CONFORMAL_FACE_GEO_CACHE = new Map<string, THREE.BufferGeometry>();
const HEAD_FRONT_SAMPLES_CACHE = new Map<
  THREE.BufferGeometry,
  Array<{ x: number; y: number; z: number; nx: number; ny: number; nz: number }>
>();
const TORSO_SAMPLES_CACHE = new Map<
  THREE.BufferGeometry,
  {
    front: Array<{ x: number; y: number; z: number; nx: number; ny: number; nz: number }>;
    back: Array<{ x: number; y: number; z: number; nx: number; ny: number; nz: number }>;
  }
>();
const OUTLINE_GEO_CACHE = new Map<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
const MIRRORED_X_GEO_CACHE = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
const SHARED_OUTLINE_GEOS = new Set<THREE.BufferGeometry>();
const TOON_GRADIENT_CACHE = new Map<'skin' | 'hair' | 'cloth', THREE.DataTexture>();
let SHADOW_TEXTURE: THREE.DataTexture | null = null;
let AURA_RING_TEXTURE: THREE.DataTexture | null = null;

function getSmoothOutlineGeo(
  geo: THREE.BufferGeometry,
  localThickness: number
): THREE.BufferGeometry {
  const quantized = Math.max(0.004, Math.round(localThickness * 250) / 250);
  let byThick = OUTLINE_GEO_CACHE.get(geo);
  if (!byThick) {
    byThick = new Map();
    OUTLINE_GEO_CACHE.set(geo, byThick);
  }
  const existing = byThick.get(quantized);
  if (existing) return existing;

  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;

  // Average normals at shared vertex coordinates so UV/lathe seams never crack
  const accum = new Map<string, [number, number, number]>();
  for (let i = 0; i < posAttr.count; i += 1) {
    const key = `${Math.round(posAttr.getX(i) * 2000)}_${Math.round(
      posAttr.getY(i) * 2000
    )}_${Math.round(posAttr.getZ(i) * 2000)}`;
    const cur = accum.get(key);
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);
    if (cur) {
      cur[0] += nx;
      cur[1] += ny;
      cur[2] += nz;
    } else {
      accum.set(key, [nx, ny, nz]);
    }
  }

  const outPos = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 2000)}_${Math.round(y * 2000)}_${Math.round(z * 2000)}`;
    const sum = accum.get(key) || [normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i)];
    const len = Math.hypot(sum[0], sum[1], sum[2]) || 1;
    outPos[i * 3] = x + (sum[0] / len) * quantized;
    outPos[i * 3 + 1] = y + (sum[1] / len) * quantized;
    outPos[i * 3 + 2] = z + (sum[2] / len) * quantized;
  }

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  if (geo.index) {
    outGeo.setIndex(geo.index.clone());
  }

  byThick.set(quantized, outGeo);
  SHARED_OUTLINE_GEOS.add(outGeo);
  return outGeo;
}

/**
 * Produces an X-mirrored geometry with flipped triangle winding so mirrored
 * asymmetric hair locks, wings, lapels, and horns keep outward normals & FrontSide rendering.
 */
function getMirroredGeoX(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const existing = MIRRORED_X_GEO_CACHE.get(geo);
  if (existing) return existing;

  const cloned = geo.clone();
  const posAttr = cloned.attributes.position as THREE.BufferAttribute | undefined;
  if (posAttr) {
    for (let i = 0; i < posAttr.count; i += 1) {
      posAttr.setX(i, -posAttr.getX(i));
    }
    posAttr.needsUpdate = true;
  }

  const normAttr = cloned.attributes.normal as THREE.BufferAttribute | undefined;
  if (normAttr) {
    for (let i = 0; i < normAttr.count; i += 1) {
      normAttr.setX(i, -normAttr.getX(i));
    }
    normAttr.needsUpdate = true;
  }

  if (cloned.index) {
    const idx = cloned.index;
    const arr = idx.array;
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    idx.needsUpdate = true;
  } else if (posAttr) {
    // Flip vertex triplets for non-indexed geometries
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i + 8 < arr.length; i += 9) {
      for (let k = 0; k < 3; k += 1) {
        const tmp = arr[i + 3 + k];
        arr[i + 3 + k] = arr[i + 6 + k];
        arr[i + 6 + k] = tmp;
      }
    }
    posAttr.needsUpdate = true;
    cloned.computeVertexNormals();
  }

  MIRRORED_X_GEO_CACHE.set(geo, cloned);
  SHARED_OUTLINE_GEOS.add(cloned);
  return cloned;
}

function shiftHex(hex: string, delta: number): string {
  const clean = (hex || '#38BDF8').replace('#', '');
  if (clean.length !== 6) return '#38BDF8';
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return '#38BDF8';
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + delta));
  const b = Math.max(0, Math.min(255, (num & 0xff) + delta));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/**
 * Pushes any hex color toward vivid, saturated anime figurine tones so
 * characters never look muddy, washed-out, or gray under 3D lighting.
 */
function boostAnimeHex(
  hex: string,
  opts?: { minSat?: number; minLight?: number; maxLight?: number }
): string {
  const c = new THREE.Color(hex || '#38BDF8');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);

  const isNearNeutral = hsl.s < 0.14;
  if (isNearNeutral) {
    // Keep crisp anime white bright and ink black deep yet readable under 3D lighting
    const l =
      hsl.l > 0.72
        ? Math.min(0.96, Math.max(0.88, hsl.l))
        : hsl.l < 0.2
        ? Math.max(0.055, Math.min(0.115, hsl.l))
        : THREE.MathUtils.clamp(hsl.l, 0.28, 0.52);
    c.setHSL(hsl.h, hsl.s, l);
    return `#${c.getHexString()}`;
  }

  const boostedSat = Math.max(opts?.minSat ?? 0.9, Math.min(1.0, hsl.s * 1.4 + 0.18));
  const minL = opts?.minLight ?? 0.34;
  const maxL = opts?.maxLight ?? 0.66;
  const boostedLight = THREE.MathUtils.clamp(
    hsl.l < 0.32 ? hsl.l * 0.78 + 0.12 : hsl.l * 0.96 + 0.02,
    minL,
    maxL
  );
  c.setHSL(hsl.h, boostedSat, boostedLight);
  return `#${c.getHexString()}`;
}

/**
 * Preserves each character's curated anime skin tone without collapsing shades,
 * only softly protecting against chalk-white clipping under 3D lighting.
 */
function boostSkinToneHex(hex: string): string {
  const clean = (hex || '#F1C199').trim().toUpperCase();
  if (clean === '#FDE2C4' || clean === '#FDE6C4' || clean === '#FEF3C7') {
    return '#F0BE95';
  }
  const c = new THREE.Color(clean);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  // Preserve intentional non-human, alien, demon, bone, or stylized dark skin tones
  const isWarmHumanRange = hsl.h >= 0.012 && hsl.h <= 0.145 && hsl.s >= 0.16;
  if (isWarmHumanRange) {
    // Keep warm natural anime peach/tan skin without pumpkin-orange oversaturation under 3D lights
    const warmSat = THREE.MathUtils.clamp(hsl.s * 0.88, 0.36, 0.68);
    const warmLight = THREE.MathUtils.clamp(hsl.l * 0.99, 0.58, 0.8);
    c.setHSL(hsl.h, warmSat, warmLight);
    return `#${c.getHexString().toUpperCase()}`;
  }
  if (hsl.l > 0.93) {
    c.setHSL(hsl.h, hsl.s, 0.9);
    return `#${c.getHexString().toUpperCase()}`;
  }
  return clean;
}

function shiftHexWarm(hex: string, factor = 0.22): string {
  const c = new THREE.Color(hex || '#F1BE93');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  // Warm terracotta/peach bounce in shadows so skin never goes gray
  const warmHue = hsl.h > 0.04 && hsl.h < 0.16 ? Math.max(0.032, hsl.h - 0.022) : hsl.h;
  c.setHSL(warmHue, Math.min(1, hsl.s * 1.12 + 0.04), Math.max(0.18, hsl.l * factor));
  return `#${c.getHexString()}`;
}

function getToonGradient(kind: 'skin' | 'hair' | 'cloth'): THREE.DataTexture {
  const cached = TOON_GRADIENT_CACHE.get(kind);
  if (cached) return cached;

  const width = 64;
  const data = new Uint8Array(width);
  const smoothstep = (edge0: number, edge1: number, x: number) => {
    const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < width; i += 1) {
    const u = i / (width - 1);
    let val = 1.0;
    if (kind === 'skin') {
      // Crisp cel-shaded anime skin ramp: defined shadow plane -> warm lit skin -> clean highlight rim
      const s1 = smoothstep(0.32, 0.4, u);
      const s2 = smoothstep(0.83, 0.91, u);
      val = 0.56 + s1 * 0.34 + s2 * 0.1;
    } else if (kind === 'hair') {
      // Crisp three-band anime hair ramp with glossy anime band highlight
      const s1 = smoothstep(0.28, 0.36, u);
      const s2 = smoothstep(0.74, 0.82, u);
      val = 0.46 + s1 * 0.4 + s2 * 0.14;
    } else {
      // Three-band cel-shaded garment cloth ramp
      const s1 = smoothstep(0.3, 0.39, u);
      const s2 = smoothstep(0.78, 0.87, u);
      val = 0.5 + s1 * 0.38 + s2 * 0.12;
    }
    data[i] = Math.round(THREE.MathUtils.clamp(val, 0, 1) * 255);
  }

  const tex = new THREE.DataTexture(data, width, 1, THREE.RedFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  TOON_GRADIENT_CACHE.set(kind, tex);
  return tex;
}

export function getSoftShadowTexture(): THREE.DataTexture {
  if (SHADOW_TEXTURE) return SHADOW_TEXTURE;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.min(1, Math.hypot(dx, dy));
      let alpha = 0;
      if (r < 0.42) {
        alpha = THREE.MathUtils.lerp(0.95, 0.65, r / 0.42);
      } else if (r < 0.78) {
        alpha = THREE.MathUtils.lerp(0.65, 0.16, (r - 0.42) / 0.36);
      } else {
        alpha = THREE.MathUtils.lerp(0.16, 0, (r - 0.78) / 0.22);
      }
      const idx = (y * size + x) * 4;
      data[idx] = 2;
      data[idx + 1] = 6;
      data[idx + 2] = 23;
      data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  SHADOW_TEXTURE = tex;
  return tex;
}

export function getAuraRingTexture(): THREE.DataTexture {
  if (AURA_RING_TEXTURE) return AURA_RING_TEXTURE;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      let alpha = 0;
      if (r >= 0.28 && r < 0.58) {
        alpha = ((r - 0.28) / 0.3) * 0.2;
      } else if (r >= 0.58 && r < 0.82) {
        alpha = THREE.MathUtils.lerp(0.2, 0.85, (r - 0.58) / 0.24);
      } else if (r >= 0.82 && r <= 1.0) {
        alpha = THREE.MathUtils.lerp(0.85, 0, (r - 0.82) / 0.18);
      }
      if (Math.abs(r - 0.78) < 0.045) {
        const dashPhase = ((ang + Math.PI) / (Math.PI * 2)) * 16;
        if (dashPhase - Math.floor(dashPhase) < 0.62) {
          alpha = Math.max(alpha, 0.92);
        }
      }
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  AURA_RING_TEXTURE = tex;
  return tex;
}

const HEAD_GEO_ID_MAP = new WeakMap<THREE.BufferGeometry, number>();
let NEXT_HEAD_GEO_ID = 1;

function getHeadGeoTag(headGeo: THREE.BufferGeometry): number {
  let id = HEAD_GEO_ID_MAP.get(headGeo);
  if (!id) {
    id = NEXT_HEAD_GEO_ID;
    NEXT_HEAD_GEO_ID += 1;
    HEAD_GEO_ID_MAP.set(headGeo, id);
  }
  return id;
}

function getFrontHeadSamples(headGeo: THREE.BufferGeometry) {
  let samples = HEAD_FRONT_SAMPLES_CACHE.get(headGeo);
  if (samples) return samples;
  const pos = headGeo.attributes.position as THREE.BufferAttribute;
  const norm = headGeo.attributes.normal as THREE.BufferAttribute;
  samples = [];
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    if (z > 0.04) {
      samples.push({
        x: pos.getX(i),
        y: pos.getY(i),
        z,
        nx: norm ? norm.getX(i) : 0,
        ny: norm ? norm.getY(i) : 0,
        nz: norm ? norm.getZ(i) : 1,
      });
    }
  }
  HEAD_FRONT_SAMPLES_CACHE.set(headGeo, samples);
  return samples;
}

function sampleFrontHeadPointAndNormal(
  headGeo: THREE.BufferGeometry,
  x: number,
  y: number,
  zLift: number
): { px: number; py: number; pz: number; nx: number; ny: number; nz: number } {
  const samples = getFrontHeadSamples(headGeo);
  if (samples.length === 0) {
    return { px: x, py: y, pz: 0.29 + zLift, nx: 0, ny: 0, nz: 1 };
  }
  const best: Array<{ d2: number; idx: number }> = [];
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    const dx = s.x - x;
    const dy = s.y - y;
    const d2 = dx * dx + dy * dy;
    if (best.length < 8) {
      best.push({ d2, idx: i });
      if (best.length === 8) best.sort((a, b) => a.d2 - b.d2);
    } else if (d2 < best[7].d2) {
      best[7] = { d2, idx: i };
      best.sort((a, b) => a.d2 - b.d2);
    }
  }
  let wSum = 0;
  let zSum = 0;
  let nxSum = 0;
  let nySum = 0;
  let nzSum = 0;
  for (let k = 0; k < best.length; k += 1) {
    const s = samples[best[k].idx];
    const w = 1 / (best[k].d2 + 0.00015);
    wSum += w;
    zSum += s.z * w;
    nxSum += s.nx * w;
    nySum += s.ny * w;
    nzSum += s.nz * w;
  }
  const nLen = Math.hypot(nxSum, nySum, nzSum) || 1;
  const nx = nxSum / nLen;
  const ny = nySum / nLen;
  const nz = nzSum / nLen;
  const surfZ = zSum / wSum;
  return {
    px: x + nx * zLift,
    py: y + ny * zLift,
    pz: surfZ + nz * zLift,
    nx,
    ny,
    nz,
  };
}

function getTorsoSamples(torsoGeo: THREE.BufferGeometry) {
  let cached = TORSO_SAMPLES_CACHE.get(torsoGeo);
  if (cached) return cached;
  const pos = torsoGeo.attributes.position as THREE.BufferAttribute;
  const norm = torsoGeo.attributes.normal as THREE.BufferAttribute;
  const front: Array<{ x: number; y: number; z: number; nx: number; ny: number; nz: number }> = [];
  const back: Array<{ x: number; y: number; z: number; nx: number; ny: number; nz: number }> = [];
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    const sample = {
      x: pos.getX(i),
      y: pos.getY(i),
      z,
      nx: norm ? norm.getX(i) : 0,
      ny: norm ? norm.getY(i) : 0,
      nz: norm ? norm.getZ(i) : z >= 0 ? 1 : -1,
    };
    if (z >= -0.02) front.push(sample);
    if (z <= 0.02) back.push(sample);
  }
  cached = { front, back };
  TORSO_SAMPLES_CACHE.set(torsoGeo, cached);
  return cached;
}

function sampleTorsoPointAndNormal(
  torsoGeo: THREE.BufferGeometry,
  x: number,
  y: number,
  zLift: number,
  side: 'front' | 'back' = 'front'
): { px: number; py: number; pz: number; nx: number; ny: number; nz: number } {
  const all = getTorsoSamples(torsoGeo);
  const samples = side === 'front' ? all.front : all.back;
  if (samples.length === 0) {
    return {
      px: x,
      py: y,
      pz: (side === 'front' ? 0.22 : -0.22) + (side === 'front' ? zLift : -zLift),
      nx: 0,
      ny: 0,
      nz: side === 'front' ? 1 : -1,
    };
  }
  const best: Array<{ d2: number; idx: number }> = [];
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    const dx = s.x - x;
    const dy = s.y - y;
    const d2 = dx * dx + dy * dy;
    if (best.length < 6) {
      best.push({ d2, idx: i });
      if (best.length === 6) best.sort((a, b) => a.d2 - b.d2);
    } else if (d2 < best[5].d2) {
      best[5] = { d2, idx: i };
      best.sort((a, b) => a.d2 - b.d2);
    }
  }
  let wSum = 0;
  let zSum = 0;
  let nxSum = 0;
  let nySum = 0;
  let nzSum = 0;
  for (let k = 0; k < best.length; k += 1) {
    const s = samples[best[k].idx];
    const w = 1 / (best[k].d2 + 0.00025);
    wSum += w;
    zSum += s.z * w;
    nxSum += s.nx * w;
    nySum += s.ny * w;
    nzSum += s.nz * w;
  }
  const nLen = Math.hypot(nxSum, nySum, nzSum) || 1;
  const nx = nxSum / nLen;
  const ny = nySum / nLen;
  const nz = nzSum / nLen;
  const surfZ = zSum / wSum;
  return {
    px: x + nx * zLift,
    py: y + ny * zLift,
    pz: surfZ + nz * zLift,
    nx,
    ny,
    nz,
  };
}

function createConformalTorsoPatchGeo(
  torsoGeo: THREE.BufferGeometry,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotRad = 0,
  zLift = 0.009,
  thickness = 0.01,
  segs = 18,
  side: 'front' | 'back' = 'front'
): THREE.BufferGeometry {
  const key = `tpatch:${getHeadGeoTag(torsoGeo)}:${side}:${cx.toFixed(3)}:${cy.toFixed(3)}:${rx.toFixed(3)}:${ry.toFixed(3)}:${rotRad.toFixed(3)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}:${segs}`;
  const cached = CONFORMAL_FACE_GEO_CACHE.get(key);
  if (cached) return cached;

  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const positions: number[] = [];
  const indices: number[] = [];

  const cSample = sampleTorsoPointAndNormal(torsoGeo, cx, cy, zLift, side);
  positions.push(cSample.px, cSample.py, cSample.pz);

  const frontStart = 1;
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const u = Math.cos(a) * rx;
    const v = Math.sin(a) * ry;
    const sx = cx + u * cosR - v * sinR;
    const sy = cy + u * sinR + v * cosR;
    const pt = sampleTorsoPointAndNormal(torsoGeo, sx, sy, zLift, side);
    positions.push(pt.px, pt.py, pt.pz);
  }
  for (let i = 0; i < segs; i += 1) {
    const next = (i + 1) % segs;
    indices.push(0, frontStart + i, frontStart + next);
  }

  if (thickness > 0.0005) {
    const backStart = positions.length / 3;
    for (let i = 0; i < segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const u = Math.cos(a) * rx;
      const v = Math.sin(a) * ry;
      const sx = cx + u * cosR - v * sinR;
      const sy = cy + u * sinR + v * cosR;
      const pt = sampleTorsoPointAndNormal(torsoGeo, sx, sy, zLift - thickness, side);
      positions.push(pt.px, pt.py, pt.pz);
    }
    for (let i = 0; i < segs; i += 1) {
      const next = (i + 1) % segs;
      const f0 = frontStart + i;
      const f1 = frontStart + next;
      const b0 = backStart + i;
      const b1 = backStart + next;
      indices.push(f0, b0, f1);
      indices.push(f1, b0, b1);
    }
  }

  return finalizeConformalGeo(key, positions, indices);
}

function createConformalTorsoStripGeo(
  torsoGeo: THREE.BufferGeometry,
  pts: Array<[number, number]>,
  halfWidths: number | number[],
  zLift = 0.01,
  thickness = 0.01,
  side: 'front' | 'back' = 'front'
): THREE.BufferGeometry {
  const key = `tstrip:${getHeadGeoTag(torsoGeo)}:${side}:${pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}:${Array.isArray(halfWidths) ? halfWidths.map((w) => w.toFixed(3)).join(',') : halfWidths.toFixed(3)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}`;
  const cached = CONFORMAL_FACE_GEO_CACHE.get(key);
  if (cached) return cached;

  const n = pts.length;
  const fTop: number[] = [];
  const fBot: number[] = [];
  const bTop: number[] = [];
  const bBot: number[] = [];
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i += 1) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const tLen = Math.hypot(tx, ty) || 1;
    tx /= tLen;
    ty /= tLen;
    const nx = side === 'front' ? -ty : ty;
    const ny = side === 'front' ? tx : -tx;
    const hw = Array.isArray(halfWidths) ? halfWidths[i] : halfWidths;
    const topX = pts[i][0] + nx * hw;
    const topY = pts[i][1] + ny * hw;
    const botX = pts[i][0] - nx * hw;
    const botY = pts[i][1] - ny * hw;

    const pTop = sampleTorsoPointAndNormal(torsoGeo, topX, topY, zLift, side);
    const pBot = sampleTorsoPointAndNormal(torsoGeo, botX, botY, zLift, side);
    fTop.push(positions.length / 3);
    positions.push(pTop.px, pTop.py, pTop.pz);
    fBot.push(positions.length / 3);
    positions.push(pBot.px, pBot.py, pBot.pz);

    if (thickness > 0.0005) {
      const pbTop = sampleTorsoPointAndNormal(torsoGeo, topX, topY, zLift - thickness, side);
      const pbBot = sampleTorsoPointAndNormal(torsoGeo, botX, botY, zLift - thickness, side);
      bTop.push(positions.length / 3);
      positions.push(pbTop.px, pbTop.py, pbTop.pz);
      bBot.push(positions.length / 3);
      positions.push(pbBot.px, pbBot.py, pbBot.pz);
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    indices.push(fBot[i], fBot[i + 1], fTop[i]);
    indices.push(fTop[i], fBot[i + 1], fTop[i + 1]);
    if (thickness > 0.0005) {
      indices.push(fTop[i], fTop[i + 1], bTop[i]);
      indices.push(fTop[i + 1], bTop[i + 1], bTop[i]);
      indices.push(fBot[i + 1], fBot[i], bBot[i]);
      indices.push(fBot[i + 1], bBot[i], bBot[i + 1]);
    }
  }

  if (thickness > 0.0005 && n >= 2) {
    indices.push(fBot[0], fTop[0], bBot[0]);
    indices.push(fTop[0], bTop[0], bBot[0]);
    const last = n - 1;
    indices.push(fTop[last], fBot[last], bBot[last]);
    indices.push(fTop[last], bBot[last], bTop[last]);
  }

  return finalizeConformalGeo(key, positions, indices);
}

function finalizeConformalGeo(
  key: string,
  positions: number[],
  indices: number[]
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  SHARED_OUTLINE_GEOS.add(geo);
  CONFORMAL_FACE_GEO_CACHE.set(key, geo);
  return geo;
}

function createConformalDiscGeo(
  headGeo: THREE.BufferGeometry,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotRad: number,
  zLift: number,
  thickness = 0.004,
  segs = 20,
  clampFn?: (x: number, y: number) => [number, number],
  clampTag = ''
): THREE.BufferGeometry {
  const key = `disc:${getHeadGeoTag(headGeo)}:${cx.toFixed(4)}:${cy.toFixed(4)}:${rx.toFixed(4)}:${ry.toFixed(4)}:${rotRad.toFixed(3)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}:${segs}:${clampTag}`;
  const cached = CONFORMAL_FACE_GEO_CACHE.get(key);
  if (cached) return cached;

  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const positions: number[] = [];
  const indices: number[] = [];

  const [cpx, cpy] = clampFn ? clampFn(cx, cy) : [cx, cy];
  const cSample = sampleFrontHeadPointAndNormal(headGeo, cpx, cpy, zLift);
  positions.push(cSample.px, cSample.py, cSample.pz);

  const frontStart = 1;
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const u = Math.cos(a) * rx;
    const v = Math.sin(a) * ry;
    let sx = cx + u * cosR - v * sinR;
    let sy = cy + u * sinR + v * cosR;
    if (clampFn) {
      [sx, sy] = clampFn(sx, sy);
    }
    const pt = sampleFrontHeadPointAndNormal(headGeo, sx, sy, zLift);
    positions.push(pt.px, pt.py, pt.pz);
  }
  for (let i = 0; i < segs; i += 1) {
    const next = (i + 1) % segs;
    indices.push(0, frontStart + i, frontStart + next);
  }

  if (thickness > 0.0005) {
    const backStart = positions.length / 3;
    for (let i = 0; i < segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const u = Math.cos(a) * rx;
      const v = Math.sin(a) * ry;
      let sx = cx + u * cosR - v * sinR;
      let sy = cy + u * sinR + v * cosR;
      if (clampFn) {
        [sx, sy] = clampFn(sx, sy);
      }
      const pt = sampleFrontHeadPointAndNormal(headGeo, sx, sy, zLift - thickness);
      positions.push(pt.px, pt.py, pt.pz);
    }
    for (let i = 0; i < segs; i += 1) {
      const next = (i + 1) % segs;
      const f0 = frontStart + i;
      const f1 = frontStart + next;
      const b0 = backStart + i;
      const b1 = backStart + next;
      indices.push(f0, b0, f1);
      indices.push(f1, b0, b1);
    }
  }

  return finalizeConformalGeo(key, positions, indices);
}

function createConformalRingGeo(
  headGeo: THREE.BufferGeometry,
  cx: number,
  cy: number,
  rxInner: number,
  ryInner: number,
  rxOuter: number,
  ryOuter: number,
  rotRad: number,
  zLift: number,
  thickness = 0.003,
  segs = 24,
  clampFn?: (x: number, y: number) => [number, number],
  clampTag = ''
): THREE.BufferGeometry {
  const key = `ring:${getHeadGeoTag(headGeo)}:${cx.toFixed(4)}:${cy.toFixed(4)}:${rxInner.toFixed(4)}:${ryInner.toFixed(4)}:${rxOuter.toFixed(4)}:${ryOuter.toFixed(4)}:${rotRad.toFixed(3)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}:${segs}:${clampTag}`;
  const cached = CONFORMAL_FACE_GEO_CACHE.get(key);
  if (cached) return cached;

  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    let ix = cx + ca * rxInner * cosR - sa * ryInner * sinR;
    let iy = cy + ca * rxInner * sinR + sa * ryInner * cosR;
    let ox = cx + ca * rxOuter * cosR - sa * ryOuter * sinR;
    let oy = cy + ca * rxOuter * sinR + sa * ryOuter * cosR;
    if (clampFn) {
      [ix, iy] = clampFn(ix, iy);
      [ox, oy] = clampFn(ox, oy);
    }
    const pIn = sampleFrontHeadPointAndNormal(headGeo, ix, iy, zLift);
    const pOut = sampleFrontHeadPointAndNormal(headGeo, ox, oy, zLift);
    positions.push(pIn.px, pIn.py, pIn.pz);
    positions.push(pOut.px, pOut.py, pOut.pz);
  }
  for (let i = 0; i < segs; i += 1) {
    const next = (i + 1) % segs;
    const in0 = i * 2;
    const out0 = i * 2 + 1;
    const in1 = next * 2;
    const out1 = next * 2 + 1;
    indices.push(in0, out0, out1);
    indices.push(in0, out1, in1);
  }

  if (thickness > 0.0005) {
    const backOffset = positions.length / 3;
    for (let i = 0; i < segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      let ix = cx + ca * rxInner * cosR - sa * ryInner * sinR;
      let iy = cy + ca * rxInner * sinR + sa * ryInner * cosR;
      let ox = cx + ca * rxOuter * cosR - sa * ryOuter * sinR;
      let oy = cy + ca * rxOuter * sinR + sa * ryOuter * cosR;
      if (clampFn) {
        [ix, iy] = clampFn(ix, iy);
        [ox, oy] = clampFn(ox, oy);
      }
      const pIn = sampleFrontHeadPointAndNormal(headGeo, ix, iy, zLift - thickness);
      const pOut = sampleFrontHeadPointAndNormal(headGeo, ox, oy, zLift - thickness);
      positions.push(pIn.px, pIn.py, pIn.pz);
      positions.push(pOut.px, pOut.py, pOut.pz);
    }
    for (let i = 0; i < segs; i += 1) {
      const next = (i + 1) % segs;
      const fOut0 = i * 2 + 1;
      const fOut1 = next * 2 + 1;
      const bOut0 = backOffset + i * 2 + 1;
      const bOut1 = backOffset + next * 2 + 1;
      indices.push(fOut0, bOut0, fOut1);
      indices.push(fOut1, bOut0, bOut1);

      const fIn0 = i * 2;
      const fIn1 = next * 2;
      const bIn0 = backOffset + i * 2;
      const bIn1 = backOffset + next * 2;
      indices.push(fIn1, bIn0, fIn0);
      indices.push(fIn1, bIn1, bIn0);
    }
  }

  return finalizeConformalGeo(key, positions, indices);
}

function createConformalRibbonGeo(
  headGeo: THREE.BufferGeometry,
  pts: Array<[number, number]>,
  halfWidths: number | number[],
  zLift: number,
  thickness = 0.005,
  keyTag = ''
): THREE.BufferGeometry {
  const key =
    keyTag ||
    `rib2:${getHeadGeoTag(headGeo)}:${pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}:${Array.isArray(halfWidths) ? halfWidths.map((w) => w.toFixed(4)).join(',') : halfWidths.toFixed(4)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}`;
  const cached = CONFORMAL_FACE_GEO_CACHE.get(key);
  if (cached) return cached;

  // Subdivide segments onto convex head surface so sparse 3-4pt brows & mouths never clip into mesh
  const subPts: Array<[number, number]> = [];
  const subWidths: number[] = [];
  const subSteps = 4;
  for (let i = 0; i < pts.length; i += 1) {
    const hw0 = Array.isArray(halfWidths) ? halfWidths[Math.min(i, halfWidths.length - 1)] : halfWidths;
    if (i === pts.length - 1) {
      subPts.push(pts[i]);
      subWidths.push(hw0);
    } else {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const hw1 = Array.isArray(halfWidths) ? halfWidths[Math.min(i + 1, halfWidths.length - 1)] : halfWidths;
      for (let s = 0; s < subSteps; s += 1) {
        const t = s / subSteps;
        subPts.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]);
        subWidths.push(hw0 + (hw1 - hw0) * t);
      }
    }
  }

  const n = subPts.length;
  const fTop: number[] = [];
  const fBot: number[] = [];
  const bTop: number[] = [];
  const bBot: number[] = [];
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i += 1) {
    const prev = subPts[Math.max(0, i - 1)];
    const next = subPts[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const tLen = Math.hypot(tx, ty) || 1;
    tx /= tLen;
    ty /= tLen;
    const nx = -ty;
    const ny = tx;
    const hw = subWidths[i];
    const topX = subPts[i][0] + nx * hw;
    const topY = subPts[i][1] + ny * hw;
    const botX = subPts[i][0] - nx * hw;
    const botY = subPts[i][1] - ny * hw;

    const pTop = sampleFrontHeadPointAndNormal(headGeo, topX, topY, zLift);
    const pBot = sampleFrontHeadPointAndNormal(headGeo, botX, botY, zLift);
    fTop.push(positions.length / 3);
    positions.push(pTop.px, pTop.py, pTop.pz);
    fBot.push(positions.length / 3);
    positions.push(pBot.px, pBot.py, pBot.pz);

    if (thickness > 0.0005) {
      const pbTop = sampleFrontHeadPointAndNormal(headGeo, topX, topY, zLift - thickness);
      const pbBot = sampleFrontHeadPointAndNormal(headGeo, botX, botY, zLift - thickness);
      bTop.push(positions.length / 3);
      positions.push(pbTop.px, pbTop.py, pbTop.pz);
      bBot.push(positions.length / 3);
      positions.push(pbBot.px, pbBot.py, pbBot.pz);
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    indices.push(fBot[i], fBot[i + 1], fTop[i]);
    indices.push(fTop[i], fBot[i + 1], fTop[i + 1]);

    if (thickness > 0.0005) {
      indices.push(fTop[i], fTop[i + 1], bTop[i]);
      indices.push(fTop[i + 1], bTop[i + 1], bTop[i]);
      indices.push(fBot[i + 1], fBot[i], bBot[i]);
      indices.push(fBot[i + 1], bBot[i], bBot[i + 1]);
    }
  }

  if (thickness > 0.0005 && n >= 2) {
    indices.push(fBot[0], fTop[0], bBot[0]);
    indices.push(fTop[0], bTop[0], bBot[0]);
    const last = n - 1;
    indices.push(fTop[last], fBot[last], bBot[last]);
    indices.push(fTop[last], bBot[last], bTop[last]);
  }

  return finalizeConformalGeo(key, positions, indices);
}

interface EyeContourBuildResult {
  scleraGeo: THREE.BufferGeometry;
  topRidgePts: Array<[number, number]>;
  bottomRidgePts: Array<[number, number]>;
}

function makeAnimeEyeApertureClamp(
  side: -1 | 1,
  eyeShape: ChibiEyeShape,
  cx: number,
  cy: number,
  ew: number,
  eh: number
): (x: number, y: number) => [number, number] {
  // Pre-evaluate exact upper & lower eye aperture curves so iris/limbal/pupil never spill above upper lash
  const widthMult =
    eyeShape === 'cool'
      ? 1.07
      : eyeShape === 'demon'
      ? 1.06
      : eyeShape === 'wide'
      ? 1.02
      : 1.0;
  const maxHalfX = ew * widthMult * 0.92;
  return (x: number, y: number): [number, number] => {
    const clx = THREE.MathUtils.clamp(x, cx - maxHalfX, cx + maxHalfX);
    const ca = THREE.MathUtils.clamp((clx - cx) / (ew * widthMult), -0.96, 0.96);
    const sideSign = ca * side;
    const saAbs = Math.sqrt(Math.max(0.02, 1 - ca * ca));
    const tNorm = THREE.MathUtils.clamp((sideSign + 1) * 0.5, 0, 1);

    let topOff: number;
    let botOff: number;
    if (eyeShape === 'fierce') {
      topOff = eh * THREE.MathUtils.lerp(0.24, 0.92, tNorm) * Math.pow(saAbs, 0.4);
      botOff = -eh * THREE.MathUtils.lerp(0.72, 0.84, tNorm) * Math.pow(saAbs, 0.56);
    } else if (eyeShape === 'heroic') {
      topOff = eh * THREE.MathUtils.lerp(0.62, 0.96, tNorm) * Math.pow(saAbs, 0.52);
      botOff = -eh * 0.84 * Math.pow(saAbs, 0.72);
    } else if (eyeShape === 'cool') {
      topOff = eh * THREE.MathUtils.lerp(0.42, 0.78, tNorm) * Math.pow(saAbs, 0.46);
      botOff = -eh * 0.58 * Math.pow(saAbs, 0.66);
    } else if (eyeShape === 'wide') {
      topOff = eh * 1.08 * Math.pow(saAbs, 0.74);
      botOff = -eh * 0.94 * Math.pow(saAbs, 0.74);
    } else if (eyeShape === 'demon') {
      topOff = eh * 0.82 * Math.pow(saAbs, 0.58) + sideSign * eh * 0.3;
      botOff = -eh * 0.82 * Math.pow(saAbs, 0.58) + sideSign * eh * 0.26;
    } else {
      topOff = eh * 0.6 * Math.pow(saAbs, 0.58);
      botOff = -eh * 0.7 * Math.pow(saAbs, 0.78);
    }

    const minY = cy + botOff + 0.0025;
    const maxY = cy + topOff - 0.003;
    return [clx, THREE.MathUtils.clamp(y, minY, Math.max(minY, maxY))];
  };
}

function buildConformalAnimeEyeContour(
  headGeo: THREE.BufferGeometry,
  side: -1 | 1,
  eyeShape: ChibiEyeShape,
  cx: number,
  cy: number,
  ew: number,
  eh: number,
  zLift: number,
  thickness = 0.0045
): EyeContourBuildResult {
  const segs = 28;
  const ringPts: Array<[number, number]> = [];
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // sideSign > 0 means outer temple side; sideSign < 0 means inner nose-bridge side
    const sideSign = ca * side;
    let lx = ca * ew;
    let ly = sa * eh;

    if (eyeShape === 'fierce') {
      // Authentic DBZ / Shonen anime eye: sharp slanted straight upper brow-lid, crisp outer corner drop, firm lower rim
      if (sa >= 0) {
        const tNorm = THREE.MathUtils.clamp((sideSign + 1) * 0.5, 0, 1); // 0 inner -> 1 outer
        const lidSlope = THREE.MathUtils.lerp(0.24, 0.92, tNorm);
        ly = eh * lidSlope * Math.pow(Math.max(0.08, sa), 0.4);
        if (sideSign > 0.7) {
          lx = ca * ew * 0.96;
        }
      } else {
        const tNorm = THREE.MathUtils.clamp((sideSign + 1) * 0.5, 0, 1);
        const lowFlat = THREE.MathUtils.lerp(0.72, 0.84, tNorm);
        ly = -eh * lowFlat * Math.pow(-sa, 0.56);
      }
      // Crisp angular outer drop for DBZ trapezoid silhouette
      if (sideSign > 0.42 && sa < 0) {
        lx -= side * ew * 0.09 * (-sa);
      }
    } else if (eyeShape === 'heroic') {
      if (sa >= 0) {
        const tNorm = THREE.MathUtils.clamp((sideSign + 1) * 0.5, 0, 1);
        ly = eh * THREE.MathUtils.lerp(0.62, 0.96, tNorm) * Math.pow(Math.max(0.06, sa), 0.52);
      } else {
        ly = -eh * 0.84 * Math.pow(-sa, 0.72);
      }
    } else if (eyeShape === 'cool') {
      if (sa >= 0) {
        const tNorm = THREE.MathUtils.clamp((sideSign + 1) * 0.5, 0, 1);
        ly = eh * THREE.MathUtils.lerp(0.42, 0.78, tNorm) * Math.pow(Math.max(0.06, sa), 0.46);
      } else {
        ly = -eh * 0.58 * Math.pow(-sa, 0.66);
      }
      lx *= 1.07;
    } else if (eyeShape === 'wide') {
      ly = Math.sign(sa) * eh * (sa > 0 ? 1.08 : 0.94) * Math.pow(Math.abs(sa), 0.74);
      lx *= 1.02;
    } else if (eyeShape === 'demon') {
      ly = Math.sign(sa) * eh * 0.82 * Math.pow(Math.abs(sa), 0.58) + sideSign * eh * (sa > 0 ? 0.3 : 0.26);
      lx *= 1.06;
    } else if (eyeShape === 'deadpan') {
      if (sa >= 0) {
        ly = eh * 0.6 * Math.pow(Math.max(0.06, sa), 0.58);
      } else {
        ly = -eh * 0.7 * Math.pow(-sa, 0.78);
      }
    }

    ringPts.push([cx + lx, cy + ly]);
  }

  const key = `eye:${getHeadGeoTag(headGeo)}:${side}:${eyeShape}:${cx.toFixed(4)}:${cy.toFixed(4)}:${ew.toFixed(4)}:${eh.toFixed(4)}:${zLift.toFixed(4)}`;
  let scleraGeo = CONFORMAL_FACE_GEO_CACHE.get(key);
  if (!scleraGeo) {
    const positions: number[] = [];
    const indices: number[] = [];
    const cPt = sampleFrontHeadPointAndNormal(headGeo, cx, cy, zLift);
    positions.push(cPt.px, cPt.py, cPt.pz);

    const frontStart = 1;
    for (let i = 0; i < segs; i += 1) {
      const pt = sampleFrontHeadPointAndNormal(headGeo, ringPts[i][0], ringPts[i][1], zLift);
      positions.push(pt.px, pt.py, pt.pz);
    }
    for (let i = 0; i < segs; i += 1) {
      const next = (i + 1) % segs;
      indices.push(0, frontStart + i, frontStart + next);
    }

    const backStart = positions.length / 3;
    for (let i = 0; i < segs; i += 1) {
      const pt = sampleFrontHeadPointAndNormal(
        headGeo,
        ringPts[i][0],
        ringPts[i][1],
        zLift - thickness
      );
      positions.push(pt.px, pt.py, pt.pz);
    }
    for (let i = 0; i < segs; i += 1) {
      const next = (i + 1) % segs;
      indices.push(frontStart + i, backStart + i, frontStart + next);
      indices.push(frontStart + next, backStart + i, backStart + next);
    }
    scleraGeo = finalizeConformalGeo(key, positions, indices);
  }

  const topRidgePts: Array<[number, number]> = [];
  for (let i = 0; i <= segs / 2; i += 1) {
    topRidgePts.push(ringPts[i % segs]);
  }
  const bottomRidgePts: Array<[number, number]> = [];
  for (let i = segs / 2; i <= segs; i += 1) {
    bottomRidgePts.push(ringPts[i % segs]);
  }

  return { scleraGeo, topRidgePts, bottomRidgePts };
}

function makeFaceMat(
  colorHex: string,
  opts?: {
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  }
): THREE.MeshStandardMaterial | THREE.MeshToonMaterial {
  const mat = makeMat(colorHex, {
    surface: (opts?.metalness ?? 0) >= 0.45 ? 'metal' : 'cloth',
    roughness: opts?.roughness ?? 0.34,
    metalness: opts?.metalness ?? 0.04,
    clearcoat: opts?.clearcoat ?? 0,
    clearcoatRoughness: opts?.clearcoatRoughness ?? 0.2,
    envMapIntensity: 0.16,
    emissive: opts?.emissive ?? colorHex,
    emissiveIntensity: opts?.emissiveIntensity ?? 0.14,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
  });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  mat.polygonOffsetUnits = -2;
  mat.userData.skipHitFlash = true;
  return mat;
}

function addFaceLayer(
  headGroup: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  headGroup.add(mesh);
  return mesh;
}

interface FaceFeatures3DResult {
  browLeftGroup: THREE.Group | null;
  browRightGroup: THREE.Group | null;
  browBaseY: number;
  mouthDefaultGroup: THREE.Group | null;
  mouthActionGroup: THREE.Group | null;
  mouthHitGroup: THREE.Group | null;
  expressionTone: 'fierce' | 'calm' | 'cheerful' | 'menacing';
}

/**
 * Pure 3D Chibi Anime Facial Builder (ZERO <canvas> / CanvasTexture).
 * Every sclera, limbal ring, iris, pupil, specular catchlight, lash, brow,
 * nose, mouth, cheek shade, scar, and forehead mark is sculpted 3D geometry
 * conformed cleanly to the active ChibiHeadShape surface.
 */
function buildFaceFeatures3D(
  headGroup: THREE.Group,
  profile: ChibiVisualProfile,
  headGeo: THREE.BufferGeometry,
  skinMat: THREE.MeshStandardMaterial | THREE.MeshToonMaterial,
  _neckShadowSkinMat: THREE.MeshStandardMaterial | THREE.MeshToonMaterial,
  stageIndex: number,
  enhancedTorreSalas = false
): FaceFeatures3DResult {
  const mark = profile.facialMark || 'none';
  const cid = profile.charId;
  const eyeShape: ChibiEyeShape = profile.eyeShape || 'heroic';
  const richSkin = boostSkinToneHex(profile.skinColor);
  const darkSkinShadow = shiftHexWarm(richSkin, 0.54);

  const inkMat = makeFaceMat('#090D16', { roughness: 0.36, emissiveIntensity: 0.02 });
  const catchlightMat = makeFaceMat('#FFFFFF', {
    roughness: 0.06,
    clearcoat: 0.9,
    emissive: '#FFFFFF',
    emissiveIntensity: 0.78,
  });
  const mouthLineMat = makeFaceMat('#1E293B', { roughness: 0.42, emissiveIntensity: 0.02 });
  const teethMat = makeFaceMat('#FFFFFF', {
    roughness: 0.2,
    emissive: '#FFFFFF',
    emissiveIntensity: 0.22,
  });
  const tongueMat = makeFaceMat('#F43F5E', { roughness: 0.38, emissiveIntensity: 0.08 });
  const noseShadowMat = makeFaceMat(darkSkinShadow, { roughness: 0.65, emissiveIntensity: 0 });
  const blushMat = makeFaceMat('#FB7185', {
    roughness: 0.62,
    transparent: true,
    opacity: 0.18,
    emissiveIntensity: 0.04,
  });

  const isBlindfolded = profile.headgear === 'blindfold' && stageIndex < 2;
  const isFullBoarMask = profile.headgear === 'boar_mask';
  const isTobiMask = profile.headgear === 'tobi_mask';

  const isGokuChar = cid === 'goku';
  const eyeX =
    isGokuChar
      ? 0.146
      : eyeShape === 'fierce'
      ? 0.146
      : eyeShape === 'cool'
      ? 0.148
      : eyeShape === 'wide'
      ? 0.154
      : 0.15;
  const eyeY =
    isGokuChar
      ? -0.02
      : eyeShape === 'wide'
      ? -0.014
      : eyeShape === 'deadpan'
      ? -0.01
      : eyeShape === 'fierce'
      ? -0.024
      : -0.02;
  const ew =
    isGokuChar
      ? 0.129
      : eyeShape === 'wide'
      ? 0.124
      : eyeShape === 'fierce'
      ? 0.124
      : eyeShape === 'cool'
      ? 0.12
      : eyeShape === 'deadpan'
      ? 0.092
      : 0.122;
  const eh =
    isGokuChar && eyeShape === 'heroic'
      ? 0.11
      : isGokuChar
      ? 0.098
      : eyeShape === 'wide'
      ? 0.118
      : eyeShape === 'fierce'
      ? 0.092
      : eyeShape === 'cool'
      ? 0.084
      : eyeShape === 'deadpan'
      ? 0.064
      : 0.108;

  let browLeftGroup: THREE.Group | null = null;
  let browRightGroup: THREE.Group | null = null;
  let browBaseY = eyeY + eh * 0.9;
  let mouthDefaultGroup: THREE.Group | null = null;
  let mouthActionGroup: THREE.Group | null = null;
  let mouthHitGroup: THREE.Group | null = null;

  const vividEyeHex = boostAnimeHex(profile.eyeColor || '#1E293B', {
    minSat: 0.9,
    minLight: 0.34,
    maxLight: 0.72,
  });
  const irisBaseColor = new THREE.Color(profile.eyeColor || '#1E293B');
  const irisHsl = { h: 0, s: 0, l: 0 };
  irisBaseColor.getHSL(irisHsl);
  const isVeryDarkIris = irisHsl.l < 0.22;
  const irisFillHex = isVeryDarkIris ? (cid === 'goku' ? '#070A12' : '#0F172A') : vividEyeHex;
  const irisRingHex = isVeryDarkIris ? '#020617' : shiftHex(vividEyeHex, -66);
  const irisLowerHex = isVeryDarkIris ? (cid === 'goku' ? '#24324D' : '#334155') : shiftHex(vividEyeHex, 64);

  const defaultScleraHex =
    mark === 'majin_eyes' || mark === 'cyborg_eyes'
      ? '#0B0F19'
      : mark === 'six_eyes'
      ? '#E0F2FE'
      : mark === 'byakugan'
      ? '#FAF5FF'
      : '#FFFFFF';
  const scleraMat = makeFaceMat(defaultScleraHex, {
    roughness: 0.14,
    clearcoat: 0.4,
    emissive: defaultScleraHex === '#0B0F19' ? '#000000' : defaultScleraHex,
    emissiveIntensity: defaultScleraHex === '#0B0F19' ? 0 : 0.36,
  });
  const scleraShadowMat = makeFaceMat('#CBD5E1', {
    roughness: 0.28,
    emissive: '#94A3B8',
    emissiveIntensity: 0.1,
  });
  const darkScleraMat = makeFaceMat('#090D16', { roughness: 0.24, emissiveIntensity: 0 });

  const irisMat = makeFaceMat(irisFillHex, {
    roughness: 0.1,
    clearcoat: 0.75,
    emissive: irisFillHex,
    emissiveIntensity: isVeryDarkIris ? 0.05 : 0.4,
  });
  const irisRingMat = makeFaceMat(irisRingHex, { roughness: 0.22, emissiveIntensity: 0.04 });
  const irisLowerMat = makeFaceMat(irisLowerHex, {
    roughness: 0.14,
    emissive: irisLowerHex,
    emissiveIntensity: isVeryDarkIris ? 0.18 : 0.56,
  });
  const pupilMat = makeFaceMat('#02050A', { roughness: 0.1, emissiveIntensity: 0 });

  if (cid === 'goku' && stageIndex <= 1 && !isBlindfolded && !isFullBoarMask && !isTobiMask) {
    // Subtle anime cheek contour dashes matching the Base Goku turnaround sheet
    for (const side of [-1, 1] as const) {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[side * 0.182, -0.104], [side * 0.214, -0.096]],
          0.0028,
          0.0068,
          0.002
        ),
        noseShadowMat
      );
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[side * 0.19, -0.118], [side * 0.218, -0.111]],
          0.0025,
          0.0068,
          0.002
        ),
        noseShadowMat
      );
    }
  } else if (
    eyeShape === 'wide' &&
    cid !== 'goku' &&
    mark !== 'skull_face' &&
    mark !== 'hollow_mask' &&
    mark !== 'freezer_face' &&
    mark !== 'cell_face' &&
    !isFullBoarMask &&
    !isTobiMask
  ) {
    for (const side of [-1, 1] as const) {
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, side * 0.218, -0.108, 0.04, 0.017, 0, 0.0022, 0.002, 16),
        blushMat
      );
    }
  }

  // 1. Eyes + Irises + Pupils + Eyelashes + Eyelid Creases + Eyebrows
  if (!isBlindfolded && !isFullBoarMask && !isTobiMask) {
    if (mark === 'skull_face') {
      const socketMat = makeFaceMat('#090D16', { roughness: 0.5 });
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.145, -0.016, 0.092, 0.088, side * 0.12, 0.006, 0.006, 20),
          socketMat
        );
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.145, -0.016, 0.024, 0.024, 0, 0.01, 0.004, 14),
          catchlightMat
        );
      }
    } else if (mark === 'allmight_eyes') {
      const hollowMat = makeFaceMat('#05070D', { roughness: 0.45 });
      const glowCyan = makeFaceMat('#38BDF8', {
        roughness: 0.12,
        emissive: '#38BDF8',
        emissiveIntensity: 0.9,
      });
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.148, -0.012, 0.102, 0.068, side * 0.18, 0.006, 0.005, 18),
          hollowMat
        );
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.138, -0.014, 0.026, 0.02, 0, 0.011, 0.004, 14),
          glowCyan
        );
      }
    } else {
      for (const side of [-1, 1] as const) {
        const cx = side * eyeX;
        const cy = eyeY;

        if (side === 1 && profile.headgear === 'eyepatch') {
          const patchMat = makeFaceMat('#0F172A', { roughness: 0.5 });
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(headGeo, [[0.03, 0.135], [0.295, 0.185]], 0.014, 0.011, 0.004),
            patchMat
          );
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, cx, cy, 0.092, 0.082, 0, 0.011, 0.006, 18),
            patchMat
          );
          continue;
        }

        if (mark === 'zoro_scar' && side === 1) {
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(
              headGeo,
              [
                [cx - 0.072, cy + 0.004],
                [cx, cy - 0.012],
                [cx + 0.072, cy + 0.008],
              ],
              0.013,
              0.008,
              0.005
            ),
            inkMat
          );
          const scarMat = makeFaceMat('#991B1B', { roughness: 0.5 });
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(
              headGeo,
              [
                [cx - 0.012, cy + 0.125],
                [cx - 0.002, cy],
                [cx + 0.012, cy - 0.115],
              ],
              0.011,
              0.011,
              0.005
            ),
            scarMat
          );
          continue;
        }

        if (mark === 'sage_eyes') {
          const sageShadeMat = makeFaceMat('#EA580C', { roughness: 0.45, emissive: '#EA580C', emissiveIntensity: 0.12 });
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, cx, cy + 0.005, ew * 1.18, eh * 1.18, side * -0.14, 0.0038, 0.003, 18),
            sageShadeMat
          );
        }

        const isGhoulLeftEye = cid === 'kaneki' && side === 1;
        const isHollowLeft = mark === 'hollow_mask' && side === -1;
        const localScleraMat =
          isGhoulLeftEye || isHollowLeft || eyeShape === 'demon' ? darkScleraMat : scleraMat;

        const { scleraGeo, topRidgePts, bottomRidgePts } = buildConformalAnimeEyeContour(
          headGeo,
          side,
          eyeShape,
          cx,
          cy,
          ew,
          eh,
          0.0085,
          0.0055
        );
        addFaceLayer(headGroup, scleraGeo, localScleraMat);

        const eyeClamp = makeAnimeEyeApertureClamp(side, eyeShape, cx, cy, ew, eh);
        const eyeClampTag = `${side}:${eyeShape}:${cx.toFixed(3)}:${cy.toFixed(3)}:${ew.toFixed(3)}:${eh.toFixed(3)}`;

        // Subtle cool cel shadow beneath upper eyelid ridge so sclera has orbital depth
        if (localScleraMat === scleraMat && defaultScleraHex === '#FFFFFF') {
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(headGeo, topRidgePts.slice(1, -1), 0.011, 0.0094, 0.002),
            scleraShadowMat
          );
        }

        const isGokuEye = cid === 'goku';
        const ix =
          isGokuEye
            ? cx - side * 0.006
            : cx - side * (eyeShape === 'fierce' ? 0.012 : 0.008);
        const iy = eyeShape === 'fierce' ? cy - 0.001 : eyeShape === 'cool' ? cy - 0.001 : cy;
        const irx =
          eyeShape === 'deadpan'
            ? 0.027
            : isGokuEye
            ? 0.053
            : eyeShape === 'fierce'
            ? 0.046
            : eyeShape === 'cool'
            ? 0.047
            : eyeShape === 'heroic'
            ? 0.054
            : eyeShape === 'wide'
            ? 0.058
            : 0.047;
        const iry =
          eyeShape === 'deadpan'
            ? 0.028
            : isGokuEye
            ? 0.064
            : eyeShape === 'fierce'
            ? 0.052
            : eyeShape === 'cool'
            ? 0.05
            : eyeShape === 'heroic'
            ? 0.062
            : eyeShape === 'wide'
            ? 0.068
            : 0.052;

        const isRightRinnegan =
          mark === 'rinnegan' || (mark === 'sasuke_rinnegan' && side === 1);
        const isSharinganEye =
          mark === 'sharingan' ||
          mark === 'sharingan_tears' ||
          (mark === 'sasuke_rinnegan' && side === -1) ||
          (mark === 'kakashi_scar' && side === 1);
        const isHeteroRight = mark === 'heterochromia' && side === 1;
        const isHeteroLeft = mark === 'heterochromia' && side === -1;

        const localIrisMat = isGhoulLeftEye
          ? makeFaceMat('#EF4444', { emissive: '#DC2626', emissiveIntensity: 0.52 })
          : isHollowLeft
          ? makeFaceMat('#FACC15', { emissive: '#EAB308', emissiveIntensity: 0.56 })
          : isHeteroRight
          ? makeFaceMat('#FACC15', { emissive: '#EAB308', emissiveIntensity: 0.45 })
          : isHeteroLeft
          ? makeFaceMat('#0EA5E9', { emissive: '#0284C7', emissiveIntensity: 0.45 })
          : isRightRinnegan
          ? makeFaceMat('#A855F7', { emissive: '#9333EA', emissiveIntensity: 0.48 })
          : isSharinganEye
          ? makeFaceMat('#DC2626', { emissive: '#B91C1C', emissiveIntensity: 0.45 })
          : irisMat;

        if (mark === 'saitama_deadpan' || eyeShape === 'deadpan') {
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy, 0.024, 0.026, 0, 0.012, 0.004, 16, eyeClamp, eyeClampTag),
            pupilMat
          );
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix - 0.007, iy + 0.008, 0.0085, 0.0085, 0, 0.0148, 0.002, 10, eyeClamp, eyeClampTag),
            catchlightMat
          );
        } else {
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy, irx + 0.005, iry + 0.005, 0, 0.0108, 0.0032, 22, eyeClamp, eyeClampTag),
            irisRingMat
          );
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy, irx, iry, 0, 0.012, 0.0032, 22, eyeClamp, eyeClampTag),
            localIrisMat
          );
          // Upper-iris cel shadow crescent under the eyelash for authentic anime eye depth
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy + iry * 0.28, irx * 0.84, iry * 0.4, 0, 0.0128, 0.0024, 18, eyeClamp, eyeClampTag),
            irisRingMat
          );
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy - iry * 0.34, irx * 0.72, iry * 0.4, 0, 0.013, 0.0025, 18, eyeClamp, eyeClampTag),
            irisLowerMat
          );

          if (isRightRinnegan) {
            const rRingMat = makeFaceMat('#1E1B4B', { roughness: 0.3 });
            for (const rr of [0.36, 0.68]) {
              addFaceLayer(
                headGroup,
                createConformalRingGeo(
                  headGeo,
                  ix,
                  iy,
                  irx * rr,
                  iry * rr,
                  irx * (rr + 0.1),
                  iry * (rr + 0.1),
                  0,
                  0.0138,
                  0.002,
                  20,
                  eyeClamp,
                  eyeClampTag
                ),
                rRingMat
              );
            }
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, 0.015, 0.015, 0, 0.0145, 0.0025, 14, eyeClamp, eyeClampTag),
              pupilMat
            );
          } else if (isSharinganEye) {
            const sharRingMat = makeFaceMat('#090D16', { roughness: 0.28 });
            addFaceLayer(
              headGroup,
              createConformalRingGeo(
                headGeo,
                ix,
                iy,
                irx * 0.56,
                iry * 0.56,
                irx * 0.68,
                iry * 0.68,
                0,
                0.0138,
                0.002,
                18,
                eyeClamp,
                eyeClampTag
              ),
              sharRingMat
            );
            for (let t = 0; t < 3; t += 1) {
              const ang = (t * Math.PI * 2) / 3 + 0.3;
              addFaceLayer(
                headGroup,
                createConformalDiscGeo(
                  headGeo,
                  ix + Math.cos(ang) * irx * 0.62,
                  iy + Math.sin(ang) * iry * 0.62,
                  0.009,
                  0.009,
                  0,
                  0.0144,
                  0.002,
                  10,
                  eyeClamp,
                  eyeClampTag
                ),
                pupilMat
              );
            }
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, 0.017, 0.017, 0, 0.0145, 0.0025, 14, eyeClamp, eyeClampTag),
              pupilMat
            );
          } else if (mark === 'power_eyes') {
            const yellowMat = makeFaceMat('#FACC15', { emissive: '#FACC15', emissiveIntensity: 0.55 });
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, [[ix - 0.024, iy], [ix + 0.024, iy]], 0.0065, 0.0145, 0.002),
              yellowMat
            );
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, [[ix, iy - 0.024], [ix, iy + 0.024]], 0.0065, 0.0145, 0.002),
              yellowMat
            );
          } else if (mark === 'sage_eyes') {
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, [[ix - 0.028, iy], [ix + 0.028, iy]], 0.009, 0.0145, 0.003),
              pupilMat
            );
          } else if (eyeShape === 'demon' || mark === 'kurama_whiskers') {
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, 0.012, iry * 0.72, 0, 0.0142, 0.0025, 14, eyeClamp, eyeClampTag),
              pupilMat
            );
          } else if (mark !== 'byakugan') {
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, irx * 0.4, iry * 0.42, 0, 0.0142, 0.0025, 16, eyeClamp, eyeClampTag),
              pupilMat
            );
          }

          if (mark === 'six_eyes') {
            const sixGlowMat = makeFaceMat('#BAE6FD', { emissive: '#38BDF8', emissiveIntensity: 0.9 });
            addFaceLayer(
              headGroup,
              createConformalRingGeo(
                headGeo,
                ix,
                iy,
                irx * 0.72,
                iry * 0.72,
                irx * 0.9,
                iry * 0.9,
                0,
                0.0146,
                0.002,
                18,
                eyeClamp,
                eyeClampTag
              ),
              sixGlowMat
            );
          }

          if (mark !== 'blind_tears' && mark !== 'byakugan') {
            const isGokuBaseRefined = isGokuChar && stageIndex === 0 && enhancedTorreSalas;
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(
                headGeo,
                ix - 0.011,
                iy + iry * 0.27,
                isGokuBaseRefined ? 0.0112 : 0.013,
                isGokuBaseRefined ? 0.0116 : 0.0135,
                0,
                0.016,
                0.002,
                12,
                eyeClamp,
                eyeClampTag
              ),
              catchlightMat
            );
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(
                headGeo,
                ix + 0.012,
                iy - iry * 0.27,
                isGokuBaseRefined ? 0.0056 : 0.0072,
                isGokuBaseRefined ? 0.0056 : 0.0072,
                0,
                0.016,
                0.0018,
                10,
                eyeClamp,
                eyeClampTag
              ),
              catchlightMat
            );
          }
        }

        // Upper eyelash ribbon (crisp anime upper lid + angled outer DBZ/shonen corner return)
        const lashPts = [...topRidgePts];
        const outerPt = side < 0 ? lashPts[lashPts.length - 1] : lashPts[0];
        const hasSharpCornerReturn = eyeShape === 'fierce' || eyeShape === 'cool' || isGokuChar;
        if (side > 0) {
          lashPts.unshift([outerPt[0] + 0.017, outerPt[1] + 0.008]);
          if (hasSharpCornerReturn) {
            const outerCornerDrop: Array<[number, number]> = [
              [cx + ew * 0.96, cy + eh * 0.44],
              [cx + ew * 0.9, cy - eh * 0.42],
            ];
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, outerCornerDrop, [0.0074, 0.0052], 0.015, 0.004),
              inkMat
            );
          }
        } else {
          lashPts.push([outerPt[0] - 0.017, outerPt[1] + 0.008]);
          if (hasSharpCornerReturn) {
            const outerCornerDrop: Array<[number, number]> = [
              [cx - ew * 0.96, cy + eh * 0.44],
              [cx - ew * 0.9, cy - eh * 0.42],
            ];
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, outerCornerDrop, [0.0074, 0.0052], 0.015, 0.004),
              inkMat
            );
          }
        }
        const lashWidths = lashPts.map((_, idx) => {
          const mid = (lashPts.length - 1) * 0.5;
          const dist = Math.abs(idx - mid) / Math.max(1, mid);
          return (hasSharpCornerReturn ? 0.0175 : 0.0142) * (1 - dist * 0.34);
        });
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, lashPts, lashWidths, 0.0162, 0.0055),
          inkMat
        );

        // Crisp understated lower anime eye stroke
        const trimmedBottom =
          eyeShape === 'fierce'
            ? side > 0
              ? bottomRidgePts.slice(3, -4)
              : bottomRidgePts.slice(4, -3)
            : bottomRidgePts.slice(2, -2);
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, trimmedBottom, 0.0042, 0.0135, 0.0028),
          inkMat
        );

        if (eyeShape !== 'deadpan') {
          const creasePts: Array<[number, number]> = [
            [cx - side * (ew * 0.48), cy + eh * 0.9],
            [cx, cy + eh * 1.0],
            [cx + side * (ew * 0.52), cy + eh * 0.94],
          ];
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(headGeo, creasePts, 0.0036, 0.0085, 0.0022),
            noseShadowMat
          );
        }

        if (mark !== 'no_brow_ssj3') {
          const browBase = new THREE.Color(profile.hairColor || '#0F172A');
          const browHsl = { h: 0, s: 0, l: 0 };
          browBase.getHSL(browHsl);
          const browColor =
            profile.hairStyle === 'bald' || cid === 'saitama' || cid === 'piccolo'
              ? '#0F172A'
              : browHsl.l < 0.22 && browHsl.s < 0.28
              ? '#1C2029'
              : boostAnimeHex(profile.hairColor || '#0F172A', {
                  minSat: 0.72,
                  minLight: 0.24,
                  maxLight: 0.72,
                });
          const activeBrowHex = mark === 'rengoku_brows' ? '#DC2626' : browColor;
          const activeBrowHsl = { h: 0, s: 0, l: 0 };
          new THREE.Color(activeBrowHex).getHSL(activeBrowHsl);
          const needsInkBrowOutline = activeBrowHsl.l > 0.32;
          const browMat = makeFaceMat(activeBrowHex, {
            roughness: 0.34,
            emissive: activeBrowHex,
            emissiveIntensity: needsInkBrowOutline ? 0.24 : 0.08,
          });

          if (mark === 'sanji_brow') {
            addFaceLayer(
              headGroup,
              createConformalRingGeo(
                headGeo,
                cx - side * 0.03,
                cy + eh + 0.036,
                0.013,
                0.013,
                0.025,
                0.025,
                0,
                0.0155,
                0.0035,
                14
              ),
              browMat
            );
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(
                headGeo,
                [[cx - side * 0.03, cy + eh + 0.048], [cx + side * 0.082, cy + eh + 0.036]],
                0.008,
                0.0155,
                0.0035
              ),
              browMat
            );
          } else {
            const determinedBrow = eyeShape === 'fierce' || isGokuChar;
            const innerBrowX = side * (determinedBrow ? 0.026 : 0.045);
            const outerBrowX = side * (determinedBrow ? 0.258 : 0.24);
            const innerBrowY =
              determinedBrow
                ? cy + eh * (isGokuChar && eyeShape === 'heroic' ? 0.54 : 0.44)
                : eyeShape === 'cool' || eyeShape === 'demon'
                ? cy + eh * 0.72
                : cy + eh + 0.024;
            const midBrowX = side * 0.142;
            const midBrowY =
              determinedBrow ? cy + eh * 0.96 : cy + eh + 0.038;
            const outerBrowY =
              determinedBrow || eyeShape === 'demon'
                ? cy + eh * 1.3
                : eyeShape === 'deadpan'
                ? cy + eh + 0.02
                : cy + eh + 0.036;

            const browBaseHalf =
              mark === 'bushy_brows' || mark === 'rengoku_brows'
                ? 0.024
                : isGokuChar
                ? 0.02
                : eyeShape === 'fierce' || eyeShape === 'demon'
                ? 0.0185
                : 0.0145;

            const browPts: Array<[number, number]> =
              side < 0
                ? [[outerBrowX, outerBrowY], [midBrowX, midBrowY], [innerBrowX, innerBrowY]]
                : [[innerBrowX, innerBrowY], [midBrowX, midBrowY], [outerBrowX, outerBrowY]];
            const browWidths =
              side < 0
                ? [browBaseHalf * 0.48, browBaseHalf * 1.06, browBaseHalf * 1.18]
                : [browBaseHalf * 1.18, browBaseHalf * 1.06, browBaseHalf * 0.48];

            const browCenter = sampleFrontHeadPointAndNormal(headGeo, side * 0.142, cy + eh * 0.9, 0.016);
            const browGroup = new THREE.Group();
            browGroup.position.set(browCenter.px, browCenter.py, browCenter.pz);
            headGroup.add(browGroup);
            browBaseY = browCenter.py;
            if (side < 0) {
              browLeftGroup = browGroup;
            } else {
              browRightGroup = browGroup;
            }

            if (needsInkBrowOutline) {
              const browEdgeHex = shiftHex(activeBrowHex, -125);
              const browEdgeMat = makeFaceMat(browEdgeHex, { roughness: 0.4, emissiveIntensity: 0.02 });
              const bOutMesh = addFaceLayer(
                browGroup,
                createConformalRibbonGeo(
                  headGeo,
                  browPts,
                  browWidths.map((w) => w + 0.0024),
                  0.0154,
                  0.004
                ),
                browEdgeMat
              );
              bOutMesh.position.set(-browCenter.px, -browCenter.py, -browCenter.pz);
            }
            const bFillMesh = addFaceLayer(
              browGroup,
              createConformalRibbonGeo(headGeo, browPts, browWidths, 0.0168, 0.0052),
              browMat
            );
            bFillMesh.position.set(-browCenter.px, -browCenter.py, -browCenter.pz);

            // Crisp twin glabella brow-furrow crease lines on fierce, demon & Goku anime fighters
            if (eyeShape === 'fierce' || eyeShape === 'demon' || isGokuChar) {
              addFaceLayer(
                headGroup,
                createConformalRibbonGeo(
                  headGeo,
                  [
                    [side * 0.02, cy + eh * 0.48],
                    [side * 0.014, cy + eh * 1.04],
                  ],
                  0.0038,
                  0.011,
                  0.0024
                ),
                noseShadowMat
              );
            }
          }
        } else if (side === 1) {
          // SSJ3 heavy sculpted brow ridge without eyebrows
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(
              headGeo,
              [[-0.22, cy + eh * 0.8], [-0.08, cy + eh * 0.58], [0, cy + eh * 0.66], [0.08, cy + eh * 0.58], [0.22, cy + eh * 0.8]],
              0.018,
              0.0135,
              0.006
            ),
            noseShadowMat
          );
        }
      }
    }
  }

  // Optional 3D visor bar over eye line
  if (mark === 'visor' && !isFullBoarMask && !isTobiMask) {
    const visorColor = boostAnimeHex(profile.secondaryColor || '#38BDF8', {
      minSat: 0.85,
      minLight: 0.4,
      maxLight: 0.68,
    });
    const visorBarMat = makeFaceMat(visorColor, {
      roughness: 0.14,
      metalness: 0.55,
      emissive: visorColor,
      emissiveIntensity: 0.38,
    });
    addFaceLayer(
      headGroup,
      createConformalRibbonGeo(headGeo, [[-0.24, -0.016], [0, -0.018], [0.24, -0.016]], 0.036, 0.016, 0.01),
      visorBarMat
    );
  }

  // 2. Sculpted 3D Anime Nose anchored cleanly onto the front facial plane (shares headSkinMat for consistent hit-flash)
  if (!isFullBoarMask && !isTobiMask && cid !== 'krilin' && mark !== 'freezer_face') {
    if (mark === 'long_nose') {
      const nPt = sampleFrontHeadPointAndNormal(headGeo, 0, -0.11, 0.004);
      addPart(headGroup, GEO.taperedRod, skinMat, [nPt.px, nPt.py, nPt.pz + 0.065], [0.03, 0.19, 0.03], [Math.PI / 2 - 0.12, 0, 0], false, 0);
    } else if (mark === 'chopper_nose') {
      const blueNoseMat = makeFaceMat('#0284C7', { roughness: 0.22, clearcoat: 0.6 });
      const nPt = sampleFrontHeadPointAndNormal(headGeo, 0, -0.104, 0.018);
      addPart(headGroup, GEO.sculptedOrb, blueNoseMat, [nPt.px, nPt.py, nPt.pz], [0.052, 0.04, 0.042], undefined, false, 0);
    } else {
      const nPt = sampleFrontHeadPointAndNormal(headGeo, 0, -0.108, 0.003);
      addPart(headGroup, GEO.noseWedge, skinMat, [nPt.px, nPt.py, nPt.pz], [1.14, 1.12, 1.24], [0.1, 0, 0], false, 0);
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [
            [0.001, -0.09],
            [0.011, -0.115],
            [0.002, -0.128],
          ],
          [0.003, 0.0062, 0.0032],
          0.0086,
          0.0028
        ),
        noseShadowMat
      );
    }
  }

  // 3. Conformal 3D Anime Mouth + Expression Variants + Chin Cleft
  if (!isFullBoarMask && !isTobiMask) {
    const my = -0.192;
    const isCheerfulGrin =
      cid === 'luffy' ||
      cid === 'naruto' ||
      cid === 'allmight' ||
      cid === 'gon' ||
      cid === 'asta' ||
      cid === 'franky' ||
      cid === 'chopper' ||
      cid === 'kirishima' ||
      cid === 'tengen' ||
      cid === 'zenitsu' ||
      mark === 'allmight_eyes';

    if (mark === 'bamboo') {
      const bambooMat = makeFaceMat('#16A34A', { roughness: 0.36, clearcoat: 0.25 });
      const strapMat = makeFaceMat('#DC2626', { roughness: 0.5 });
      const mPt = sampleFrontHeadPointAndNormal(headGeo, 0, my + 0.006, 0.028);
      addPart(headGroup, GEO.taperedRod, bambooMat, [mPt.px, mPt.py, mPt.pz], [0.028, 0.18, 0.028], [0, 0, Math.PI / 2], false, 0);
      addPart(headGroup, GEO.ringBand, strapMat, [mPt.px, mPt.py, mPt.pz], [0.036, 0.036, 0.022], [0, Math.PI / 2, 0], false, 0);
    } else if (mark === 'skull_face') {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[-0.095, my + 0.008], [-0.032, my - 0.005], [0.032, my - 0.005], [0.095, my + 0.008]],
          0.025,
          0.012,
          0.005
        ),
        teethMat
      );
      for (const tx of [-0.056, -0.02, 0.02, 0.056]) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[tx, my - 0.024], [tx, my + 0.026]], 0.0045, 0.0145, 0.002),
          inkMat
        );
      }
    } else if (mark === 'high_collar' || mark === 'kakashi_scar') {
      const maskColor =
        cid === 'kakashi' || cid === 'kaneki'
          ? '#0F172A'
          : cid === 'mikasa'
          ? '#DC2626'
          : profile.secondaryColor || '#1E293B';
      const clothMaskMat = makeFaceMat(maskColor, { roughness: 0.62 });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, -0.185, 0.258, 0.122, 0, 0.012, 0.012, 22),
        clothMaskMat
      );
    } else {
      mouthDefaultGroup = new THREE.Group();
      headGroup.add(mouthDefaultGroup);

      if (mark === 'shark_grin' || mark === 'power_eyes') {
        addFaceLayer(
          mouthDefaultGroup,
          createConformalDiscGeo(headGeo, 0, my, 0.1, 0.036, 0, 0.0115, 0.004, 18),
          teethMat
        );
        for (const fx of [-0.066, -0.028, 0.012, 0.05]) {
          addFaceLayer(
            mouthDefaultGroup,
            createConformalDiscGeo(headGeo, fx, my, 0.013, 0.022, 0.4, 0.014, 0.002, 8),
            inkMat
          );
        }
      } else if (isCheerfulGrin) {
        addFaceLayer(
          mouthDefaultGroup,
          createConformalDiscGeo(headGeo, 0, my - 0.002, 0.088, 0.034, 0, 0.0115, 0.004, 18),
          inkMat
        );
        addFaceLayer(
          mouthDefaultGroup,
          createConformalDiscGeo(headGeo, 0, my + 0.003, 0.076, 0.024, 0, 0.0135, 0.003, 18),
          teethMat
        );
        addFaceLayer(
          mouthDefaultGroup,
          createConformalDiscGeo(headGeo, 0, my - 0.014, 0.042, 0.013, 0, 0.013, 0.002, 12),
          tongueMat
        );
      } else if (isGokuChar && (stageIndex <= 1 || profile.combatExpression === 'cheerful')) {
        // Confident heroic Goku battle-grin (defined smirk curving playfully upward with crisp smile glint)
        addFaceLayer(
          mouthDefaultGroup,
          createConformalRibbonGeo(
            headGeo,
            [
              [-0.068, my + 0.006],
              [-0.018, my - 0.008],
              [0.034, my - 0.002],
              [0.076, my + 0.016],
            ],
            [0.0052, 0.0082, 0.0076, 0.0046],
            0.0132,
            0.0042
          ),
          inkMat
        );
        addFaceLayer(
          mouthDefaultGroup,
          createConformalDiscGeo(headGeo, 0.006, my + 0.002, 0.044, 0.012, 0.1, 0.0124, 0.0024, 14),
          teethMat
        );
        addFaceLayer(
          mouthDefaultGroup,
          createConformalRibbonGeo(headGeo, [[-0.018, my - 0.032], [0.02, my - 0.032]], 0.004, 0.0092, 0.0026),
          noseShadowMat
        );
      } else if (eyeShape === 'fierce' || eyeShape === 'demon') {
        // Crisp expressive shonen anime battle-ready set smirk + under-lip shadow dash
        addFaceLayer(
          mouthDefaultGroup,
          createConformalRibbonGeo(
            headGeo,
            [
              [-0.058, my + 0.002],
              [-0.01, my - 0.004],
              [0.038, my + 0.001],
              [0.066, my + 0.011],
            ],
            [0.0046, 0.0068, 0.0066, 0.0042],
            0.0132,
            0.004
          ),
          mouthLineMat
        );
        addFaceLayer(
          mouthDefaultGroup,
          createConformalRibbonGeo(headGeo, [[-0.018, my - 0.032], [0.018, my - 0.032]], 0.0038, 0.0092, 0.0025),
          noseShadowMat
        );
      } else if (eyeShape === 'cool' || eyeShape === 'deadpan') {
        addFaceLayer(
          mouthDefaultGroup,
          createConformalRibbonGeo(
            headGeo,
            [[-0.056, my - 0.002], [0.0, my - 0.005], [0.056, my]],
            0.0068,
            0.0128,
            0.004
          ),
          mouthLineMat
        );
        if (eyeShape === 'cool') {
          addFaceLayer(
            mouthDefaultGroup,
            createConformalRibbonGeo(headGeo, [[-0.016, my - 0.032], [0.016, my - 0.032]], 0.0035, 0.009, 0.0025),
            noseShadowMat
          );
        }
      } else {
        addFaceLayer(
          mouthDefaultGroup,
          createConformalRibbonGeo(
            headGeo,
            [[-0.062, my + 0.006], [0, my - 0.008], [0.062, my + 0.007]],
            0.007,
            0.0128,
            0.004
          ),
          mouthLineMat
        );
        addFaceLayer(
          mouthDefaultGroup,
          createConformalRibbonGeo(headGeo, [[-0.016, my - 0.032], [0.016, my - 0.032]], 0.0035, 0.009, 0.0025),
          noseShadowMat
        );
      }

      // Action / attack / dash clenched anime grit teeth (pure 3D conformal geometry)
      mouthActionGroup = new THREE.Group();
      mouthActionGroup.visible = false;
      headGroup.add(mouthActionGroup);
      addFaceLayer(
        mouthActionGroup,
        createConformalDiscGeo(headGeo, 0, my, 0.084, 0.03, 0, 0.0112, 0.004, 18),
        inkMat
      );
      addFaceLayer(
        mouthActionGroup,
        createConformalDiscGeo(headGeo, 0, my, 0.072, 0.022, 0, 0.0128, 0.0032, 18),
        teethMat
      );
      addFaceLayer(
        mouthActionGroup,
        createConformalRibbonGeo(headGeo, [[-0.068, my], [0, my - 0.002], [0.068, my]], 0.0035, 0.0148, 0.0022),
        inkMat
      );
      addFaceLayer(
        mouthActionGroup,
        createConformalRibbonGeo(headGeo, [[-0.018, my - 0.036], [0.018, my - 0.036]], 0.0036, 0.009, 0.0025),
        noseShadowMat
      );

      // Brief impact / wince mouth (pure 3D conformal oval)
      mouthHitGroup = new THREE.Group();
      mouthHitGroup.visible = false;
      headGroup.add(mouthHitGroup);
      addFaceLayer(
        mouthHitGroup,
        createConformalDiscGeo(headGeo, 0, my - 0.002, 0.048, 0.034, 0, 0.012, 0.004, 16),
        inkMat
      );
      addFaceLayer(
        mouthHitGroup,
        createConformalDiscGeo(headGeo, 0, my - 0.012, 0.028, 0.015, 0, 0.0134, 0.002, 12),
        tongueMat
      );
    }
  }

  // 4. Signature 3D Facial Marks, Scars, Whiskers, Paint & Accessories
  if (!isFullBoarMask && !isTobiMask) {
    if (mark === 'whiskers' || mark === 'kurama_whiskers') {
      const wThick = mark === 'kurama_whiskers' ? 0.0095 : 0.0065;
      const wMat = mark === 'kurama_whiskers' ? makeFaceMat('#7C2D12', { roughness: 0.45 }) : inkMat;
      for (const side of [-1, 1] as const) {
        for (const dy of [-0.018, 0.0, 0.018]) {
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(
              headGeo,
              [[side * 0.14, -0.118 + dy], [side * 0.25, -0.123 + dy * 1.1]],
              wThick,
              0.008,
              0.003
            ),
            wMat
          );
        }
      }
    } else if (mark === 'luffy_scar') {
      const luffyScarMat = makeFaceMat('#991B1B', { roughness: 0.48 });
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[-0.205, -0.1], [-0.145, -0.116], [-0.095, -0.1]],
          0.006,
          0.0085,
          0.003
        ),
        luffyScarMat
      );
      for (const sx of [-0.175, -0.145, -0.115]) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[sx, -0.122], [sx, -0.096]], 0.0035, 0.0095, 0.002),
          luffyScarMat
        );
      }
    } else if (mark === 'tanjiro_mark') {
      const demonFlameMat = makeFaceMat('#B91C1C', {
        roughness: 0.4,
        emissive: '#991B1B',
        emissiveIntensity: 0.14,
      });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, -0.175, 0.148, 0.056, 0.044, 0.35, 0.0065, 0.003, 14),
        demonFlameMat
      );
      const hanafudaMat = makeFaceMat('#F8FAFC', { roughness: 0.28 });
      const sunRedMat = makeFaceMat('#EF4444', {
        roughness: 0.3,
        emissive: '#DC2626',
        emissiveIntensity: 0.22,
      });
      for (const side of [-1, 1] as const) {
        addPart(headGroup, GEO.curvedBar, hanafudaMat, [side * 0.42, -0.155, 0.02], [0.015, 0.09, 0.055], undefined, false, 0);
        addPart(headGroup, GEO.sculptedOrb, sunRedMat, [side * 0.42, -0.14, 0.02], [0.022, 0.022, 0.022], undefined, false, 0);
      }
    } else if (mark === 'todoroki_burn' || mark === 'heterochromia') {
      const burnMat = makeFaceMat('#DC2626', {
        roughness: 0.55,
        emissive: '#B91C1C',
        emissiveIntensity: 0.1,
      });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0.145, 0.015, 0.105, 0.09, 0.12, 0.0042, 0.003, 18),
        burnMat
      );
    } else if (mark === 'hollow_mask') {
      const maskWhite = makeFaceMat('#F8FAFC', { roughness: 0.24, clearcoat: 0.35 });
      const maskStripe = makeFaceMat('#DC2626', {
        roughness: 0.3,
        emissive: '#B91C1C',
        emissiveIntensity: 0.16,
      });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, -0.15, 0.0, 0.17, 0.25, 0.08, 0.0042, 0.004, 20),
        maskWhite
      );
      for (const dy of [-0.095, 0.0, 0.1]) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[-0.26, dy], [-0.07, dy + 0.04]], 0.014, 0.007, 0.003),
          maskStripe
        );
      }
    } else if (mark === 'sukuna') {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(headGeo, [[-0.08, 0.155], [0.0, 0.175], [0.08, 0.155]], 0.012, 0.008, 0.003),
        inkMat
      );
      const slitGold = makeFaceMat('#FACC15', { emissive: '#EAB308', emissiveIntensity: 0.35 });
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.16, -0.105, 0.026, 0.015, side * 0.3, 0.011, 0.003, 12),
          inkMat
        );
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.16, -0.105, 0.01, 0.01, 0, 0.0125, 0.002, 8),
          slitGold
        );
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[side * 0.22, 0.06], [side * 0.22, -0.14]], 0.007, 0.008, 0.003),
          inkMat
        );
      }
    } else if (mark === 'jester_paint') {
      const starMat = makeFaceMat('#EC4899', { roughness: 0.3 });
      const tearMat = makeFaceMat('#0EA5E9', { roughness: 0.3 });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, -0.17, -0.106, 0.024, 0.024, 0.4, 0.008, 0.003, 8),
        starMat
      );
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0.17, -0.106, 0.02, 0.026, 0, 0.008, 0.003, 10),
        tearMat
      );
    } else if (mark === 'byakugo_diamond') {
      const diaMat = makeFaceMat('#6D28D9', {
        roughness: 0.25,
        emissive: '#7C3AED',
        emissiveIntensity: 0.3,
      });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, 0.155, 0.022, 0.032, 0, 0.009, 0.003, 4),
        diaMat
      );
    } else if (mark === 'shaolin_dots') {
      const dotMat = makeFaceMat('#78350F', { roughness: 0.5 });
      for (let r = 0; r < 2; r += 1) {
        for (let c = -1; c <= 1; c += 1) {
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, c * 0.044, 0.14 + r * 0.045, 0.012, 0.012, 0, 0.008, 0.003, 10),
            dotMat
          );
        }
      }
    } else if (mark === 'third_eye') {
      const thirdMat = makeFaceMat('#FACC15', {
        roughness: 0.2,
        emissive: '#EAB308',
        emissiveIntensity: 0.45,
      });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, 0.145, 0.03, 0.018, Math.PI / 2, 0.008, 0.003, 14),
        thirdMat
      );
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, 0.145, 0.008, 0.012, 0, 0.01, 0.002, 10),
        pupilMat
      );
    } else if (mark === 'majin_m' || mark === 'widow_peak') {
      const peakHairColor = new THREE.Color(profile.hairColor || '#090D16');
      const peakHsl = { h: 0, s: 0, l: 0 };
      peakHairColor.getHSL(peakHsl);
      const peakHex =
        peakHsl.l < 0.16
          ? '#090D16'
          : boostAnimeHex(profile.hairColor, { minSat: 0.9, minLight: 0.34, maxLight: 0.72 });
      const peakMat = makeFaceMat(peakHex, { roughness: 0.38 });
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[-0.145, 0.25], [-0.04, 0.195], [0, 0.165], [0.04, 0.195], [0.145, 0.25]],
          [0.022, 0.018, 0.014, 0.018, 0.022],
          0.007,
          0.004
        ),
        peakMat
      );
      if (mark === 'majin_m') {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(
            headGeo,
            [[-0.055, 0.105], [-0.035, 0.18], [0, 0.12], [0.035, 0.18], [0.055, 0.105]],
            0.009,
            0.01,
            0.003
          ),
          inkMat
        );
      }
    } else if (mark === 'gaara_kanji') {
      const kanjiMat = makeFaceMat('#991B1B', { roughness: 0.45 });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, -0.175, 0.145, 0.03, 0.034, 0.15, 0.008, 0.003, 8),
        kanjiMat
      );
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalRingGeo(headGeo, side * eyeX, eyeY, ew * 0.85, eh * 0.85, ew * 1.15, eh * 1.15, 0, 0.005, 0.002, 18),
          inkMat
        );
      }
    } else if (
      mark === 'scar' ||
      mark === 'eye_scar' ||
      mark === 'shanks_scar' ||
      mark === 'sanemi_scars' ||
      mark === 'kakashi_scar'
    ) {
      const scarMat = makeFaceMat('#991B1B', { roughness: 0.5 });
      if (mark === 'shanks_scar') {
        for (const ox of [-0.022, 0, 0.022]) {
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(headGeo, [[0.14 + ox, 0.085], [0.15 + ox, -0.095]], 0.0045, 0.011, 0.003),
            scarMat
          );
        }
      } else {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[0.12, 0.095], [0.16, -0.115]], 0.006, 0.011, 0.003),
          scarMat
        );
        if (mark === 'sanemi_scars') {
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(headGeo, [[-0.185, 0.04], [-0.06, -0.13]], 0.006, 0.011, 0.003),
            scarMat
          );
        }
      }
    } else if (mark === 'tear_lines' || mark === 'sharingan_tears' || mark === 'blind_tears') {
      const tearColor =
        mark === 'blind_tears'
          ? '#38BDF8'
          : cid === 'jiraiya'
          ? '#DC2626'
          : '#334155';
      const lineMat = makeFaceMat(tearColor, { roughness: 0.45 });
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[side * 0.12, -0.055], [side * 0.11, -0.145]], 0.0055, 0.0085, 0.003),
          lineMat
        );
      }
    } else if (mark === 'tengen_tattoo') {
      const tatMat = makeFaceMat('#BE123C', { roughness: 0.42 });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0.155, -0.024, 0.048, 0.07, 0.18, 0.0055, 0.003, 12),
        tatMat
      );
    } else if (mark === 'mitsuri_moles') {
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.18, -0.098, 0.007, 0.007, 0, 0.009, 0.002, 8),
          inkMat
        );
      }
    } else if (mark === 'freckles') {
      const freckleMat = makeFaceMat('#78350F', { roughness: 0.55 });
      for (const side of [-1, 1] as const) {
        for (const [fx, fy] of [[0.14, -0.092], [0.18, -0.102], [0.16, -0.115]]) {
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, side * fx, fy, 0.006, 0.006, 0, 0.008, 0.002, 8),
            freckleMat
          );
        }
      }
    } else if (mark === 'hawks_mark') {
      const hkMat = makeFaceMat('#111827', { roughness: 0.4 });
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.165, -0.082, 0.016, 0.01, side * 0.35, 0.008, 0.002, 6),
          hkMat
        );
      }
    } else if (mark === 'freezer_face' || mark === 'cell_face') {
      const stripeMat = makeFaceMat(mark === 'freezer_face' ? '#7E22CE' : '#4C1D95', { roughness: 0.35 });
      const gemMat = makeFaceMat(mark === 'freezer_face' ? '#7E22CE' : '#EC4899', {
        roughness: 0.2,
        clearcoat: 0.6,
      });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, 0.162, 0.038, 0.026, 0, 0.008, 0.004, 14),
        gemMat
      );
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[side * 0.13, -0.065], [side * 0.19, -0.195]], 0.0075, 0.0075, 0.003),
          stripeMat
        );
      }
    } else if (mark === 'beard_white' || mark === 'beard_flame' || mark === 'mustache_beard') {
      const beardHex =
        mark === 'beard_white'
          ? '#F8FAFC'
          : mark === 'beard_flame'
          ? '#F97316'
          : '#0F172A';
      const beardMat = makeFaceMat(beardHex, { roughness: 0.55 });
      addPart(headGroup, GEO.lockSaiyanBroad, beardMat, [0, -0.245, 0.25], [0.74, 0.48, 0.72], [Math.PI, 0, 0], false, 0);
      addPart(headGroup, GEO.taperedRod, beardMat, [-0.07, -0.185, 0.305], [0.015, 0.095, 0.015], [0, 0, 1.32], false, 0);
      addPart(headGroup, GEO.taperedRod, beardMat, [0.07, -0.185, 0.305], [0.015, 0.095, 0.015], [0, 0, -1.32], false, 0);
    }
  }

  return {
    browLeftGroup,
    browRightGroup,
    browBaseY,
    mouthDefaultGroup,
    mouthActionGroup,
    mouthHitGroup,
    expressionTone: profile.combatExpression || (eyeShape === 'fierce' || eyeShape === 'demon' ? 'fierce' : 'calm'),
  };
}

/**
 * Pure 3D Garment Chest Inserts, Collars, Emblems & Waist Sashes (ZERO <canvas>).
 */
function buildTorsoGarmentDetails3D(
  torsoGroup: THREE.Group,
  profile: ChibiVisualProfile,
  torsoGeo: THREE.BufferGeometry,
  skinMat: THREE.MeshStandardMaterial | THREE.MeshToonMaterial,
  primaryMat: THREE.MeshStandardMaterial | THREE.MeshToonMaterial,
  secondaryMat: THREE.MeshStandardMaterial | THREE.MeshToonMaterial,
  trimGlowMat: THREE.MeshStandardMaterial | THREE.MeshToonMaterial,
  torsoW: number,
  torsoScaleX: number,
  torsoScaleY: number,
  torsoScaleZ: number,
  stageIndex: number,
  enhancedTorreSalas = false
): void {
  const oStyle = profile.outfitStyle;
  const cid = profile.charId;
  const yScale = torsoScaleY;
  const frontZ = 0.225 * (torsoScaleX < 0.9 ? 0.92 : 1.0);
  const bx = torsoGeo === GEO.torsoBulky ? 1.18 : 1.0;

  const addOverlay = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    addPart(
      torsoGroup,
      geo,
      mat,
      [0, 0, 0],
      [torsoScaleX, torsoScaleY, torsoScaleZ],
      undefined,
      false,
      0
    );
  };

  if (oStyle === 'gi_orange' || oStyle === 'gi_purple') {
    const underShirtColor =
      cid === 'buu'
        ? '#0F172A'
        : cid === 'goku'
        ? '#122A6B'
        : oStyle === 'gi_orange'
        ? '#1D4ED8'
        : '#0F172A';
    const underShirtMat = makeMat(underShirtColor, { surface: 'cloth' });
    const whiteMat = makeMat('#F8FAFC', { surface: 'cloth', emissive: '#FFFFFF', emissiveIntensity: 0.1 });
    const darkInkMat = makeMat('#0F172A', { surface: 'cloth' });
    darkInkMat.userData.skipHitFlash = true;

    if (cid !== 'buu') {
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.15, 0.125 * bx, 0.135, 0, 0.008, 0.01, 18), underShirtMat);
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.115 * bx, 0.255],
            [-0.055 * bx, 0.185],
            [0, 0.16],
            [0.055 * bx, 0.185],
            [0.115 * bx, 0.255],
          ],
          0.022,
          0.012,
          0.01
        ),
        underShirtMat
      );
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.235, 0.055 * bx, 0.065, 0, 0.013, 0.01, 14), skinMat);

      // Sculpted 3D gi fabric fold creases across chest V-wrap & waist gather
      const foldHex = shiftHex(profile.primaryColor || '#FF6A00', -46);
      const giFoldMat = makeMat(foldHex, { surface: 'cloth', emissive: foldHex, emissiveIntensity: 0.02 });
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.165 * bx, 0.22],
            [-0.09 * bx, 0.08],
            [-0.03 * bx, -0.04],
          ],
          0.0095,
          0.007,
          0.007
        ),
        giFoldMat
      );
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [0.165 * bx, 0.22],
            [0.09 * bx, 0.08],
            [0.03 * bx, -0.04],
          ],
          0.0095,
          0.007,
          0.007
        ),
        giFoldMat
      );
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.12 * bx, -0.02],
            [0, -0.045],
            [0.12 * bx, -0.02],
          ],
          0.008,
          0.0065,
          0.006
        ),
        giFoldMat
      );
    }

    const lapelMat = cid === 'buu' ? secondaryMat : primaryMat;
    addPart(torsoGroup, GEO.lapel, lapelMat, [-0.115, 0.08 * yScale, frontZ * 0.94], [1.0, 0.64 * yScale, 0.95], [0.08, 0.18, -0.34], true, 0);
    addPart(torsoGroup, GEO.lapel, lapelMat, [0.115, 0.08 * yScale, frontZ * 0.94], [-1.0, 0.64 * yScale, 0.95], [0.08, -0.18, 0.34], true, 0);

    const isGokuBaseChestBadge = cid === 'goku' && stageIndex === 0 && enhancedTorreSalas;
    const isTurtleBadgeUser =
      cid === 'krilin' || cid === 'roshi' || cid === 'yamcha' || isGokuBaseChestBadge;

    if (isTurtleBadgeUser) {
      // Iconic white circular Kame chest badge + dark rim + centered 3D dark kanji strokes
      if (isGokuBaseChestBadge) {
        addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0.115 * bx, 0.115, 0.064, 0.064, 0, 0.0105, 0.01, 22), darkInkMat);
      }
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0.115 * bx, 0.115, 0.056, 0.056, 0, 0.0124, 0.011, 20), whiteMat);
      const badgePt = sampleTorsoPointAndNormal(torsoGeo, 0.115 * bx, 0.115, 0.023);
      const bxWorld = badgePt.px * torsoScaleX;
      const byWorld = badgePt.py * torsoScaleY;
      const bzWorld = badgePt.pz * torsoScaleZ;
      addPart(torsoGroup, GEO.curvedBar, darkInkMat, [bxWorld, byWorld + 0.011, bzWorld], [0.04, 0.0075, 0.006], undefined, false, 0);
      addPart(torsoGroup, GEO.curvedBar, darkInkMat, [bxWorld, byWorld - 0.011, bzWorld], [0.042, 0.0075, 0.006], undefined, false, 0);
      addPart(torsoGroup, GEO.curvedBar, darkInkMat, [bxWorld, byWorld, bzWorld], [0.0085, 0.042, 0.006], undefined, false, 0);
    } else if (cid === 'netero') {
      const goldEmblem = makeMat('#FACC15', { surface: 'metal', roughness: 0.2, metalness: 0.82 });
      addPart(torsoGroup, GEO.diamondGem, goldEmblem, [0.11 * torsoScaleX, 0.11 * yScale, frontZ + 0.022], [0.045, 0.055, 0.018], undefined, false, 0);
    }

    if (cid === 'buu') {
      const goldMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.2, metalness: 0.85 });
      addPart(torsoGroup, GEO.beltBuckle, goldMat, [0, -0.09, frontZ + 0.016], [1.05, 0.96, 1.0], undefined, false, 0);
      addPart(torsoGroup, GEO.diamondGem, darkInkMat, [0, -0.09, frontZ + 0.032], [0.036, 0.036, 0.014], undefined, false, 0);
    } else if (cid === 'goku') {
      // Lateral hip obi knot with clean waist wrap for Goku
      addPart(torsoGroup, GEO.obiKnot, secondaryMat, [0.145, -0.092, frontZ * 0.86], [0.96, 0.96, 0.96], [0, 0.56, 0.06], false, 0);
    } else {
      addPart(torsoGroup, GEO.obiKnot, secondaryMat, [-0.01, -0.09, frontZ + 0.014], [0.95, 0.95, 0.95], undefined, false, 0);
    }
    return;
  }

  if (oStyle === 'saiyan_armor' || oStyle === 'saint_cloth') {
    const whiteMat = makeMat('#F8FAFC', { surface: 'cloth' });
    const goldMat = makeMat(profile.trimColor || '#FACC15', { surface: 'metal', roughness: 0.2, metalness: 0.72 });
    addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.085, 0.22 * bx, 0.165, 0, 0.009, 0.012, 22), whiteMat);
    addOverlay(
      createConformalTorsoStripGeo(
        torsoGeo,
        [
          [-0.13 * bx, 0.01],
          [-0.14 * bx, 0.14],
          [-0.125 * bx, 0.255],
        ],
        0.028,
        0.015,
        0.012
      ),
      goldMat
    );
    addOverlay(
      createConformalTorsoStripGeo(
        torsoGeo,
        [
          [0.13 * bx, 0.01],
          [0.14 * bx, 0.14],
          [0.125 * bx, 0.255],
        ],
        0.028,
        0.015,
        0.012
      ),
      goldMat
    );
    addOverlay(
      createConformalTorsoStripGeo(
        torsoGeo,
        [
          [-0.2 * bx, -0.005],
          [0, 0.01],
          [0.2 * bx, -0.005],
        ],
        0.018,
        0.016,
        0.012
      ),
      goldMat
    );
    return;
  }

  if (oStyle === 'akatsuki_cloak') {
    const cloudMat = makeMat('#EF4444', { surface: 'cloth', emissive: '#DC2626', emissiveIntensity: 0.22 });
    const cloudRimMat = makeMat('#F8FAFC', { surface: 'cloth' });
    for (const [cx, cy] of [[-0.12 * bx, 0.09], [0.13 * bx, 0.0], [-0.08 * bx, -0.15]]) {
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, cx, cy, 0.052, 0.036, 0.15, 0.008, 0.008, 16), cloudRimMat);
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, cx, cy, 0.042, 0.028, 0.15, 0.012, 0.008, 16), cloudMat);
    }
    return;
  }

  if (oStyle === 'pirate_vest') {
    if (cid === 'luffy' || cid === 'ace') {
      if (cid === 'luffy') {
        const scarMat = makeMat('#B91C1C', { surface: 'cloth' });
        addOverlay(
          createConformalTorsoStripGeo(
            torsoGeo,
            [
              [-0.075 * bx, 0.045],
              [0, 0.115],
              [0.075 * bx, 0.185],
            ],
            0.013,
            0.009,
            0.008
          ),
          scarMat
        );
        addOverlay(
          createConformalTorsoStripGeo(
            torsoGeo,
            [
              [-0.075 * bx, 0.185],
              [0, 0.115],
              [0.075 * bx, 0.045],
            ],
            0.013,
            0.009,
            0.008
          ),
          scarMat
        );
      } else {
        const beadMat = makeMat('#DC2626', { surface: 'cloth' });
        for (let b = -2; b <= 2; b += 1) {
          addPart(torsoGroup, GEO.sculptedOrb, beadMat, [b * 0.045, (0.19 - Math.abs(b) * 0.012) * yScale, frontZ + 0.012], [0.018, 0.018, 0.016], undefined, false, 0);
        }
      }
      const goldMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.22, metalness: 0.72 });
      addPart(torsoGroup, GEO.sculptedOrb, goldMat, [-0.11, 0.14 * yScale, frontZ + 0.016], [0.022, 0.022, 0.015], undefined, false, 0);
      addPart(torsoGroup, GEO.sculptedOrb, goldMat, [-0.11, 0.02 * yScale, frontZ + 0.016], [0.022, 0.022, 0.015], undefined, false, 0);
    } else if (cid === 'franky') {
      const starMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.24, metalness: 0.6, emissive: '#EAB308', emissiveIntensity: 0.2 });
      addPart(torsoGroup, GEO.diamondGem, starMat, [0, 0.09 * yScale, frontZ + 0.015], [0.072, 0.072, 0.024], undefined, false, 0);
    } else if (cid === 'chopper') {
      const whiteMat = makeMat('#F8FAFC', { surface: 'cloth' });
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.07 * bx, 0.04],
            [0.07 * bx, 0.17],
          ],
          0.015,
          0.009,
          0.008
        ),
        whiteMat
      );
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.07 * bx, 0.17],
            [0.07 * bx, 0.04],
          ],
          0.015,
          0.009,
          0.008
        ),
        whiteMat
      );
    } else if (cid === 'inosuke') {
      const furMat = makeMat('#78350F', { surface: 'cloth' });
      addPart(torsoGroup, GEO.beltWrap, furMat, [0, -0.09, 0], [torsoW * 1.02, 1.45, torsoW * 1.02], undefined, false, 0);
    }
    return;
  }

  if (oStyle === 'naruto_track' || oStyle === 'konoha_vest') {
    const darkMat = makeMat('#0F172A', { surface: 'cloth' });
    const zipMat = makeMat('#E2E8F0', { surface: 'metal', roughness: 0.24, metalness: 0.78 });
    if (oStyle === 'naruto_track') {
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.21, 0.21 * bx, 0.085, 0, 0.009, 0.01, 20), darkMat);
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [0, -0.14],
            [0, 0.06],
            [0, 0.25],
          ],
          0.012,
          0.013,
          0.01
        ),
        zipMat
      );
    } else {
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, -0.115 * bx, 0.055, 0.042, 0.065, 0, 0.011, 0.011, 14), primaryMat);
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0.115 * bx, 0.055, 0.042, 0.065, 0, 0.011, 0.011, 14), primaryMat);
    }
    const spiralMat = makeMat('#EF4444', { surface: 'cloth' });
    addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.1, 0.072, 0.072, 0, 0.011, 0.01, 20, 'back'), spiralMat);
    return;
  }

  if (
    oStyle === 'haori_checker' ||
    oStyle === 'haori_triangle' ||
    oStyle === 'haori_flame' ||
    oStyle === 'haori_split'
  ) {
    const blackUniformMat = makeMat('#0F172A', { surface: 'cloth' });
    const goldBtnMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.22, metalness: 0.8 });
    if (cid === 'nezuko') {
      const obiRed = makeMat('#DC2626', { surface: 'cloth' });
      const cordGreen = makeMat('#22C55E', { surface: 'cloth' });
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.19 * bx, -0.065],
            [0, -0.06],
            [0.19 * bx, -0.065],
          ],
          0.07,
          0.01,
          0.01
        ),
        obiRed
      );
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.19 * bx, -0.065],
            [0, -0.06],
            [0.19 * bx, -0.065],
          ],
          0.016,
          0.016,
          0.01
        ),
        cordGreen
      );
    } else {
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.095, 0.075 * bx, 0.17, 0, 0.008, 0.01, 18), blackUniformMat);
      addPart(torsoGroup, GEO.sculptedOrb, goldBtnMat, [0, 0.15 * yScale, frontZ + 0.014], [0.016, 0.016, 0.012], undefined, false, 0);
      addPart(torsoGroup, GEO.sculptedOrb, goldBtnMat, [0, 0.05 * yScale, frontZ + 0.014], [0.016, 0.016, 0.012], undefined, false, 0);
      if (oStyle === 'haori_checker') {
        const greenBlock = makeMat('#10B981', { surface: 'cloth' });
        const blackBlock = makeMat('#0F172A', { surface: 'cloth' });
        addOverlay(createConformalTorsoPatchGeo(torsoGeo, -0.14 * bx, 0.145, 0.04, 0.044, 0, 0.011, 0.01, 14), greenBlock);
        addOverlay(createConformalTorsoPatchGeo(torsoGeo, -0.14 * bx, 0.03, 0.04, 0.044, 0, 0.011, 0.01, 14), blackBlock);
        addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0.14 * bx, 0.145, 0.04, 0.044, 0, 0.011, 0.01, 14), blackBlock);
        addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0.14 * bx, 0.03, 0.04, 0.044, 0, 0.011, 0.01, 14), greenBlock);
      } else if (oStyle === 'haori_triangle') {
        const triWhite = makeMat('#F8FAFC', { surface: 'cloth' });
        addPart(torsoGroup, GEO.diamondGem, triWhite, [-0.14, 0.08 * yScale, frontZ + 0.012], [0.038, 0.042, 0.015], undefined, false, 0);
        addPart(torsoGroup, GEO.diamondGem, triWhite, [0.14, 0.08 * yScale, frontZ + 0.012], [0.038, 0.042, 0.015], undefined, false, 0);
      } else if (oStyle === 'haori_split') {
        const giyuRed = makeMat('#991B1B', { surface: 'cloth' });
        addOverlay(createConformalTorsoPatchGeo(torsoGeo, -0.145 * bx, 0.085, 0.055, 0.14, 0, 0.011, 0.01, 16), giyuRed);
      }
    }
    return;
  }

  if (oStyle === 'shihakusho' || oStyle === 'captain_haori') {
    const whiteCollar = makeMat('#F8FAFC', { surface: 'cloth' });
    addOverlay(
      createConformalTorsoStripGeo(
        torsoGeo,
        [
          [-0.085 * bx, 0.245],
          [-0.01 * bx, 0.14],
          [0.03 * bx, 0.06],
        ],
        0.022,
        0.009,
        0.008
      ),
      whiteCollar
    );
    addOverlay(
      createConformalTorsoStripGeo(
        torsoGeo,
        [
          [0.085 * bx, 0.245],
          [0.01 * bx, 0.14],
          [-0.03 * bx, 0.06],
        ],
        0.022,
        0.009,
        0.008
      ),
      whiteCollar
    );
    if (cid === 'ichigo') {
      const hollowRed = makeMat('#DC2626', { surface: 'cloth' });
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.14 * bx, 0.215],
            [0, 0.08],
            [0.14 * bx, -0.055],
          ],
          0.028,
          0.013,
          0.01
        ),
        hollowRed
      );
    }
    return;
  }

  if (oStyle === 'hero_suit') {
    const whiteMat = makeMat('#F8FAFC', { surface: 'cloth' });
    if (cid === 'saitama') {
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [0, -0.12],
            [0, 0.08],
            [0, 0.25],
          ],
          0.014,
          0.01,
          0.008
        ),
        whiteMat
      );
      const claspMat = makeMat('#0F172A', { surface: 'cloth' });
      addPart(torsoGroup, GEO.medalDisc, claspMat, [-0.14, 0.19 * yScale, frontZ + 0.012], [0.032, 0.04, 0.032], [Math.PI / 2, 0, 0], false, 0);
      addPart(torsoGroup, GEO.medalDisc, claspMat, [0.14, 0.19 * yScale, frontZ + 0.012], [0.032, 0.04, 0.032], [Math.PI / 2, 0, 0], false, 0);
    } else if (cid === 'allmight') {
      const redMat = makeMat('#DC2626', { surface: 'cloth' });
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.12 * bx, 0.24],
            [-0.04 * bx, 0.14],
            [0, 0.06],
          ],
          0.032,
          0.011,
          0.01
        ),
        redMat
      );
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [0.12 * bx, 0.24],
            [0.04 * bx, 0.14],
            [0, 0.06],
          ],
          0.032,
          0.011,
          0.01
        ),
        redMat
      );
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.16 * bx, 0.14],
            [-0.12 * bx, -0.05],
          ],
          0.025,
          0.011,
          0.01
        ),
        whiteMat
      );
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [0.16 * bx, 0.14],
            [0.12 * bx, -0.05],
          ],
          0.025,
          0.011,
          0.01
        ),
        whiteMat
      );
    } else {
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [0, -0.11],
            [0, 0.08],
            [0, 0.24],
          ],
          0.026,
          0.011,
          0.01
        ),
        whiteMat
      );
    }
    return;
  }

  if (oStyle === 'survey_corps') {
    const leatherMat = makeMat('#78350F', { surface: 'cloth' });
    const whiteMat = makeMat('#F8FAFC', { surface: 'cloth' });
    addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.1, 0.072 * bx, 0.16, 0, 0.008, 0.01, 16), whiteMat);
    addOverlay(
      createConformalTorsoStripGeo(
        torsoGeo,
        [
          [-0.13 * bx, 0.24],
          [-0.08 * bx, 0.09],
          [-0.05 * bx, -0.06],
        ],
        0.018,
        0.012,
        0.01
      ),
      leatherMat
    );
    addOverlay(
      createConformalTorsoStripGeo(
        torsoGeo,
        [
          [0.13 * bx, 0.24],
          [0.08 * bx, 0.09],
          [0.05 * bx, -0.06],
        ],
        0.018,
        0.012,
        0.01
      ),
      leatherMat
    );
    return;
  }

  if (oStyle === 'suit_dark' || oStyle === 'jujutsu_uniform') {
    if (oStyle === 'suit_dark') {
      const shirtMat = makeMat('#F8FAFC', { surface: 'cloth' });
      const tieMat = makeMat(profile.trimColor || '#EF4444', { surface: 'cloth' });
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.18, 0.062 * bx, 0.085, 0, 0.008, 0.009, 14), shirtMat);
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [0, 0.21],
            [0, 0.11],
            [0, 0.0],
          ],
          [0.018, 0.013, 0.016],
          0.012,
          0.009
        ),
        tieMat
      );
    } else {
      const btnMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.22, metalness: 0.85 });
      addPart(torsoGroup, GEO.sculptedOrb, btnMat, [0.035, 0.18 * yScale, frontZ + 0.014], [0.018, 0.018, 0.012], undefined, false, 0);
    }
    return;
  }

  if (oStyle === 'sage_robe') {
    if (cid === 'sasuke') {
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.20, 0.068 * bx, 0.085, 0, 0.009, 0.009, 14), skinMat);
      const ropeMat = makeMat('#7E22CE', { surface: 'cloth' });
      addPart(torsoGroup, GEO.beltWrap, ropeMat, [0, -0.09, 0], [torsoW * 1.0, 1.35, torsoW * 1.0], undefined, false, 0);
      addPart(torsoGroup, GEO.obiKnot, ropeMat, [0, -0.09, frontZ + 0.016], [1.05, 1.05, 1.05], undefined, false, 0);
    } else {
      const greenWrapMat = makeMat('#15803D', { surface: 'cloth' });
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [
            [-0.19 * bx, -0.07],
            [0, -0.065],
            [0.19 * bx, -0.07],
          ],
          0.065,
          0.01,
          0.01
        ),
        greenWrapMat
      );
    }
    return;
  }

  if (oStyle === 'bio_carapace') {
    const bioPlate = makeMat(profile.secondaryColor || '#7E22CE', {
      surface: 'cloth',
      emissive: shiftHexWarm(profile.secondaryColor || '#7E22CE', 0.2),
      emissiveIntensity: 0.08,
    });
    addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.13, 0.085 * bx, 0.072, 0, 0.01, 0.011, 20), bioPlate);
    if (cid === 'cell') {
      const spotMat = makeMat('#064E3B', { surface: 'cloth' });
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, -0.14 * bx, 0.16, 0.028, 0.028, 0, 0.011, 0.008, 12), spotMat);
      addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0.14 * bx, 0.16, 0.028, 0.028, 0, 0.011, 0.008, 12), spotMat);
    }
    return;
  }

  if (oStyle === 'shadow_coat' || oStyle === 'alchemist_coat') {
    const innerColor = oStyle === 'alchemist_coat' ? '#0F172A' : profile.secondaryColor || '#1E293B';
    const innerMat = makeMat(innerColor, { surface: 'cloth' });
    addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.115, 0.082 * bx, 0.165, 0, 0.008, 0.01, 16), innerMat);
    if (oStyle === 'alchemist_coat') {
      const silverMat = makeMat('#E2E8F0', { surface: 'metal', roughness: 0.2, metalness: 0.85 });
      addPart(torsoGroup, GEO.sculptedOrb, silverMat, [0.09, 0.14 * yScale, frontZ + 0.015], [0.018, 0.018, 0.014], undefined, false, 0);
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [[-0.12 * bx, 0.22], [0.12 * bx, -0.04]],
          0.014,
          0.011,
          0.009
        ),
        silverMat
      );
    } else {
      addOverlay(
        createConformalTorsoStripGeo(
          torsoGeo,
          [[0, 0.04], [0, 0.22]],
          0.016,
          0.011,
          0.009
        ),
        trimGlowMat
      );
      if (cid === 'jotaro') {
        const goldChainMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.18, metalness: 0.88 });
        addPart(torsoGroup, GEO.taperedRod, goldChainMat, [0.09, 0.2 * yScale, frontZ + 0.018], [0.015, 0.09, 0.015], [0, 0, 0.48], false, 0);
      }
    }
    return;
  }

  if (oStyle === 'green_spandex' && cid === 'yusuke') {
    const shirtWhite = makeMat('#F8FAFC', { surface: 'cloth' });
    addOverlay(createConformalTorsoPatchGeo(torsoGeo, 0, 0.18, 0.064 * bx, 0.085, 0, 0.009, 0.009, 14), shirtWhite);
    return;
  }

  addOverlay(
    createConformalTorsoStripGeo(
      torsoGeo,
      [
        [0, 0.07],
        [0, 0.22],
      ],
      0.016,
      0.01,
      0.008
    ),
    trimGlowMat
  );
}

let activeOutlineMaterial: THREE.MeshBasicMaterial | null = null;

function makeMat(
  colorHex: string | number,
  opts?: {
    surface?: 'skin' | 'hair' | 'hair_gloss' | 'cloth' | 'metal' | 'vfx';
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    envMapIntensity?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
    map?: THREE.Texture;
    bumpMap?: THREE.Texture;
    bumpScale?: number;
    bounceHex?: string;
    bounceIntensity?: number;
  }
): THREE.MeshStandardMaterial | THREE.MeshToonMaterial {
  const emissiveCol =
    opts?.emissive !== undefined
      ? new THREE.Color(opts.emissive)
      : opts?.bounceHex
      ? new THREE.Color(opts.bounceHex)
      : typeof colorHex === 'string' && !opts?.map
      ? new THREE.Color(colorHex)
      : new THREE.Color(0x000000);

  const emissiveInt =
    opts?.emissive !== undefined
      ? opts.emissiveIntensity ?? 0.03
      : opts?.bounceHex
      ? opts.bounceIntensity ?? 0.03
      : typeof colorHex === 'string' && !opts?.map
      ? opts?.bounceIntensity ?? 0.02
      : 0;

  const metal = opts?.metalness ?? 0.04;
  const rough = opts?.roughness ?? 0.5;
  const envInt = opts?.envMapIntensity ?? (metal >= 0.45 ? 0.62 : 0.22);

  const surface = opts?.surface;
  const useToon =
    !opts?.transparent &&
    surface !== 'metal' &&
    surface !== 'vfx' &&
    surface !== 'hair_gloss' &&
    (surface === 'skin' ||
      surface === 'hair' ||
      surface === 'cloth' ||
      (metal < 0.45 && (opts?.clearcoat ?? 0) === 0));

  if (useToon) {
    const gradKind: 'skin' | 'hair' | 'cloth' =
      surface === 'skin' ? 'skin' : surface === 'hair' ? 'hair' : 'cloth';
    return new THREE.MeshToonMaterial({
      color: colorHex,
      gradientMap: getToonGradient(gradKind),
      emissive: emissiveCol,
      emissiveIntensity: emissiveInt,
      side: opts?.side ?? THREE.FrontSide,
      map: opts?.map ?? null,
      bumpMap: opts?.bumpMap ?? null,
      bumpScale: opts?.bumpScale ?? 0.02,
    });
  }

  if (surface === 'hair_gloss' || (opts?.clearcoat ?? 0) > 0) {
    return new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: surface === 'hair_gloss' ? opts?.roughness ?? 0.3 : rough,
      metalness: surface === 'hair_gloss' ? opts?.metalness ?? 0.1 : metal,
      clearcoat: opts?.clearcoat ?? (surface === 'hair_gloss' ? 0.68 : 0.45),
      clearcoatRoughness: opts?.clearcoatRoughness ?? (surface === 'hair_gloss' ? 0.22 : 0.24),
      envMapIntensity: surface === 'hair_gloss' ? opts?.envMapIntensity ?? 0.62 : envInt,
      emissive: emissiveCol,
      emissiveIntensity: emissiveInt,
      transparent: opts?.transparent ?? false,
      opacity: opts?.opacity ?? 1,
      side: opts?.side ?? THREE.FrontSide,
      map: opts?.map ?? null,
      bumpMap: opts?.bumpMap ?? null,
      bumpScale: opts?.bumpScale ?? 0.02,
    });
  }

  return new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: rough,
    metalness: metal,
    envMapIntensity: envInt,
    emissive: emissiveCol,
    emissiveIntensity: emissiveInt,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    side: opts?.side ?? THREE.FrontSide,
    map: opts?.map ?? null,
    bumpMap: opts?.bumpMap ?? null,
    bumpScale: opts?.bumpScale ?? 0.02,
  });
}

let activeOutlineBoost = 1.0;

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  scale: [number, number, number],
  rot?: [number, number, number],
  castShadow = true,
  outlineWidth = 0.017
): THREE.Mesh {
  // Never pass negative scale winding into Three.js (prevents inverted faces & solid BackSide black cutouts)
  let resolvedGeo = geo;
  let sx = scale[0];
  const sy = Math.abs(scale[1]);
  const sz = Math.abs(scale[2]);
  if (sx < 0) {
    resolvedGeo = getMirroredGeoX(geo);
    sx = Math.abs(sx);
  }

  const m = new THREE.Mesh(resolvedGeo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(sx, sy, sz);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);

  // Subtle dark rim contour (inverted-hull BackSide) on body/clothing while leaving volumetric hair spikes cleanly sculpted
  const matTransparent = (mat as THREE.MeshStandardMaterial).transparent;
  const matSide = (mat as THREE.MeshStandardMaterial).side;
  if (
    activeOutlineMaterial &&
    castShadow &&
    outlineWidth > 0 &&
    !matTransparent &&
    matSide !== THREE.DoubleSide
  ) {
    const avgScale = (sx + sy + sz) / 3;
    const localThick = (outlineWidth * activeOutlineBoost) / Math.max(0.2, avgScale);
    const outGeo = getSmoothOutlineGeo(resolvedGeo, localThick);
    const outlineMesh = new THREE.Mesh(outGeo, activeOutlineMaterial);
    outlineMesh.position.copy(m.position);
    outlineMesh.scale.copy(m.scale);
    outlineMesh.rotation.copy(m.rotation);
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    parent.add(outlineMesh);
  }

  return m;
}

function buildHair3D(
  headGroup: THREE.Group,
  profile: ChibiVisualProfile,
  stageIndex = 0,
  enhancedTorreSalas = false
): THREE.Group | null {
  const isGokuBaseRefined = profile.charId === 'goku' && stageIndex === 0 && enhancedTorreSalas;
  const baseColor = new THREE.Color(profile.hairColor || '#0B0F1A');
  const baseHsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(baseHsl);
  const isCharcoalHair = baseHsl.l < 0.22 && baseHsl.s < 0.28;
  const isDarkHair = baseHsl.l < 0.16;

  const vividHair = isGokuBaseRefined
    ? '#080B12'
    : isCharcoalHair
    ? baseHsl.l >= 0.14
      ? '#121620'
      : '#090C13'
    : boostAnimeHex(profile.hairColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.72 });
  const vividSecHair = isGokuBaseRefined
    ? '#162033'
    : profile.hairSecondaryColor
    ? isCharcoalHair
      ? '#111726'
      : boostAnimeHex(profile.hairSecondaryColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.72 })
    : isCharcoalHair
    ? '#0F1522'
    : vividHair;

  const glowBoost = isCharcoalHair
    ? 0.045
    : stageIndex > 0
    ? 0.08 + Math.min(0.06, stageIndex * 0.015)
    : 0.04;
  const hairMat = makeMat(vividHair, {
    surface: isCharcoalHair ? 'hair_gloss' : 'hair',
    emissive: isCharcoalHair ? '#121C30' : vividHair,
    emissiveIntensity: glowBoost,
  });
  const secHairMat =
    profile.hairSecondaryColor || isDarkHair || isCharcoalHair
      ? makeMat(isCharcoalHair && !profile.hairSecondaryColor ? '#101624' : vividSecHair, {
          surface: isCharcoalHair ? 'hair_gloss' : 'hair',
          emissive: isCharcoalHair && !profile.hairSecondaryColor ? '#142038' : vividSecHair,
          emissiveIntensity: isCharcoalHair ? 0.05 : Math.max(0.08, glowBoost),
        })
      : hairMat;

  let electricSparksGroup: THREE.Group | null = null;
  if (profile.hasElectricSparks) {
    const sparkColor = profile.trimColor || profile.auraColor || '#38BDF8';
    const sparkMat = makeMat(sparkColor, {
      surface: 'vfx',
      emissive: sparkColor,
      emissiveIntensity: 0.96,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    sparkMat.userData.skipHitFlash = true;
    electricSparksGroup = new THREE.Group();
    const sparkSpecs: Array<[number, number, number, number, number, number, number]> = [
      [-0.36, 0.36, -0.08, 0.88, 0.95, 0.42, 0.12],
      [0.36, 0.36, -0.08, -0.88, 0.95, -0.42, -0.12],
      [-0.44, 0.14, -0.12, 0.82, 0.88, 0.84, 0.18],
      [0.44, 0.14, -0.12, -0.82, 0.88, -0.84, -0.18],
      [-0.18, 0.62, -0.12, 0.84, 0.92, 0.22, -0.16],
      [0.18, 0.62, -0.12, -0.84, 0.92, -0.22, 0.16],
    ];
    for (const [sx, sy, sz, scx, scy, rz, rx] of sparkSpecs) {
      addPart(
        electricSparksGroup,
        GEO.lightningBolt,
        sparkMat,
        [sx, sy, sz],
        [scx, scy, 0.9],
        [rx, 0, rz],
        false,
        0
      );
    }
    headGroup.add(electricSparksGroup);
  }

  const style = profile.hairStyle;
  if (style === 'bald') return electricSparksGroup;

  // Sculpted volumetric 3D hair cluster grouped directly onto headGroup (curved ribbon-blade anime locks, zero round-ball caps or straight pegs)
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  if (style === 'freezer_dome') {
    const domeMat = makeMat(profile.hairColor, { surface: 'hair', emissive: profile.hairColor, emissiveIntensity: 0.08 });
    addPart(hairGroup, GEO.hairCap, domeMat, [0, 0.01, -0.01], [0.95, 0.86, 0.94], undefined, true, 0);
    addPart(hairGroup, GEO.ear, domeMat, [-0.435, -0.04, 0.0], [1.1, 1.1, 1.1], [0, Math.PI / 2, 0], true, 0);
    addPart(hairGroup, GEO.ear, domeMat, [0.435, -0.04, 0.0], [1.1, 1.1, 1.1], [0, -Math.PI / 2, 0], true, 0);
    return electricSparksGroup;
  }

  if (style === 'cell_crown') {
    const blackCap = makeMat('#1E293B', { surface: 'hair', emissive: '#334155', emissiveIntensity: 0.08 });
    addPart(hairGroup, GEO.hairCap, blackCap, [0, 0.01, 0], [0.98, 0.9, 0.98], undefined, true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [-0.14, 0.22, -0.02], [-1.05, 1.05, 1.05], [-0.12, 0, 0.38], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [0.14, 0.22, -0.02], [1.05, 1.05, 1.05], [-0.12, 0, -0.38], true, 0);
    return electricSparksGroup;
  }

  if (style === 'buu_tentacle') {
    addPart(hairGroup, GEO.lockTwinLush, hairMat, [0, 0.3, -0.02], [1.05, 1.15, 1.05], [-0.28, 0, 0], true, 0);
    return electricSparksGroup;
  }

  if (style === 'cloud_nika') {
    const cloudMat = makeMat('#F8FAFC', {
      surface: 'hair',
      emissive: '#E0F2FE',
      emissiveIntensity: 0.3,
    });
    addPart(hairGroup, GEO.hairCap, cloudMat, [0, 0.02, -0.01], [0.99, 0.96, 0.99], undefined, true, 0);
    // Swirling sculpted Gear 5 cloud-flame locks (zero spherical puffs)
    addPart(hairGroup, GEO.lockSaiyanFlame, cloudMat, [0, 0.25, -0.03], [1.14, 0.92, 1.04], [-0.18, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, cloudMat, [-0.18, 0.24, -0.02], [-1.08, 1.05, 1.02], [-0.14, 0, 0.48], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, cloudMat, [0.18, 0.24, -0.02], [1.08, 1.05, 1.02], [-0.14, 0, -0.48], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, cloudMat, [-0.24, 0.1, -0.14], [-1.05, 0.96, 1.0], [-0.26, 0.12, 0.85], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, cloudMat, [0.24, 0.1, -0.14], [1.05, 0.96, 1.0], [-0.26, -0.12, -0.85], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, cloudMat, [-0.15, 0.23, 0.24], [0.98, 0.98, 0.95], [0.06, 0.22, 0.24], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, cloudMat, [0.15, 0.23, 0.24], [-0.98, 0.98, 0.95], [0.06, -0.22, -0.24], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, cloudMat, [-0.36, 0.05, 0.08], [-0.98, 0.94, 0.95], [0.04, 0, 0.14], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, cloudMat, [0.36, 0.05, 0.08], [0.98, 0.94, 0.95], [0.04, 0, -0.14], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, cloudMat, [0, 0.12, -0.29], [1.14, 0.82, 1.0], [-0.28, 0, 0], true, 0);
    return electricSparksGroup;
  }

  if (style === 'split_half') {
    addPart(hairGroup, GEO.hairCap, hairMat, [-0.04, 0.01, -0.01], [0.92, 0.96, 0.96], undefined, true, 0);
    addPart(hairGroup, GEO.hairCap, secHairMat, [0.04, 0.01, -0.01], [0.92, 0.96, 0.96], undefined, true, 0);
    // Clean split front curtain bangs + cheek framing locks + layered nape strands
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.08, 0.23, 0.24], [-1.05, 1.08, 1.02], [0.12, -0.14, 0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.21, 0.21, 0.21], [0.95, 0.98, 0.95], [0.08, 0.18, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.08, 0.23, 0.24], [1.05, 1.08, 1.02], [0.12, 0.14, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.21, 0.21, 0.21], [-0.95, 0.98, 0.95], [0.08, -0.18, -0.12], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.36, 0.04, 0.08], [-1.05, 1.05, 1.0], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.36, 0.04, 0.08], [1.05, 1.05, 1.0], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [-0.15, 0.06, -0.28], [-1.0, 0.95, 1.0], [-0.1, 0, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0.15, 0.06, -0.28], [1.0, 0.95, 1.0], [-0.1, 0, -0.12], true, 0);
    return electricSparksGroup;
  }

  // Sculpted non-spherical hair helmet cap framing temples & upper hairline
  addPart(hairGroup, GEO.hairCap, hairMat, [0, 0.014, -0.012], [1.01, 1.01, 1.01], undefined, true, 0);

  // Helper: dense crown-volume bridge so spiky/layered locks merge naturally with zero loose pin gaps
  const addCrownBridge = (yOffset = 0.0) => {
    addPart(hairGroup, GEO.lockHairCrownFill, hairMat, [-0.14, 0.14 + yOffset, -0.04], [-1.04, 1.02, 1.02], [-0.12, 0.06, 0.18], true, 0);
    addPart(hairGroup, GEO.lockHairCrownFill, hairMat, [0.14, 0.14 + yOffset, -0.04], [1.04, 1.02, 1.02], [-0.12, -0.06, -0.18], true, 0);
    addPart(hairGroup, GEO.lockHairCrownFill, hairMat, [0, 0.15 + yOffset, -0.13], [1.14, 1.04, 1.06], [-0.46, 0, 0], true, 0);
  };

  if (style === 'vegeta_flame') {
    if (profile.charId === 'allmight') {
      // Unmistakable twin towering golden V-antennas arching boldly upward & forward
      addCrownBridge(0.0);
      addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [-0.11, 0.19, 0.18], [0.88, 1.08, 0.92], [0.38, -0.14, 0.24], true, 0);
      addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [0.11, 0.19, 0.18], [-0.88, 1.08, 0.92], [0.38, 0.14, -0.24], true, 0);
      addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [-0.2, 0.14, -0.06], [-0.98, 0.98, 0.94], [-0.2, 0, 0.44], true, 0);
      addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [0.2, 0.14, -0.06], [0.98, 0.98, 0.94], [-0.2, 0, -0.44], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.04, 0.08], [-0.92, 0.88, 0.92], [0, 0, 0.1], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.04, 0.08], [0.92, 0.88, 0.92], [0, 0, -0.1], true, 0);
    } else {
      // Vegeta's towering multi-tiered flame crown + sharp widow-peak drop + cheek sideburns
      addCrownBridge(0.02);
      addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.19, -0.03], [1.26, 1.2, 1.14], [-0.14, 0, 0], true, 0);
      addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [-0.12, 0.2, -0.03], [-1.04, 1.08, 1.0], [-0.1, 0.04, 0.14], true, 0);
      addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [0.12, 0.2, -0.03], [1.04, 1.08, 1.0], [-0.1, -0.04, -0.14], true, 0);
      addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [-0.19, 0.11, -0.08], [-0.98, 0.96, 0.94], [-0.28, 0.08, 0.34], true, 0);
      addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [0.19, 0.11, -0.08], [0.98, 0.96, 0.94], [-0.28, -0.08, -0.34], true, 0);
      addPart(hairGroup, GEO.lockBangArch, hairMat, [0, 0.244, 0.236], [0.92, 0.66, 0.9], [0.06, 0, 0], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.055, 0.07], [-0.9, 0.84, 0.9], [0, 0, 0.08], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.055, 0.07], [0.9, 0.84, 0.9], [0, 0, -0.08], true, 0);
      addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.12, -0.27], [1.14, 0.78, 0.98], [-0.32, 0, 0], true, 0);
    }
  } else if (style === 'spiky_saiyan') {
    // Classic Anime Goku silhouette:
    // Full cranium + towering top crest + 3 iconic right Saiyan wings + 2 bold left wings + nape spikes + sculpted bangs framing brow & temples
    addCrownBridge(isGokuBaseRefined ? 0.018 : 0.01);
    addPart(hairGroup, GEO.bowlCrown, hairMat, [0, 0.036, -0.045], [1.04, 0.97, 1.05], [-0.14, 0, 0], true, 0);

    // Sweeping upper crest spike
    addPart(hairGroup, GEO.lockGokuCrest, hairMat, [-0.04, 0.264, -0.04], [isGokuBaseRefined ? 1.24 : 1.18, isGokuBaseRefined ? 1.24 : 1.2, 1.1], [-0.08, 0.06, 0.08], true, 0);

    // Viewer's-left broad wing spikes (upper-left & cheek-level left)
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [-0.18, 0.172, -0.04], [-1.3, 1.2, 1.08], [-0.06, 0.08, -0.24], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, secHairMat, [-0.195, 0.025, -0.07], [-1.14, 1.06, 1.02], [-0.06, 0.14, 0.22], true, 0);

    // Viewer's-right classic 3 Saiyan wing spikes (upper-right, mid-right long, lower-right downward)
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [0.13, 0.232, -0.03], [1.22, 1.2, 1.08], [-0.1, -0.05, 0.3], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [0.205, 0.124, -0.05], [1.34, 1.22, 1.1], [-0.06, -0.08, 0.04], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, secHairMat, [0.195, 0.005, -0.08], [1.16, 1.06, 1.02], [-0.06, -0.12, -0.26], true, 0);

    // Cohesive rounded occipital back hair mass + 4 lower-nape upward-curled tail spikes
    addPart(hairGroup, GEO.lockHairCrownFill, hairMat, [0, 0.06, -0.2], [1.3, 0.98, 1.12], [-0.72, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockGokuNapeSpike, secHairMat, [-0.21, -0.03, -0.24], [-1.08, 1.06, 1.04], [0.06, 0.18, 0.14], true, 0);
    addPart(hairGroup, GEO.lockGokuNapeSpike, secHairMat, [-0.07, -0.07, -0.27], [-0.96, 0.98, 1.0], [0.08, 0.06, 0.08], true, 0);
    addPart(hairGroup, GEO.lockGokuNapeSpike, secHairMat, [0.07, -0.07, -0.27], [0.96, 0.98, 1.0], [0.08, -0.06, -0.08], true, 0);
    addPart(hairGroup, GEO.lockGokuNapeSpike, secHairMat, [0.21, -0.03, -0.24], [1.08, 1.06, 1.04], [0.06, -0.18, -0.14], true, 0);

    // Sculpted forehead bangs framing upper brow & temples cleanly without covering expressive eyes
    addPart(hairGroup, GEO.lockBangForehead, hairMat, [-0.15, 0.252, 0.232], [1.02, 0.94, 1.0], [0.05, 0.17, 0.18], true, 0);
    addPart(hairGroup, GEO.lockSsj2CenterBang, hairMat, [-0.01, 0.258, 0.246], [1.0, 0.92, 1.0], [0.06, -0.03, -0.05], true, 0);
    addPart(hairGroup, GEO.lockBangForehead, hairMat, [0.145, 0.252, 0.232], [-1.0, 0.94, 1.0], [0.05, -0.16, -0.17], true, 0);
    addPart(hairGroup, GEO.lockSsj2TempleBang, secHairMat, [-0.248, 0.218, 0.18], [0.86, 0.8, 0.92], [0.04, 0.26, 0.22], true, 0);
    addPart(hairGroup, GEO.lockSsj2TempleBang, secHairMat, [0.248, 0.218, 0.18], [-0.86, 0.8, 0.92], [0.04, -0.26, -0.22], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.354, 0.042, 0.085], [-0.94, 0.88, 0.94], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.354, 0.042, 0.085], [0.94, 0.88, 0.94], [0.04, 0, -0.08], true, 0);
  } else if (style === 'ssj2_spiky') {
    // Super Saiyan 2 / SSB / UI Dominado: unified thick sculpted golden crown + crisp vertical/swept Saiyan blades + signature center forehead lock clear of eyes
    addCrownBridge(0.02);
    // Central towering core blade + overlapping left/right wing blades (overlapping roots = zero gaps)
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.19, -0.03], [1.16, 1.18, 1.08], [-0.16, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [-0.09, 0.19, -0.03], [-1.1, 1.12, 1.02], [-0.15, 0.05, 0.14], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [0.09, 0.19, -0.03], [1.1, 1.12, 1.02], [-0.15, -0.05, -0.14], true, 0);
    // Outer upper & cheek-level swept Saiyan spikes emerging seamlessly from the crown bridge
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [-0.16, 0.14, -0.05], [-1.08, 1.08, 1.0], [-0.14, 0.08, 0.06], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [0.16, 0.14, -0.05], [1.08, 1.08, 1.0], [-0.14, -0.08, -0.06], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.21, 0.04, -0.08], [-0.96, 0.96, 0.94], [-0.12, 0.12, 0.44], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.21, 0.04, -0.08], [0.96, 0.96, 0.94], [-0.12, -0.12, -0.44], true, 0);
    // Dense rear crown & nape blades so profile/3-4 angle looks solid and fierce
    addPart(hairGroup, GEO.lockSsj2Flank, hairMat, [-0.13, 0.13, -0.22], [-1.04, 1.02, 0.98], [-0.62, -0.16, 0.3], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, hairMat, [0.13, 0.13, -0.22], [1.04, 1.02, 0.98], [-0.62, 0.16, -0.3], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.09, -0.27], [1.16, 0.86, 1.0], [-0.36, 0, 0], true, 0);
    // Iconic SSJ2 center forehead lock (drops cleanly between brows, never crossing iris) + 2 sharp temple sweeps + tight cheek sideburns
    addPart(hairGroup, GEO.lockSsj2CenterBang, hairMat, [0.015, 0.244, 0.232], [1.04, 1.04, 1.02], [0.06, -0.04, -0.06], true, 0);
    addPart(hairGroup, GEO.lockSsj2TempleBang, secHairMat, [-0.178, 0.238, 0.21], [0.92, 0.88, 0.94], [0.04, 0.16, 0.16], true, 0);
    addPart(hairGroup, GEO.lockSsj2TempleBang, secHairMat, [0.184, 0.238, 0.21], [-0.92, 0.88, 0.94], [0.04, -0.16, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.045, 0.085], [-0.94, 0.9, 0.94], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.045, 0.085], [0.94, 0.9, 0.94], [0.04, 0, -0.08], true, 0);
  } else if (style === 'spiky_ssj') {
    // Super Saiyan 1 / Broly-lite / Super forms: dense swept-up golden locks + 4 crisp parted forehead bangs
    addCrownBridge(0.01);
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.19, -0.02], [1.18, 1.08, 1.08], [-0.14, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [-0.11, 0.19, -0.03], [-1.1, 1.06, 1.02], [-0.12, 0.06, 0.22], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [0.11, 0.19, -0.03], [1.1, 1.06, 1.02], [-0.12, -0.06, -0.22], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [-0.18, 0.12, -0.07], [-1.06, 1.02, 0.98], [-0.18, 0.1, 0.34], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [0.18, 0.12, -0.07], [1.06, 1.02, 0.98], [-0.18, -0.1, -0.34], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.15, 0.13, -0.24], [-1.02, 0.98, 0.98], [-0.62, -0.16, 0.34], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.15, 0.13, -0.24], [1.02, 0.98, 0.98], [-0.62, 0.16, -0.34], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.27], [1.14, 0.84, 0.98], [-0.34, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.135, 0.25, 0.228], [-1.0, 0.96, 0.96], [0.06, 0.14, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.135, 0.25, 0.228], [1.0, 0.96, 0.96], [0.06, -0.14, -0.16], true, 0);
    addPart(hairGroup, GEO.lockBangForehead, secHairMat, [-0.03, 0.256, 0.238], [0.92, 0.92, 0.96], [0.05, 0.03, 0.04], true, 0);
    addPart(hairGroup, GEO.lockBangForehead, secHairMat, [0.04, 0.256, 0.238], [-0.9, 0.88, 0.96], [0.05, -0.04, -0.05], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.045, 0.085], [-0.94, 0.88, 0.94], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.045, 0.085], [0.94, 0.88, 0.94], [0.04, 0, -0.08], true, 0);
  } else if (style === 'spiky_naruto') {
    addCrownBridge(0.0);
    const spikeRing = [-0.21, -0.1, 0.0, 0.1, 0.21];
    for (let i = 0; i < spikeRing.length; i += 1) {
      const x = spikeRing[i];
      const mat = i % 2 === 1 ? secHairMat : hairMat;
      addPart(
        hairGroup,
        GEO.lockSsj2Flank,
        mat,
        [x * 0.78, 0.18 + (1 - Math.abs(x) * 1.3) * 0.06, -0.04],
        [x < 0 ? -0.92 : 0.92, 0.82 + (i % 2) * 0.12, 0.92],
        [-0.2, 0, -x * 1.55],
        true,
        0
      );
    }
    for (const rx of [-0.16, 0, 0.16]) {
      addPart(hairGroup, GEO.lockBackLayer, hairMat, [rx, 0.12, -0.25], [rx < 0 ? -0.94 : 0.94, 0.8, 0.92], [-0.38, 0, -rx * 1.0], true, 0);
    }
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.17, 0.252, 0.215], [0.94, 0.86, 0.94], [0.04, 0.15, 0.18], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [-0.025, 0.258, 0.228], [0.96, 0.9, 0.96], [0.06, 0, 0.04], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.135, 0.252, 0.22], [-0.94, 0.88, 0.94], [0.04, -0.15, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.045, 0.08], [-0.94, 0.88, 0.94], [0.04, 0, 0.1], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.045, 0.08], [0.94, 0.88, 0.94], [0.04, 0, -0.1], true, 0);
  } else if (style === 'ichigo_spiky') {
    // Ichigo's sharp forward-layered orange/hollow-white anime hair blades
    addCrownBridge(0.0);
    for (let i = -2; i <= 2; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSsj2Wing,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.085, 0.19, -0.02],
        [i < 0 ? -0.9 : 0.9, 0.88 + (2 - Math.abs(i)) * 0.06, 0.88],
        [0.08, -i * 0.1, -i * 0.36 - 0.14],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.115, 0.25, 0.226], [-0.98, 0.96, 0.96], [0.06, 0.14, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.115, 0.25, 0.226], [0.98, 0.94, 0.96], [0.06, -0.14, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.05, 0.09], [-0.98, 0.94, 0.96], [0.04, 0, 0.1], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.05, 0.09], [0.98, 0.94, 0.96], [0.04, 0, -0.1], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.1, -0.27], [1.14, 0.84, 0.98], [-0.28, 0, 0], true, 0);
  } else if (style === 'megumi_urchin') {
    // Radial cohesive sea-urchin anime locks (Megumi, Yuji, Sanemi, Kirishima) rooted into crown bridge
    addCrownBridge(0.01);
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI * 2) / 8 + 0.18;
      const mat = i % 2 === 0 ? hairMat : secHairMat;
      addPart(
        hairGroup,
        GEO.lockSsj2Wing,
        mat,
        [Math.cos(ang) * 0.15, 0.17, Math.sin(ang) * 0.15 - 0.02],
        [Math.cos(ang) < 0 ? -0.92 : 0.92, 0.9, 0.9],
        [Math.sin(ang) * 0.44, 0, -Math.cos(ang) * 0.54],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.21, -0.02], [0.98, 0.84, 0.96], [-0.08, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.145, 0.252, 0.228], [0.96, 0.9, 0.96], [0.04, 0.14, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.145, 0.252, 0.228], [-0.96, 0.9, 0.96], [0.04, -0.14, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.045, 0.08], [-0.94, 0.88, 0.94], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.045, 0.08], [0.94, 0.88, 0.94], [0.04, 0, -0.08], true, 0);
  } else if (style === 'broly_wild') {
    // Wild voluminous Broly Saiyan mane + sweeping horned crown + layered back locks
    addCrownBridge(0.02);
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.22, -0.02], [1.34, 1.24, 1.2], [-0.18, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [-0.16, 0.19, -0.04], [-1.22, 1.18, 1.1], [-0.12, 0.08, 0.44], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [0.16, 0.19, -0.04], [1.22, 1.18, 1.1], [-0.12, -0.08, -0.44], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [-0.22, 0.05, -0.1], [-1.14, 1.08, 1.02], [-0.18, 0.12, 0.86], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [0.22, 0.05, -0.1], [1.14, 1.08, 1.02], [-0.18, -0.12, -0.86], true, 0);
    addPart(hairGroup, GEO.lockBackFlow, hairMat, [-0.14, 0.08, -0.28], [-1.1, 1.14, 1.04], [-0.18, 0, 0.18], true, 0);
    addPart(hairGroup, GEO.lockBackFlow, secHairMat, [0.14, 0.08, -0.28], [1.1, 1.14, 1.04], [-0.18, 0, -0.18], true, 0);
    addPart(hairGroup, GEO.lockSsj2CenterBang, hairMat, [0.02, 0.252, 0.236], [1.02, 0.96, 1.0], [0.06, -0.05, -0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [-0.355, 0.04, 0.09], [-1.04, 1.04, 1.0], [0.06, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [0.355, 0.04, 0.09], [1.04, 1.04, 1.0], [0.06, 0, -0.08], true, 0);
  } else if (style === 'killua_fluffy') {
    // Killua / Toshiro fluffy layered swooping bangs & flared tousled crown
    addCrownBridge(0.0);
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockBangSweep, i % 2 === 0 ? hairMat : secHairMat, [i * 0.105, 0.252, 0.22], [i < 0 ? -0.94 : 0.94, 0.92, 0.94], [0.05, -i * 0.1, -i * 0.14], true, 0);
    }
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [-0.18, 0.19, -0.04], [-0.94, 0.88, 0.92], [-0.14, 0, 0.34], true, 0);
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [0.18, 0.19, -0.04], [0.94, 0.88, 0.92], [-0.14, 0, -0.34], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [-0.35, 0.06, 0.07], [-1.0, 0.94, 0.96], [0.06, 0, 0.14], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [0.35, 0.06, 0.07], [1.0, 0.94, 0.96], [0.06, 0, -0.14], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.28], [1.16, 0.8, 0.98], [-0.26, 0, 0], true, 0);
  } else if (style === 'rengoku_flame') {
    // Rengoku / Endeavor golden lion-mane curtain with crimson flame tips
    addCrownBridge(0.01);
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockSsj2Wing, i === 0 ? hairMat : secHairMat, [i * 0.1, 0.19, -0.05], [i < 0 ? -0.98 : 0.98, 1.02, 0.98], [-0.26, 0, -i * 0.24], true, 0);
    }
    addPart(hairGroup, GEO.lockBackFlow, secHairMat, [-0.16, 0.08, -0.27], [-1.08, 1.12, 1.02], [-0.08, 0, 0.22], true, 0);
    addPart(hairGroup, GEO.lockBackFlow, secHairMat, [0.16, 0.08, -0.27], [1.08, 1.12, 1.02], [-0.08, 0, -0.22], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [-0.355, 0.04, 0.09], [-1.06, 1.16, 1.0], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [0.355, 0.04, 0.09], [1.06, 1.16, 1.0], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.145, 0.252, 0.228], [0.94, 0.9, 0.94], [0.04, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.145, 0.252, 0.228], [-0.94, 0.9, 0.94], [0.04, -0.12, -0.16], true, 0);
  } else if (style === 'hisoka_slick') {
    // Hisoka tall swept-back pompadour wave + sharp temple frame
    addCrownBridge(0.0);
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.2, -0.04], [1.06, 1.02, 1.04], [-0.6, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [-0.15, 0.18, -0.13], [-0.94, 0.94, 0.94], [-0.66, 0, 0.28], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [0.15, 0.18, -0.13], [0.94, 0.94, 0.94], [-0.66, 0, -0.28], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.06, 0.07], [-0.9, 0.8, 0.9], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.06, 0.07], [0.9, 0.8, 0.9], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.13, 0.254, 0.222], [-0.76, 0.72, 0.8], [0.04, -0.1, -0.16], true, 0);
  } else if (style === 'garou_horns') {
    // Garou iconic twin outward flared wolf-horn hair wings
    addCrownBridge(0.01);
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [-0.16, 0.18, -0.02], [-1.2, 1.14, 1.06], [-0.08, 0, 0.18], true, 0);
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [0.16, 0.18, -0.02], [1.2, 1.14, 1.06], [-0.08, 0, -0.18], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [-0.2, 0.13, -0.15], [-0.98, 0.94, 0.94], [-0.35, 0, 0.48], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [0.2, 0.13, -0.15], [0.98, 0.94, 0.94], [-0.35, 0, -0.48], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.11, 0.25, 0.225], [-0.96, 0.92, 0.94], [0.05, -0.12, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.11, 0.25, 0.225], [0.96, 0.92, 0.94], [0.05, 0.12, -0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.27], [1.14, 0.8, 0.98], [-0.32, 0, 0], true, 0);
  } else if (style === 'trunks_parted') {
    // Trunks / Uryu sharp center-parted sleek curtain bangs + clean nape undercut
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.11, 0.25, 0.228], [-1.08, 1.04, 1.0], [0.07, -0.15, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.11, 0.25, 0.228], [1.08, 1.04, 1.0], [0.07, 0.15, -0.12], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [-0.345, 0.05, 0.08], [-1.02, 1.04, 0.98], [0.08, 0, 0.06], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [0.345, 0.05, 0.08], [1.02, 1.04, 0.98], [0.08, 0, -0.06], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.08, -0.27], [1.18, 0.78, 0.98], [-0.1, 0, 0], true, 0);
  } else if (style === 'mitsuri_braids') {
    // Mitsuri Sakura-pink crown + 3 lush pink/lime-green twin+back braids
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.252, 0.225], [0.96, 0.9, 0.96], [0.04, 0.1, 0.14], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.14, 0.252, 0.225], [-0.96, 0.9, 0.96], [0.04, -0.1, -0.14], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [-0.355, 0.05, 0.08], [-1.04, 1.12, 1.0], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [0.355, 0.05, 0.08], [1.04, 1.12, 1.0], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [-0.35, -0.08, 0.06], [-0.9, 1.12, 0.9], [0.22, 0.16, 0.2], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [0.35, -0.08, 0.06], [0.9, 1.12, 0.9], [0.22, -0.16, -0.2], true, 0);
    addPart(hairGroup, GEO.lockPonytail, secHairMat, [0, 0.1, -0.31], [1.08, 1.18, 1.06], [-0.1, 0, 0], true, 0);
  } else if (style === 'gohan_beast_hair') {
    // Gohan SSJ2 / Beast towering vertical crown spikes + thick single forehead bang lock
    addCrownBridge(0.02);
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.21, -0.02], [1.22, 1.32, 1.14], [-0.14, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [-0.12, 0.2, -0.03], [-1.1, 1.22, 1.04], [-0.14, 0, 0.24], true, 0);
    addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [0.12, 0.2, -0.03], [1.1, 1.22, 1.04], [-0.14, 0, -0.24], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [-0.19, 0.12, -0.12], [-1.02, 1.02, 0.96], [-0.32, 0, 0.44], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, secHairMat, [0.19, 0.12, -0.12], [1.02, 1.02, 0.96], [-0.32, 0, -0.44], true, 0);
    addPart(hairGroup, GEO.lockSsj2CenterBang, hairMat, [0.02, 0.248, 0.234], [1.04, 1.04, 1.0], [0.07, -0.05, -0.07], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.05, 0.08], [-0.94, 0.92, 0.94], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.05, 0.08], [0.94, 0.92, 0.94], [0.04, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.09, -0.27], [1.14, 0.84, 0.98], [-0.3, 0, 0], true, 0);
  } else if (style === 'luffy_bangs') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockBangArch, hairMat, [i * 0.1, 0.234, 0.224], [i < 0 ? 0.94 : -0.94, 0.86, 0.94], [0.05, -i * 0.08, -i * 0.15], true, 0);
    }
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.355, 0.04, 0.06], [-0.94, 0.86, 0.94], [0, 0, 0.14], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.355, 0.04, 0.06], [0.94, 0.86, 0.94], [0, 0, -0.14], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [-0.12, 0.04, -0.28], [-0.98, 0.72, 0.94], [-0.18, 0, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0.12, 0.04, -0.28], [0.98, 0.72, 0.94], [-0.18, 0, -0.12], true, 0);
  } else if (style === 'sasuke_duckbutt') {
    addCrownBridge(0.0);
    for (let i = -2; i <= 2; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSsj2Flank,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.095, 0.13 - Math.abs(i) * 0.025, -0.23],
        [i < 0 ? -1.0 : 1.0, 0.96, 0.96],
        [-0.9, 0, -i * 0.42],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.34, 0.05, 0.105], [-1.08, 1.12, 1.02], [0.1, 0, 0.06], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.34, 0.05, 0.105], [1.08, 1.12, 1.02], [0.1, 0, -0.06], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.09, 0.252, 0.228], [-0.98, 0.96, 0.96], [0.06, 0.12, 0.14], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.105, 0.252, 0.228], [0.96, 0.92, 0.96], [0.06, -0.14, -0.16], true, 0);
  } else if (style === 'gojo_tall') {
    addCrownBridge(0.02);
    for (let i = -3; i <= 3; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSsj2Wing,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.072, 0.19 + (3 - Math.abs(i)) * 0.026, -0.02],
        [i < 0 ? -0.9 : 0.9, 0.88, 0.88],
        [-0.14, 0, -i * 0.2],
        true,
        0
      );
    }
    for (const rx of [-0.15, 0, 0.15]) {
      addPart(hairGroup, GEO.lockSsj2Flank, hairMat, [rx, 0.14, -0.22], [rx < 0 ? -0.92 : 0.92, 0.88, 0.9], [-0.58, 0, -rx * 1.0], true, 0);
    }
    if (profile.headgear === 'none') {
      addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.135, 0.254, 0.228], [-0.94, 0.92, 0.94], [0.04, 0.14, 0.14], true, 0);
      addPart(hairGroup, GEO.lockBangArch, hairMat, [0.08, 0.258, 0.236], [0.94, 0.92, 0.94], [0.04, -0.1, -0.14], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.04, 0.08], [-0.92, 0.88, 0.92], [0, 0, 0.08], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.04, 0.08], [0.92, 0.88, 0.92], [0, 0, -0.08], true, 0);
    }
  } else if (style === 'jinwoo_monarch' || style === 'levi_undercut') {
    // Sleek layered curtain/comma bangs + undercut side sweeps + textured back layers
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [-0.095, 0.25, 0.228], [-1.02, 0.96, 0.98], [0.06, -0.14, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.095, 0.25, 0.228], [1.02, 0.96, 0.98], [0.06, 0.14, -0.12], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.2, 0.232, 0.195], [0.94, 0.86, 0.94], [0.04, 0.18, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.2, 0.232, 0.195], [-0.94, 0.86, 0.94], [0.04, -0.18, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.05, 0.08], [-0.98, 0.94, 0.96], [0.06, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.05, 0.08], [0.98, 0.94, 0.96], [0.06, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.08, -0.27], [1.18, 0.72, 0.98], [-0.12, 0, 0], true, 0);
  } else if (style === 'deku_curls') {
    // Sculpted layered wild forest-green curly tufts (zero spherical balls or loose gaps)
    addCrownBridge(0.0);
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      addPart(
        hairGroup,
        GEO.lockSsj2Flank,
        i % 2 === 1 ? secHairMat : hairMat,
        [Math.cos(ang) * 0.15, 0.19, Math.sin(ang) * 0.14 - 0.02],
        [Math.cos(ang) < 0 ? -0.94 : 0.94, 0.84, 0.9],
        [Math.sin(ang) * 0.38, 0, -Math.cos(ang) * 0.5],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.145, 0.256, 0.222], [0.96, 0.88, 0.94], [0.04, 0.16, 0.2], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.015, 0.262, 0.232], [0.92, 0.86, 0.92], [0.04, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.155, 0.256, 0.222], [-0.96, 0.88, 0.94], [0.04, -0.16, -0.2], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.355, 0.05, 0.08], [-0.98, 0.92, 0.94], [0.04, 0, 0.12], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.355, 0.05, 0.08], [0.98, 0.92, 0.94], [0.04, 0, -0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.08, -0.28], [1.16, 0.82, 0.98], [-0.24, 0, 0], true, 0);
  } else if (style === 'tanjiro_swept') {
    addCrownBridge(0.0);
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockSsj2Flank, i % 2 === 0 ? hairMat : secHairMat, [i * 0.095, 0.18, -0.07], [i < 0 ? -0.98 : 0.98, 0.92, 0.94], [-0.46, 0, -i * 0.36], true, 0);
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.135, 0.256, 0.224], [0.94, 0.9, 0.94], [0.04, -0.12, -0.18], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.34, 0.06, 0.06], [-0.94, 0.86, 0.92], [0, 0, 0.1], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.34, 0.06, 0.06], [0.94, 0.86, 0.92], [0, 0, -0.1], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.27], [1.12, 0.78, 0.96], [-0.24, 0, 0], true, 0);
  } else if (style === 'tall_gon') {
    addCrownBridge(0.02);
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.2, -0.02], [1.2, 1.32, 1.12], [-0.08, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, hairMat, [-0.12, 0.17, 0.02], [-0.96, 1.0, 0.96], [0.06, 0, 0.34], true, 0);
    addPart(hairGroup, GEO.lockSsj2Flank, hairMat, [0.12, 0.17, 0.02], [0.96, 1.0, 0.96], [0.06, 0, -0.34], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.11, 0.252, 0.224], [0.92, 0.84, 0.92], [0.04, 0.1, 0.15], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.11, 0.252, 0.224], [-0.92, 0.84, 0.92], [0.04, -0.1, -0.15], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.045, 0.08], [-0.9, 0.86, 0.9], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.045, 0.08], [0.9, 0.86, 0.9], [0.04, 0, -0.08], true, 0);
  } else if (style === 'madara_mane' || style === 'long_wild') {
    addCrownBridge(0.01);
    for (let i = -2; i <= 2; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSsj2Flank,
        i === 0 ? secHairMat : hairMat,
        [i * 0.13, 0.12, -0.24],
        [i < 0 ? -1.12 : 1.12, 1.12, 1.08],
        [-1.18, 0, -i * 0.22],
        true,
        0
      );
      addPart(
        hairGroup,
        GEO.lockBackLayer,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.125, 0.08, -0.27],
        [i < 0 ? -1.06 : 1.06, 1.12, 1.0],
        [-0.08, 0, -i * 0.14],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.345, 0.04, 0.09], [-1.08, 1.16, 1.04], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.345, 0.04, 0.09], [1.08, 1.16, 1.04], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.135, 0.256, 0.228], [-0.98, 0.94, 0.96], [0.04, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.135, 0.256, 0.228], [0.98, 0.94, 0.96], [0.04, -0.12, -0.16], true, 0);
    if (profile.charId === 'nezuko') {
      const bowMat = makeMat('#F472B6', { surface: 'cloth', emissive: '#EC4899', emissiveIntensity: 0.24 });
      addPart(hairGroup, GEO.obiKnot, bowMat, [-0.24, 0.28, 0.16], [0.95, 0.95, 0.95], [0.2, 0.2, 0.3], false);
    }
  } else if (style === 'kakashi_slant' || style === 'blindfold') {
    addCrownBridge(0.01);
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockSsj2Wing, hairMat, [i * 0.08, 0.2, -0.04], [0.96, 0.96, 0.96], [-0.14, 0, -0.36 - i * 0.2], true, 0);
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.105, 0.254, 0.224], [0.94, 0.92, 0.94], [0.04, -0.1, -0.16], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0.04, 0.08, -0.27], [1.1, 0.8, 0.96], [-0.18, 0, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.04, 0.08], [-0.9, 0.84, 0.9], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.04, 0.08], [0.9, 0.84, 0.9], [0, 0, -0.08], true, 0);
  } else if (style === 'twintails') {
    const tieMat = makeMat(profile.trimColor || '#FACC15', { surface: 'metal', roughness: 0.25, metalness: 0.65 });
    addPart(hairGroup, GEO.ringBand, tieMat, [-0.36, 0.14, -0.08], [0.085, 0.085, 0.2], [0.2, 0.4, 0.3], true, 0);
    addPart(hairGroup, GEO.ringBand, tieMat, [0.36, 0.14, -0.08], [0.085, 0.085, 0.2], [0.2, -0.4, -0.3], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [-0.36, 0.14, -0.08], [-1.05, 1.05, 1.05], [0.12, 0.18, 0.34], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [0.36, 0.14, -0.08], [1.05, 1.05, 1.05], [0.12, -0.18, -0.34], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.256, 0.224], [0.96, 0.88, 0.94], [0.04, 0.1, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.14, 0.256, 0.224], [-0.96, 0.88, 0.94], [0.04, -0.1, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.04, 0.08], [-0.94, 0.92, 0.94], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.04, 0.08], [0.94, 0.92, 0.94], [0.04, 0, -0.08], true, 0);
  } else if (style === 'ponytail') {
    const tieMat = makeMat(profile.trimColor || '#EF4444', { surface: 'metal', roughness: 0.28, metalness: 0.5 });
    addPart(hairGroup, GEO.ringBand, tieMat, [0, 0.18, -0.33], [0.09, 0.09, 0.2], [Math.PI / 2 - 0.2, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [0, 0.18, -0.34], [1.14, 1.15, 1.14], [-0.12, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.05, 0.09], [-0.98, 0.98, 0.94], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.05, 0.09], [0.98, 0.98, 0.94], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.12, 0.256, 0.224], [-0.92, 0.88, 0.92], [0.04, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.12, 0.256, 0.224], [0.92, 0.88, 0.92], [0.04, -0.12, -0.16], true, 0);
  } else if (style === 'topknot') {
    const tieMat = makeMat(profile.trimColor || '#FACC15', { surface: 'metal', roughness: 0.3, metalness: 0.55 });
    addPart(hairGroup, GEO.ringBand, tieMat, [0, 0.4, -0.09], [0.085, 0.085, 0.18], [Math.PI / 2, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [0, 0.41, -0.09], [0.88, 0.74, 0.88], [-0.35, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, hairMat, [0, 0.45, -0.12], [0.78, 0.72, 0.78], [0.32, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.04, 0.08], [-0.9, 0.86, 0.9], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.04, 0.08], [0.9, 0.86, 0.9], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.11, 0.256, 0.224], [-0.88, 0.86, 0.9], [0.04, 0.12, 0.14], true, 0);
  } else if (style === 'pompadour') {
    addCrownBridge(0.0);
    addPart(hairGroup, GEO.lockSsj2Core, hairMat, [0, 0.2, 0.12], [1.18, 0.86, 1.15], [0.96, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.04, 0.06], [-0.92, 0.86, 0.92], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.04, 0.06], [0.92, 0.86, 0.92], [0, 0, -0.08], true, 0);
  } else if (style === 'afro') {
    // Textured layered curly crown (zero giant sphere ball)
    addPart(hairGroup, GEO.hairCap, hairMat, [0, 0.06, -0.02], [1.15, 1.08, 1.13], undefined, true, 0);
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2;
      addPart(hairGroup, GEO.lockSideCurl, i % 2 === 0 ? hairMat : secHairMat, [Math.cos(ang) * 0.29, 0.22, Math.sin(ang) * 0.27 - 0.04], [Math.cos(ang) < 0 ? -1.06 : 1.06, 0.94, 1.06], [Math.sin(ang) * 0.22, ang, -Math.cos(ang) * 0.22], true, 0);
    }
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.13, 0.262, 0.232], [0.98, 0.74, 0.96], [0.05, 0.1, 0.14], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.13, 0.262, 0.232], [-0.98, 0.74, 0.96], [0.05, -0.1, -0.14], true, 0);
  } else if (style === 'bowl_cut') {
    // Cel-shaded sculpted 3D anime bowl cut (Rock Lee / Might Guy): smooth dome helmet + straight horizontal bangs cleanly above bushy brows
    const bowlGlossMat = makeMat(profile.hairColor || '#0F172A', {
      surface: 'hair',
      emissive: profile.hairColor || '#1E293B',
      emissiveIntensity: 0.08,
    });
    addPart(hairGroup, GEO.bowlCrown, bowlGlossMat, [0, 0.05, -0.015], [0.97, 1.0, 0.98], undefined, true, 0);
    for (let i = -2; i <= 2; i += 1) {
      const ang = i * 0.25;
      addPart(
        hairGroup,
        GEO.bowlBangPlate,
        bowlGlossMat,
        [Math.sin(ang) * 0.325, 0.254, Math.cos(ang) * 0.335 - 0.01],
        [0.92, 0.76, 0.96],
        [-0.14, ang, 0],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.bowlBangPlate, bowlGlossMat, [-0.36, 0.13, 0.07], [0.8, 0.84, 0.95], [0, -Math.PI * 0.44, 0.04], true, 0);
    addPart(hairGroup, GEO.bowlBangPlate, bowlGlossMat, [0.36, 0.13, 0.07], [0.8, 0.84, 0.95], [0, Math.PI * 0.44, -0.04], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, bowlGlossMat, [0, 0.09, -0.27], [1.08, 0.55, 0.92], [-0.08, 0, 0], true, 0);
  } else if (style === 'bob_cut') {
    // Sleek sculpted curved bob shell + layered front bangs hugging jawline
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.345, 0.06, 0.04], [-1.14, 0.98, 1.12], [0.04, 0, 0.04], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.345, 0.06, 0.04], [1.14, 0.98, 1.12], [0.04, 0, -0.04], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.26, 0.215], [1.04, 0.68, 0.94], [0.04, 0.08, 0.06], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.0, 0.266, 0.225], [1.04, 0.68, 0.94], [0.04, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.14, 0.26, 0.215], [-1.04, 0.68, 0.94], [0.04, -0.08, -0.06], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [-0.14, 0.08, -0.27], [-1.12, 0.72, 0.98], [-0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0.14, 0.08, -0.27], [1.12, 0.72, 0.98], [-0.08, 0, -0.08], true, 0);
  } else if (style === 'sanji_swoop') {
    // Iconic golden swept bang draping diagonally across right eye while keeping left eye crisp & clear
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.11, 0.205, 0.242], [1.28, 1.38, 1.06], [0.08, -0.14, -0.26], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.155, 0.256, 0.222], [0.94, 0.82, 0.94], [0.04, 0.14, 0.18], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.04, 0.08], [-0.96, 0.92, 0.94], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.27], [1.16, 0.7, 0.98], [-0.12, 0, 0], true, 0);
  } else if (style === 'moss_crop') {
    addCrownBridge(-0.01);
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockBangArch, hairMat, [i * 0.1, 0.254, 0.214], [0.88, 0.66, 0.9], [0.04, -i * 0.08, -i * 0.14], true, 0);
    }
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.345, 0.06, 0.06], [-0.9, 0.78, 0.9], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.345, 0.06, 0.06], [0.9, 0.78, 0.9], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.27], [1.1, 0.68, 0.94], [-0.12, 0, 0], true, 0);
  } else {
    // Rich layered short anime cut (cohesive crown volume + layered bangs, never bare or pinned)
    addCrownBridge(-0.01);
    for (let i = -1; i <= 1; i += 1) {
      addPart(hairGroup, GEO.lockSsj2Flank, i === 0 ? secHairMat : hairMat, [i * 0.11, 0.18, -0.04], [i < 0 ? -0.86 : 0.86, 0.78, 0.88], [-0.14, 0, -i * 0.28], true, 0);
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.125, 0.256, 0.224], [-0.96, 0.88, 0.94], [0.04, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.125, 0.256, 0.224], [0.96, 0.88, 0.94], [0.04, -0.12, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.345, 0.05, 0.07], [-0.94, 0.88, 0.92], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.345, 0.05, 0.07], [0.94, 0.88, 0.92], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.27], [1.14, 0.74, 0.96], [-0.14, 0, 0], true, 0);
  }

  // Denji transformed forehead chainsaw crest
  if (profile.backGear === 'chainsaw' && stageIndex > 0) {
    const steelMat = makeMat('#E2E8F0', { roughness: 0.16, metalness: 0.9 });
    const jawMat = makeMat('#DC2626', { roughness: 0.32, metalness: 0.4 });
    addPart(headGroup, GEO.pauldron, jawMat, [0, 0.14, 0.24], [1.4, 1.6, 1.4], [0.4, Math.PI / 2, 0]);
    addPart(headGroup, GEO.greatSwordBlade, steelMat, [0, 0.24, 0.58], [0.75, 0.65, 1.2], [Math.PI / 2, 0, 0]);
  }
  return electricSparksGroup;
}

function buildHeadgear3D(
  headGroup: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const hg = profile.headgear;
  if (hg === 'none') return;

  if (hg === 'straw_hat') {
    const strawMat = makeMat('#FACC15', { surface: 'cloth' });
    const bandMat = makeMat('#DC2626', { surface: 'cloth' });
    addPart(headGroup, GEO.strawHat, strawMat, [0, 0.24, -0.02], [1.02, 1.0, 1.02], [-0.14, 0, 0]);
    addPart(headGroup, GEO.ringBand, bandMat, [0, 0.28, -0.01], [0.39, 0.39, 0.36], [Math.PI / 2 - 0.14, 0, 0]);
  } else if (hg === 'headband') {
    const bandColor =
      profile.charId === 'sakura' || profile.charId === 'kakashi' || profile.charId === 'sasuke'
        ? '#1E293B'
        : profile.charId === 'tengen'
        ? '#CBD5E1'
        : '#0F172A';
    const bandMat = makeMat(bandColor, { surface: profile.charId === 'tengen' ? 'metal' : 'cloth', roughness: 0.24, metalness: profile.charId === 'tengen' ? 0.72 : 0.04 });
    const isRogue =
      profile.charId === 'itachi' ||
      profile.charId === 'kisame' ||
      profile.charId === 'nagato' ||
      profile.charId === 'pain';
    const plateMat = makeMat('#CBD5E1', {
      surface: 'metal',
      roughness: 0.18,
      metalness: 0.88,
      clearcoat: 0.4,
    });
    const symbolMat = makeMat('#1E293B', { surface: 'metal', roughness: 0.28, metalness: 0.75 });
    symbolMat.userData.skipHitFlash = true;
    addPart(headGroup, GEO.ringBand, bandMat, [0, 0.21, -0.02], [0.405, 0.405, 0.44], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.lapel, plateMat, [0, 0.21, 0.372], [1.85, 0.28, 0.85], [0, 0, Math.PI / 2]);
    // Pure 3D Konoha spiral relief + rogue slash bar
    addPart(headGroup, GEO.thinRingBand, symbolMat, [0, 0.21, 0.394], [0.026, 0.026, 0.024], undefined, false, 0);
    addPart(headGroup, GEO.diamondGem, symbolMat, [0.032, 0.228, 0.395], [0.014, 0.018, 0.008], [0, 0, -0.5], false, 0);
    if (isRogue) {
      addPart(headGroup, GEO.curvedBar, symbolMat, [0, 0.21, 0.398], [0.16, 0.012, 0.01], [0, 0, 0.04], false, 0);
    }
    if (profile.charId === 'tengen') {
      const rubyMat = makeMat('#DC2626', { surface: 'metal', roughness: 0.16, metalness: 0.65, emissive: '#EF4444', emissiveIntensity: 0.36 });
      const goldGemMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.18, metalness: 0.86 });
      addPart(headGroup, GEO.diamondGem, rubyMat, [-0.15, 0.21, 0.382], [0.042, 0.056, 0.03], undefined, false);
      addPart(headGroup, GEO.diamondGem, rubyMat, [0.15, 0.21, 0.382], [0.042, 0.056, 0.03], undefined, false);
      addPart(headGroup, GEO.diamondGem, goldGemMat, [-0.24, 0.18, 0.35], [0.028, 0.042, 0.026], undefined, false);
      addPart(headGroup, GEO.diamondGem, goldGemMat, [0.24, 0.18, 0.35], [0.028, 0.042, 0.026], undefined, false);
    }
  } else if (hg === 'blindfold') {
    const maskMat = makeMat('#0F172A', { surface: 'cloth' });
    addPart(headGroup, GEO.collar, maskMat, [0, 0.055, 0.01], [1.82, 0.78, 1.8], [0, Math.PI, 0]);
  } else if (hg === 'scouter') {
    const bodyMat = makeMat('#E2E8F0', { surface: 'metal', roughness: 0.24, metalness: 0.72 });
    const visorMat = makeMat('#22C55E', {
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.72,
      emissive: '#10B981',
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    });
    addPart(headGroup, GEO.taperedRod, bodyMat, [-0.41, 0.05, 0.06], [0.055, 0.14, 0.075], [0.3, 0, 0]);
    addPart(headGroup, GEO.lapel, visorMat, [-0.17, 0.06, 0.378], [1.35, 0.26, 0.55], [0, 0.12, Math.PI / 2], false);
  } else if (hg === 'chopper_hat') {
    const pinkMat = makeMat('#F472B6', { surface: 'cloth' });
    const xMat = makeMat('#F8FAFC', { surface: 'cloth' });
    const antlerMat = makeMat('#78350F', { surface: 'cloth' });
    addPart(headGroup, GEO.strawHat, pinkMat, [0, 0.28, 0], [0.95, 1.35, 0.95]);
    addPart(headGroup, GEO.taperedRod, xMat, [0, 0.44, 0.39], [0.038, 0.18, 0.03], [0, 0, 0.78]);
    addPart(headGroup, GEO.taperedRod, xMat, [0, 0.44, 0.39], [0.038, 0.18, 0.03], [0, 0, -0.78]);
    // Signature brown reindeer antlers flanking plush hat
    addPart(headGroup, GEO.lockHornCurved, antlerMat, [-0.36, 0.24, 0.02], [-1.0, 1.05, 1.0], [0.1, 0, 0.72]);
    addPart(headGroup, GEO.lockHornCurved, antlerMat, [0.36, 0.24, 0.02], [1.0, 1.05, 1.0], [0.1, 0, -0.72]);
    addPart(headGroup, GEO.taperedRod, antlerMat, [-0.46, 0.4, 0.02], [0.028, 0.14, 0.028], [0, 0, 0.28]);
    addPart(headGroup, GEO.taperedRod, antlerMat, [0.46, 0.4, 0.02], [0.028, 0.14, 0.028], [0, 0, -0.28]);
  } else if (hg === 'spotted_hat') {
    // Law's plush spotted northern hat: sculpted fur-brim dome + conformal spots (zero cylinder/torus)
    const hatMat = makeMat('#F8FAFC', { surface: 'cloth' });
    const spotMat = makeMat('#0F172A', { surface: 'cloth' });
    addPart(headGroup, GEO.spottedHat, hatMat, [0, 0.2, -0.02], [1.0, 1.0, 1.0]);
    addPart(headGroup, GEO.medalDisc, spotMat, [-0.21, 0.31, 0.32], [0.072, 0.12, 0.072], [Math.PI / 2, 0, -0.4], false, 0);
    addPart(headGroup, GEO.medalDisc, spotMat, [0.19, 0.29, 0.33], [0.072, 0.12, 0.072], [Math.PI / 2, 0, 0.4], false, 0);
  } else if (hg === 'boar_mask') {
    const boarMat = makeMat('#94A3B8', { surface: 'cloth' });
    const earMat = makeMat('#64748B', { surface: 'cloth' });
    const snoutMat = makeMat('#F472B6', { surface: 'cloth' });
    const tuskMat = makeMat('#F8FAFC', { surface: 'cloth' });
    addPart(headGroup, GEO.head, boarMat, [0, 0.03, 0], [1.1, 1.02, 1.08]);
    addPart(headGroup, GEO.pointedEar, earMat, [-0.32, 0.32, 0.02], [0.9, 1.15, 0.9], [0, 0, 0.32]);
    addPart(headGroup, GEO.pointedEar, earMat, [0.32, 0.32, 0.02], [-0.9, 1.15, 0.9], [0, 0, -0.32]);
    addPart(headGroup, GEO.sculptedOrb, snoutMat, [0, -0.06, 0.41], [0.135, 0.095, 0.13], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.lockHornCurved, tuskMat, [-0.14, -0.08, 0.43], [0.6, 0.55, 0.6], [0.55, 0, 0.4]);
    addPart(headGroup, GEO.lockHornCurved, tuskMat, [0.14, -0.08, 0.43], [-0.6, 0.55, 0.6], [0.55, 0, -0.4]);
  } else if (hg === 'horns') {
    const hornMat = makeMat('#E2E8F0', { surface: 'cloth' });
    addPart(headGroup, GEO.lockHornCurved, hornMat, [-0.2, 0.28, 0.08], [1.0, 1.1, 1.0], [0.2, 0, 0.36]);
    addPart(headGroup, GEO.lockHornCurved, hornMat, [0.2, 0.28, 0.08], [-1.0, 1.1, 1.0], [0.2, 0, -0.36]);
  } else if (hg === 'crown' || hg === 'tiara') {
    const goldMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.2, metalness: 0.88, emissive: '#CA8A04', emissiveIntensity: 0.28 });
    addPart(headGroup, GEO.ringBand, goldMat, [0, 0.34, 0.03], [0.25, 0.25, 0.32], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.diamondGem, goldMat, [0, 0.43, 0.25], [0.06, 0.11, 0.06]);
  } else if (hg === 'tobi_mask') {
    const tobiMat = makeMat('#F97316', {
      surface: 'cloth',
    });
    const grooveMat = makeMat('#9A3412', { surface: 'cloth' });
    const socketMat = makeMat('#05070D', { surface: 'cloth' });
    const eyeGlowMat = makeMat('#EF4444', {
      surface: 'cloth',
      emissive: '#EF4444',
      emissiveIntensity: 0.7,
    });
    grooveMat.userData.skipHitFlash = true;
    socketMat.userData.skipHitFlash = true;
    eyeGlowMat.userData.skipHitFlash = true;
    addPart(headGroup, GEO.head, tobiMat, [0, 0, 0.03], [1.05, 1.02, 0.98]);
    // Raised 3D concentric swirl ridges around right peephole + Sharingan orb
    for (const r of [0.06, 0.125, 0.195]) {
      addPart(headGroup, GEO.thinRingBand, grooveMat, [0.115, 0.03, 0.365 - r * 0.18], [r, r, 0.14], [0, 0.22, 0], false, 0);
    }
    addPart(headGroup, GEO.medalDisc, socketMat, [0.115, 0.03, 0.368], [0.044, 0.04, 0.044], [Math.PI / 2, 0, 0.18], false, 0);
    addPart(headGroup, GEO.sculptedOrb, eyeGlowMat, [0.115, 0.03, 0.378], [0.025, 0.025, 0.014], undefined, false, 0);
  } else if (hg === 'sunglasses' || hg === 'glasses') {
    const lensColor =
      profile.charId === 'roshi'
        ? '#DC2626'
        : profile.charId === 'franky'
        ? '#0284C7'
        : hg === 'sunglasses'
        ? '#0F172A'
        : '#CBD5E1';
    const frameMat = makeMat(lensColor, {
      surface: 'metal',
      roughness: 0.12,
      metalness: 0.86,
      clearcoat: 0.92,
      emissive: profile.charId === 'roshi' || profile.charId === 'franky' ? lensColor : '#000000',
      emissiveIntensity: profile.charId === 'roshi' || profile.charId === 'franky' ? 0.22 : 0,
    });
    const lensScale: [number, number, number] =
      profile.charId === 'franky'
        ? [0.092, 0.08, 0.062]
        : profile.charId === 'roshi'
        ? [0.086, 0.08, 0.086]
        : [0.082, 0.08, 0.072];
    addPart(headGroup, GEO.medalDisc, frameMat, [-0.145, 0.055, 0.376], lensScale, [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.medalDisc, frameMat, [0.145, 0.055, 0.376], lensScale, [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.taperedRod, frameMat, [0, 0.065, 0.386], [0.014, 0.11, 0.014], [0, 0, Math.PI / 2]);
  } else if (hg === 'goggles') {
    const strapMat = makeMat('#475569', { surface: 'cloth' });
    const lensMat = makeMat('#38BDF8', { surface: 'metal', roughness: 0.12, metalness: 0.65, emissive: '#0284C7', emissiveIntensity: 0.35 });
    addPart(headGroup, GEO.ringBand, strapMat, [0, 0.24, -0.01], [0.4, 0.4, 0.42], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.ringBand, strapMat, [-0.14, 0.24, 0.365], [0.085, 0.085, 0.2], undefined, false, 0);
    addPart(headGroup, GEO.ringBand, strapMat, [0.14, 0.24, 0.365], [0.085, 0.085, 0.2], undefined, false, 0);
    addPart(headGroup, GEO.medalDisc, lensMat, [-0.14, 0.24, 0.375], [0.07, 0.12, 0.07], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.medalDisc, lensMat, [0.14, 0.24, 0.375], [0.07, 0.12, 0.07], [Math.PI / 2, 0, 0]);
  } else if (hg === 'student_cap' || hg === 'pirate_hat' || hg === 'knight_helm') {
    const capMat = makeMat(hg === 'knight_helm' ? '#CBD5E1' : '#0F172A', {
      surface: hg === 'knight_helm' ? 'metal' : 'cloth',
      roughness: 0.22,
      metalness: hg === 'knight_helm' ? 0.85 : 0.06,
    });
    if (hg === 'student_cap') {
      const goldMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.22, metalness: 0.86 });
      addPart(headGroup, GEO.studentCap, capMat, [0, 0.21, -0.02], [0.96, 1.0, 0.96]);
      addPart(headGroup, GEO.capBrim, capMat, [0, 0.22, 0.34], [1.0, 1.0, 1.0], [0.18, 0, 0]);
      addPart(headGroup, GEO.diamondGem, goldMat, [0, 0.3, 0.36], [0.044, 0.044, 0.024]);
    } else {
      addPart(headGroup, GEO.strawHat, capMat, [0, 0.26, 0], [0.85, 0.95, 0.85]);
    }
  } else if (hg === 'bandana') {
    const clothMat = makeMat(profile.secondaryColor || '#F8FAFC', { surface: 'cloth' });
    const isNamekian =
      profile.charId === 'piccolo' ||
      profile.skinColor === '#46B868' ||
      profile.skinColor === '#FF8A2B' ||
      profile.skinColor === '#A3E635' ||
      profile.skinColor === '#4ADE80' ||
      profile.skinColor === '#FB923C';
    if (isNamekian) {
      addPart(headGroup, GEO.ringBand, clothMat, [0, 0.2, 0], [0.41, 0.41, 0.48], [Math.PI / 2, 0, 0]);
      addPart(headGroup, GEO.hairCap, clothMat, [0, 0.22, -0.02], [0.96, 0.64, 0.96]);
      const antMat = makeMat(profile.skinColor, { surface: 'skin' });
      addPart(headGroup, GEO.lockHornCurved, antMat, [-0.13, 0.28, 0.32], [0.65, 0.65, 0.65], [0.65, 0, 0.18]);
      addPart(headGroup, GEO.lockHornCurved, antMat, [0.13, 0.28, 0.32], [-0.65, 0.65, 0.65], [0.65, 0, -0.18]);
    } else {
      const bandanaDark = makeMat('#0F172A', { surface: 'cloth' });
      addPart(headGroup, GEO.hairCap, bandanaDark, [0, 0.18, 0], [0.98, 0.62, 0.98]);
      addPart(headGroup, GEO.ringBand, bandanaDark, [0, 0.2, -0.01], [0.402, 0.402, 0.42], [Math.PI / 2, 0, 0]);
      addPart(headGroup, GEO.sashTail, bandanaDark, [-0.18, 0.14, -0.34], [0.92, 0.96, 0.92], [0.42, -0.24, 0.48]);
      addPart(headGroup, GEO.sashTail, bandanaDark, [-0.26, 0.08, -0.31], [0.85, 0.88, 0.85], [0.48, -0.32, 0.62]);
    }
  }
}

function buildBackGear3D(
  torsoGroup: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const bg = profile.backGear;
  if (bg === 'none') return;

  if (bg === 'katana_3') {
    const scabbard = makeMat('#0F172A', { surface: 'metal', roughness: 0.3, metalness: 0.5 });
    const hilt = makeMat('#FACC15', { surface: 'metal', roughness: 0.25, metalness: 0.85 });
    for (let i = -1; i <= 1; i += 1) {
      addPart(torsoGroup, GEO.katanaBlade, scabbard, [i * 0.06, 0.1, -0.3], [0.9, 1.15, 1.2], [0.22, 0, 0.65 + i * 0.18]);
      addPart(torsoGroup, GEO.taperedRod, hilt, [i * 0.14 - 0.26, 0.42 - i * 0.04, -0.26], [0.032, 0.18, 0.032], [0.22, 0, 0.65 + i * 0.18]);
    }
  } else if (bg === 'sword' || bg === 'dual_swords') {
    const blade = makeMat('#CBD5E1', { surface: 'metal', roughness: 0.2, metalness: 0.88 });
    const hilt = makeMat('#FACC15', { surface: 'metal', roughness: 0.25, metalness: 0.8 });
    addPart(torsoGroup, GEO.greatSwordBlade, blade, [0, 0.15, -0.32], [0.85, 0.95, 1.0], [0, 0, 0.48]);
    addPart(torsoGroup, GEO.taperedRod, hilt, [-0.24, 0.54, -0.32], [0.034, 0.2, 0.034], [0, 0, 0.48]);
    if (bg === 'dual_swords') {
      addPart(torsoGroup, GEO.greatSwordBlade, blade, [0, 0.15, -0.34], [0.85, 0.95, 1.0], [0, 0, -0.48]);
      addPart(torsoGroup, GEO.taperedRod, hilt, [0.24, 0.54, -0.34], [0.034, 0.2, 0.034], [0, 0, -0.48]);
    }
  } else if (bg === 'cape') {
    const capeColor =
      profile.charId === 'saitama' || profile.charId === 'piccolo' || profile.charId === 'buu'
        ? '#F8FAFC'
        : profile.charId === 'eren' ||
          profile.charId === 'mikasa' ||
          profile.charId === 'armin' ||
          profile.charId === 'levi' ||
          profile.charId === 'erwin' ||
          profile.charId === 'historia'
        ? '#15803D'
        : profile.charId === 'jinwoo'
        ? '#1E1B4B'
        : profile.charId === 'yuno'
        ? '#0F172A'
        : profile.charId === 'edward'
        ? '#DC2626'
        : profile.secondaryColor || '#DC2626';
    const capeMat = makeMat(capeColor, { surface: 'cloth', side: THREE.DoubleSide });
    addPart(torsoGroup, GEO.coatSkirt, capeMat, [0, 0.14, -0.14], [1.22, 2.2, 0.82], [0.18, 0, 0]);
  } else if (
    bg === 'wings_cell' ||
    bg === 'wings_crimson' ||
    bg === 'wings_butterfly' ||
    bg === 'wings_devil' ||
    bg === 'wings_ice'
  ) {
    const wingColor =
      bg === 'wings_cell'
        ? '#1E293B'
        : bg === 'wings_crimson'
        ? '#DC2626'
        : bg === 'wings_butterfly'
        ? '#C084FC'
        : bg === 'wings_ice'
        ? '#7DD3FC'
        : '#111827';
    const wingMat = makeMat(wingColor, {
      surface: bg === 'wings_ice' ? 'vfx' : 'cloth',
      roughness: bg === 'wings_ice' ? 0.14 : 0.35,
      metalness: bg === 'wings_ice' ? 0.18 : 0.06,
      clearcoat: bg === 'wings_ice' ? 0.85 : 0,
      emissive: bg === 'wings_butterfly' ? '#A855F7' : bg === 'wings_ice' ? '#38BDF8' : '#000000',
      emissiveIntensity: bg === 'wings_butterfly' ? 0.35 : bg === 'wings_ice' ? 0.45 : 0,
      transparent: bg === 'wings_ice',
      opacity: bg === 'wings_ice' ? 0.88 : 1,
    });
    addPart(torsoGroup, GEO.wing, wingMat, [-0.14, 0.18, -0.26], [-1.05, 1.05, 1.0], [0.1, 0.32, 0.08]);
    addPart(torsoGroup, GEO.wing, wingMat, [0.14, 0.18, -0.26], [1.05, 1.05, 1.0], [0.1, -0.32, -0.08]);
  } else if (bg === 'orbs_truth') {
    const orbMat = makeMat('#0F172A', {
      surface: 'metal',
      roughness: 0.18,
      metalness: 0.8,
      emissive: '#7C3AED',
      emissiveIntensity: 0.45,
    });
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 5) * Math.PI - Math.PI / 2;
      const ox = Math.sin(ang) * 0.68;
      const oy = 0.45 + Math.cos(ang) * 0.54;
      addPart(torsoGroup, GEO.sculptedOrb, orbMat, [ox, oy, -0.34], [0.105, 0.105, 0.105]);
    }
  } else if (bg === 'nika_cloud') {
    const scarfMat = makeMat('#F8FAFC', {
      surface: 'cloth',
      emissive: '#E0F2FE',
      emissiveIntensity: 0.28,
    });
    addPart(torsoGroup, GEO.ringBand, scarfMat, [0, 0.46, -0.14], [0.46, 0.36, 0.54], [0.35, 0, 0]);
  } else if (bg === 'gourd') {
    const gourdMat = makeMat('#D97706', { surface: 'cloth' });
    addPart(torsoGroup, GEO.sandGourd, gourdMat, [0, 0.18, -0.36], [0.85, 0.85, 0.85], [0, 0, 0.25]);
  } else if (bg === 'scroll') {
    const scrollMat = makeMat('#DC2626', { surface: 'cloth' });
    addPart(torsoGroup, GEO.taperedRod, scrollMat, [0, 0.1, -0.34], [0.12, 0.65, 0.12], [0, 0, Math.PI / 2]);
  } else if (bg === 'turtle_shell') {
    const shellMat = makeMat('#B45309', { surface: 'cloth' });
    addPart(torsoGroup, GEO.turtleShell, shellMat, [0, 0.08, -0.28], [1.0, 1.0, 1.0]);
  } else if (bg === 'halo_gold') {
    const goldMat = makeMat('#FACC15', {
      surface: 'metal',
      roughness: 0.2,
      metalness: 0.85,
      emissive: '#FACC15',
      emissiveIntensity: 0.5,
    });
    addPart(torsoGroup, GEO.thinRingBand, goldMat, [0, 0.65, -0.36], [0.62, 0.62, 0.62]);
  } else if (bg === 'chainsaw') {
    const steelMat = makeMat('#CBD5E1', { surface: 'metal', roughness: 0.22, metalness: 0.88 });
    addPart(torsoGroup, GEO.greatSwordBlade, steelMat, [0, 0.55, 0.26], [0.65, 0.55, 1.0], [1.2, 0, 0]);
  } else if (bg === 'tail') {
    const tailMat = makeMat(profile.skinColor, { surface: 'skin' });
    addPart(torsoGroup, GEO.lockTailCurved, tailMat, [0, -0.14, -0.22], [1.2, 1.2, 1.2]);
  }
}

function buildHandItem3D(
  rightArm: THREE.Group,
  leftArm: THREE.Group,
  profile: ChibiVisualProfile,
  stageIndex = 0
): void {
  const item = profile.handItem;
  const handY = -0.215;

  if (item === 'none') {
    if (profile.charId === 'goku' && stageIndex === 0) return;
    // Active signature energy wisp so every fighter projects power in combat stance
    const powerHex = boostAnimeHex(profile.trimColor || profile.auraColor || '#38BDF8', {
      minSat: 0.96,
      minLight: 0.48,
      maxLight: 0.64,
    });
    const wispMat = makeMat(powerHex, {
      surface: 'vfx',
      transparent: true,
      opacity: 0.78,
      emissive: powerHex,
      emissiveIntensity: 0.82,
    });
    addPart(rightArm, GEO.teardropOrb, wispMat, [0, handY - 0.01, 0.05], [0.1, 0.125, 0.1], undefined, false);
    addPart(rightArm, GEO.thinRingBand, wispMat, [0, handY - 0.01, 0.05], [0.13, 0.13, 0.12], [Math.PI / 2, 0.4, 0], false);
    return;
  }

  if (item === 'katana' || item === 'dual_katana' || item === 'great_sword') {
    const bladeMat = makeMat('#E2E8F0', {
      surface: 'metal',
      roughness: 0.16,
      metalness: 0.92,
      emissive: profile.trimColor,
      emissiveIntensity: 0.18,
    });
    const guardMat = makeMat('#FACC15', { surface: 'metal', roughness: 0.22, metalness: 0.88 });
    const geo = item === 'great_sword' ? GEO.greatSwordBlade : GEO.katanaBlade;
    addPart(rightArm, GEO.medalDisc, guardMat, [0, handY - 0.01, 0.14], [0.062, 0.025, 0.062], [Math.PI / 2, 0, 0]);
    addPart(rightArm, geo, bladeMat, [0, handY, 0.52], [1, 1, 1], [Math.PI / 2, 0, 0]);
    if (item === 'dual_katana') {
      addPart(leftArm, GEO.medalDisc, guardMat, [0, handY - 0.01, 0.14], [0.062, 0.025, 0.062], [Math.PI / 2, 0, 0]);
      addPart(leftArm, geo, bladeMat, [0, handY, 0.52], [1, 1, 1], [Math.PI / 2, 0, 0]);
    }
  } else if (item === 'aura_fist' || item === 'gauntlets') {
    if (profile.charId === 'goku' && stageIndex === 0) return;
    const fistMat = makeMat(profile.trimColor || profile.auraColor, {
      surface: 'vfx',
      transparent: true,
      opacity: 0.76,
      emissive: profile.trimColor || profile.auraColor,
      emissiveIntensity: 0.85,
    });
    addPart(rightArm, GEO.teardropOrb, fistMat, [0, handY, 0.04], [0.14, 0.16, 0.14], undefined, false);
    if (item === 'gauntlets') {
      addPart(leftArm, GEO.teardropOrb, fistMat, [0, handY, 0.04], [0.14, 0.16, 0.14], undefined, false);
    }
  } else if (item === 'staff' || item === 'scythe') {
    const staffMat = makeMat('#78350F', { surface: 'cloth' });
    const tipMat = makeMat(profile.trimColor || '#FACC15', {
      surface: 'metal',
      roughness: 0.2,
      metalness: 0.85,
      emissive: profile.trimColor || '#FACC15',
      emissiveIntensity: 0.3,
    });
    addPart(rightArm, GEO.taperedRod, staffMat, [0, handY + 0.18, 0.14], [0.028, 1.0, 0.028]);
    addPart(rightArm, GEO.ringBand, tipMat, [0, handY + 0.76, 0.14], [0.11, 0.11, 0.2]);
  } else if (item === 'hammer') {
    const handleMat = makeMat('#78350F', { surface: 'cloth' });
    const headMat = makeMat('#475569', { surface: 'metal', roughness: 0.35, metalness: 0.72 });
    addPart(rightArm, GEO.taperedRod, handleMat, [0, handY, 0.32], [0.028, 0.45, 0.028], [Math.PI / 2, 0, 0]);
    addPart(rightArm, GEO.taperedRod, headMat, [0, handY, 0.58], [0.11, 0.24, 0.11], [0, 0, Math.PI / 2]);
  } else if (item === 'kunai') {
    const kunaiMat = makeMat('#CBD5E1', { surface: 'metal', roughness: 0.18, metalness: 0.9 });
    addPart(rightArm, GEO.katanaBlade, kunaiMat, [0, handY, 0.26], [0.72, 0.36, 0.72], [Math.PI / 2, 0, 0]);
  } else if (item === 'cards') {
    const cardMat = makeMat('#EC4899', { surface: 'cloth', emissive: '#EC4899', emissiveIntensity: 0.38 });
    addPart(rightArm, GEO.lapel, cardMat, [0, handY, 0.16], [0.85, 0.32, 0.85], [0.2, 0.25, 0]);
  } else if (item === 'bow') {
    const bowMat = makeMat('#38BDF8', { surface: 'cloth', emissive: '#38BDF8', emissiveIntensity: 0.65 });
    addPart(leftArm, GEO.thinRingBand, bowMat, [0, handY + 0.04, 0.16], [0.35, 0.35, 0.3], [0, Math.PI / 2, 0]);
  } else if (item === 'automail') {
    const metalMat = makeMat('#CBD5E1', { surface: 'metal', roughness: 0.22, metalness: 0.9 });
    addPart(rightArm, GEO.arm, metalMat, [0, 0, 0], [1.06, 0.84, 1.06]);
  } else if (item === 'gun_finger') {
    const kiMat = makeMat('#38BDF8', { surface: 'vfx', emissive: '#38BDF8', emissiveIntensity: 0.95 });
    addPart(rightArm, GEO.teardropOrb, kiMat, [0, handY - 0.01, 0.14], [0.09, 0.11, 0.09], [Math.PI / 2, 0, 0], false);
  }
}

export type FighterRoleKind = 'chaser' | 'shooter' | 'dasher' | 'boss';
export type ChibiExpressionMode = 'default' | 'fierce' | 'attack' | 'hit';

export interface FighterMotionProfile {
  cadenceMult: number;
  swayAmp: number;
  forwardLean: number;
  auraPulseSpeed: number;
}

export function computeFighterMotionProfile(
  charId: string,
  enemyRole?: FighterRoleKind,
  isBoss = false,
  isElite = false
): FighterMotionProfile {
  const id = (charId || '').toLowerCase();
  const isHeavy =
    isBoss ||
    id.includes('broly') ||
    id.includes('kaido') ||
    id.includes('whitebeard') ||
    id.includes('kenpachi') ||
    id.includes('franky') ||
    id.includes('jiren');
  const isSpeedster =
    enemyRole === 'dasher' ||
    id.includes('killua') ||
    id.includes('minato') ||
    id.includes('zenitsu') ||
    id.includes('levi') ||
    id.includes('luffy') ||
    id.includes('ichigo');
  const isCaster =
    enemyRole === 'shooter' ||
    id.includes('gojo') ||
    id.includes('sukuna') ||
    id.includes('freeza') ||
    id.includes('itachi') ||
    id.includes('hisoka') ||
    id.includes('hit');

  const eliteBoost = isElite ? 1.07 : 1.0;
  if (isHeavy) {
    return {
      cadenceMult: 0.84 * eliteBoost,
      swayAmp: 1.24,
      forwardLean: 0.05,
      auraPulseSpeed: 0.86,
    };
  }
  if (isSpeedster) {
    return {
      cadenceMult: 1.24 * eliteBoost,
      swayAmp: 1.16,
      forwardLean: 0.12,
      auraPulseSpeed: 1.32,
    };
  }
  if (isCaster) {
    return {
      cadenceMult: 0.94 * eliteBoost,
      swayAmp: 0.84,
      forwardLean: -0.01,
      auraPulseSpeed: 1.12,
    };
  }
  return {
    cadenceMult: 1.06 * eliteBoost,
    swayAmp: 1.04,
    forwardLean: 0.07,
    auraPulseSpeed: 1.08,
  };
}

export interface ChibiRig3D {
  charId: string;
  motionProfile: FighterMotionProfile;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  proceduralGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  spriteMesh: THREE.Mesh | null;
  spriteMat: THREE.MeshBasicMaterial | null;
  shadowDisc: THREE.Mesh;
  auraRing: THREE.Mesh;
  auraShell: THREE.Mesh;
  hitImpactRing: THREE.Mesh;
  shieldDome: THREE.Mesh | null;
  statusWaterRing: THREE.Mesh;
  statusSandRing: THREE.Mesh;
  statusBurnRing: THREE.Mesh;
  accessoryNodes: THREE.Mesh[];
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  browLeftGroup: THREE.Group | null;
  browRightGroup: THREE.Group | null;
  browBaseY: number;
  mouthDefaultGroup: THREE.Group | null;
  mouthActionGroup: THREE.Group | null;
  mouthHitGroup: THREE.Group | null;
  electricSparksGroup: THREE.Group | null;
  expressionTone: 'fierce' | 'calm' | 'cheerful' | 'menacing';
  flashMaterials: Array<THREE.MeshStandardMaterial | THREE.MeshToonMaterial>;
  baseEmissives: Array<{ color: THREE.Color; intensity: number }>;
  isBoss: boolean;
  isElite: boolean;
  enemyRole?: FighterRoleKind;
  handItem: ChibiVisualProfile['handItem'];
  baseScale: number;
}

export function applyRigExpression3D(
  rig: ChibiRig3D,
  mode: ChibiExpressionMode,
  animTime = 0
): void {
  if (rig.browLeftGroup && rig.browRightGroup) {
    let tilt = 0;
    let dy = 0;
    if (mode === 'hit') {
      tilt = 0.08;
      dy = 0.006;
    } else if (mode === 'attack') {
      tilt = -0.11;
      dy = -0.006;
    } else if (mode === 'fierce') {
      tilt = -0.06;
      dy = -0.003;
    }
    rig.browLeftGroup.rotation.z = tilt;
    rig.browRightGroup.rotation.z = -tilt;
    rig.browLeftGroup.position.y = rig.browBaseY + dy;
    rig.browRightGroup.position.y = rig.browBaseY + dy;
  }

  if (rig.mouthDefaultGroup && rig.mouthActionGroup && rig.mouthHitGroup) {
    const showHit = mode === 'hit';
    const showAction = mode === 'attack';
    rig.mouthHitGroup.visible = showHit;
    rig.mouthActionGroup.visible = showAction;
    rig.mouthDefaultGroup.visible = !showHit && !showAction;
  }

  if (rig.electricSparksGroup) {
    rig.electricSparksGroup.rotation.y = Math.sin(animTime * 11.5) * 0.28;
    const pulse = 0.94 + Math.abs(Math.sin(animTime * 17.0)) * 0.16;
    rig.electricSparksGroup.scale.setScalar(pulse);
  }
}

export function buildChibiRig3D(opts: {
  charId: string;
  stageIndex: number;
  profile: ChibiVisualProfile;
  isPlayer: boolean;
  isBoss: boolean;
  isElite?: boolean;
  enemyRole?: FighterRoleKind;
  equippedAccessories?: AnimeAccessoryDef[];
  skipSpriteOverride?: boolean;
  enhancedTorreSalas?: boolean;
}): ChibiRig3D {
  const {
    stageIndex,
    profile,
    isPlayer,
    isBoss,
    isElite = false,
    enemyRole,
    equippedAccessories = [],
    enhancedTorreSalas = false,
  } = opts;

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Anatomical proportions & crisp readable arena presence (distinct slender/tall/muscular/compact builds)
  const build = profile.bodyBuild || (profile.bulky ? 'muscular' : 'standard');
  const buildScaleMod =
    build === 'muscular'
      ? 1.07
      : build === 'heroic_tall'
      ? 1.04
      : build === 'compact'
      ? 0.94
      : build === 'slender'
      ? 0.97
      : 1.0;
  const baseScale =
    (isBoss
      ? 1.44
      : isPlayer
      ? 0.94
      : isElite
      ? 1.14
      : enemyRole === 'dasher'
      ? 1.06
      : enemyRole === 'chaser'
      ? 1.0
      : 0.98) * buildScaleMod;
  bodyPivot.scale.setScalar(baseScale);

  const outlineColor = isBoss
    ? '#2A0514'
    : isPlayer
    ? '#0F172A'
    : isElite
    ? '#450A0A'
    : enemyRole === 'shooter'
    ? '#2E1065'
    : enemyRole === 'dasher'
    ? '#451A03'
    : '#3B0814';
  activeOutlineBoost = isBoss ? 0.58 : isPlayer ? 0.42 : isElite ? 0.6 : 0.56;
  activeOutlineMaterial = new THREE.MeshBasicMaterial({
    color: outlineColor,
    side: THREE.BackSide,
  });

  // 1. Grounded contact occlusion anchored tightly to arena surface
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: isBoss ? 0.58 : isPlayer ? 0.52 : isElite ? 0.52 : 0.46,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(GEO.plane, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;
  shadowDisc.scale.setScalar(isBoss ? 1.56 : isPlayer ? 0.98 : isElite ? 1.14 : 0.98);
  root.add(shadowDisc);

  // 2. High-contrast ground role beacon framing feet (unmistakable player vs common enemy vs elite vs boss distinction)
  const auraColorHex = boostAnimeHex(profile.auraColor || '#38BDF8', {
    minSat: 0.94,
    minLight: 0.46,
    maxLight: 0.68,
  });
  const trimColorHex = boostAnimeHex(profile.trimColor || auraColorHex, {
    minSat: 0.94,
    minLight: 0.46,
    maxLight: 0.68,
  });
  const roleRingColor = isPlayer
    ? profile.charId === 'goku' && stageIndex === 0
      ? '#FB923C'
      : auraColorHex
    : isBoss
    ? '#EF4444'
    : isElite
    ? '#F59E0B'
    : enemyRole === 'shooter'
    ? '#C084FC'
    : enemyRole === 'dasher'
    ? '#FB923C'
    : '#FF3B30';
  const auraRingMat = new THREE.MeshBasicMaterial({
    map: getAuraRingTexture(),
    color: roleRingColor,
    transparent: true,
    opacity: isPlayer ? 0.88 : isBoss ? 0.92 : isElite ? 0.9 : 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(GEO.plane, auraRingMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.036;
  auraRing.scale.setScalar(
    isBoss
      ? 2.38
      : isPlayer
      ? stageIndex > 0
        ? 1.58
        : 1.44
      : isElite
      ? 1.72
      : enemyRole === 'dasher'
      ? 1.56
      : 1.44
  );
  root.add(auraRing);

  // Solid crisp inner role contour ring for player AND every enemy class so every threat separates cleanly from floor tiles
  const heroInnerMat = new THREE.MeshBasicMaterial({
    color: isPlayer
      ? profile.charId === 'goku' && stageIndex === 0
        ? '#FACC15'
        : trimColorHex
      : isBoss
      ? '#FACC15'
      : isElite
      ? '#FDE047'
      : enemyRole === 'shooter'
      ? '#D8B4FE'
      : enemyRole === 'dasher'
      ? '#FBBF24'
      : '#FB7185',
    transparent: true,
    opacity: isPlayer || isBoss || isElite ? 0.95 : 0.88,
    depthWrite: false,
  });
  const heroInnerRing = new THREE.Mesh(GEO.thinRingBand, heroInnerMat);
  heroInnerRing.rotation.x = Math.PI / 2;
  heroInnerRing.position.y = 0.044;
  heroInnerRing.scale.set(
    isBoss ? 1.52 : isPlayer ? 0.98 : isElite ? 1.24 : enemyRole === 'dasher' ? 1.14 : 1.04,
    isBoss ? 1.52 : isPlayer ? 0.98 : isElite ? 1.24 : enemyRole === 'dasher' ? 1.14 : 1.04,
    0.85
  );
  root.add(heroInnerRing);

  // 3. Keep auraShell hidden by default; add crisp hitImpactRing for deal/receive damage flash pulses
  const auraShellMat = new THREE.MeshBasicMaterial({
    color: auraColorHex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const auraShell = new THREE.Mesh(GEO.energyShell, auraShellMat);
  auraShell.position.set(0, 0.95, -0.22);
  auraShell.visible = false;
  bodyPivot.add(auraShell);

  const hitImpactMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const hitImpactRing = new THREE.Mesh(GEO.ringBand, hitImpactMat);
  hitImpactRing.rotation.x = Math.PI / 2;
  hitImpactRing.position.set(0, 0.82, 0.05);
  hitImpactRing.visible = false;
  bodyPivot.add(hitImpactRing);

  // Visible sculpted phase flares & halos behind upper torso on evolved phases (distinct from base!)
  if (stageIndex >= 1) {
    const flareMat = makeMat(auraColorHex, {
      surface: 'vfx',
      emissive: auraColorHex,
      emissiveIntensity: stageIndex >= 2 ? 0.72 : 0.48,
      roughness: 0.22,
      transparent: true,
      opacity: stageIndex >= 2 ? 0.84 : 0.68,
      side: THREE.DoubleSide,
    });
    addPart(bodyPivot, GEO.auraFlame, flareMat, [-0.42, 0.95, -0.22], [0.56, 0.52, 0.45], [-0.15, 0.25, 0.42], false);
    addPart(bodyPivot, GEO.auraFlame, flareMat, [0.42, 0.95, -0.22], [-0.56, 0.52, 0.45], [-0.15, -0.25, -0.42], false);
  }
  if (stageIndex >= 2) {
    const phaseHaloMat = makeMat(trimColorHex, {
      surface: 'metal',
      emissive: trimColorHex,
      emissiveIntensity: 0.62,
      roughness: 0.22,
      metalness: 0.65,
    });
    addPart(bodyPivot, GEO.thinRingBand, phaseHaloMat, [0, 1.59, -0.42], [0.54, 0.54, 0.54], [0.25, 0, 0], false);
  }

  // 4. Optional Player Shield Dome + 3D Terrain Status Rings (water / quicksand / burn)
  let shieldDome: THREE.Mesh | null = null;
  if (isPlayer) {
    const shieldMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    shieldDome = new THREE.Mesh(GEO.energyShell, shieldMat);
    shieldDome.position.y = 0.98;
    shieldDome.scale.setScalar(1.16);
    shieldDome.visible = false;
    bodyPivot.add(shieldDome);
  }

  const statusWaterMat = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const statusWaterRing = new THREE.Mesh(GEO.ringBand, statusWaterMat);
  statusWaterRing.rotation.x = Math.PI / 2;
  statusWaterRing.position.set(0, 0.24, 0);
  statusWaterRing.scale.set(0.68, 0.68, 0.35);
  statusWaterRing.visible = false;
  bodyPivot.add(statusWaterRing);

  const statusSandMat = new THREE.MeshBasicMaterial({
    color: '#F59E0B',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const statusSandRing = new THREE.Mesh(GEO.ringBand, statusSandMat);
  statusSandRing.rotation.x = Math.PI / 2;
  statusSandRing.position.set(0, 0.34, 0);
  statusSandRing.scale.set(0.64, 0.64, 0.42);
  statusSandRing.visible = false;
  bodyPivot.add(statusSandRing);

  const statusBurnMat = new THREE.MeshBasicMaterial({
    color: '#F97316',
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const statusBurnRing = new THREE.Mesh(GEO.ringBand, statusBurnMat);
  statusBurnRing.rotation.x = Math.PI / 2;
  statusBurnRing.position.set(0, 0.72, 0);
  statusBurnRing.scale.set(0.76, 0.76, 0.55);
  statusBurnRing.visible = false;
  bodyPivot.add(statusBurnRing);

  // 5. Sculpted True-3D Chibi Body & Prominent Expressive Head (ZERO <canvas> textures)
  const proceduralGroup = new THREE.Group();
  bodyPivot.add(proceduralGroup);

  const richSkinHex = boostSkinToneHex(profile.skinColor);
  const vividPrimary = boostAnimeHex(profile.primaryColor, { minSat: 0.9, minLight: 0.3, maxLight: 0.64 });
  const vividSecondary = boostAnimeHex(profile.secondaryColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.68 });

  const headSkinMat = makeMat(richSkinHex, {
    surface: 'skin',
    emissive: shiftHexWarm(richSkinHex, 0.22),
    emissiveIntensity: 0.042,
  });
  headSkinMat.userData.isFaceSkin = true;
  const skinMat = makeMat(richSkinHex, {
    surface: 'skin',
    emissive: shiftHexWarm(richSkinHex, 0.2),
    emissiveIntensity: 0.04,
  });
  const neckShadowSkinMat = makeMat(shiftHexWarm(richSkinHex, 0.56), {
    surface: 'skin',
    emissive: shiftHexWarm(richSkinHex, 0.16),
    emissiveIntensity: 0.03,
  });
  const enemyClothBoost = !isPlayer ? 0.09 : 0.06;
  const primaryMat = makeMat(vividPrimary, {
    surface: 'cloth',
    emissive: vividPrimary,
    emissiveIntensity: enemyClothBoost,
  });
  const secondaryMat = makeMat(vividSecondary, {
    surface: 'cloth',
    emissive: vividSecondary,
    emissiveIntensity: !isPlayer ? 0.08 : 0.07,
  });
  const trimGlowMat = makeMat(trimColorHex, {
    surface: 'metal',
    roughness: 0.24,
    metalness: 0.68,
    clearcoat: 0.38,
    envMapIntensity: 0.58,
    emissive: trimColorHex,
    emissiveIntensity: stageIndex > 0 ? 0.34 : isPlayer || isBoss ? 0.22 : 0.16,
  });
  const bootMat = makeMat(shiftHex(vividSecondary, -24), {
    surface: 'cloth',
    emissive: vividSecondary,
    emissiveIntensity: 0.04,
  });
  const soleMat = makeMat(
    profile.charId === 'goku'
      ? '#161A22'
      : profile.outfitStyle === 'gi_orange' && profile.charId !== 'naruto'
      ? '#D6B48A'
      : '#111827',
    {
      surface: 'cloth',
    }
  );

  // Per-character anime limb material separation
  const cid = profile.charId;
  const oStyle = profile.outfitStyle;
  const isBareTorsoArm =
    cid === 'luffy' ||
    cid === 'ace' ||
    cid === 'inosuke' ||
    cid === 'franky' ||
    cid === 'broly' ||
    cid === 'buu' ||
    cid === 'freezer' ||
    cid === 'kid' ||
    (cid === 'goku' && oStyle === 'pirate_vest');
  const isShortSleeveGi =
    cid === 'goku' ||
    cid === 'gohan' ||
    cid === 'piccolo' ||
    cid === 'yamcha' ||
    cid === 'krilin' ||
    cid === 'roshi' ||
    cid === 'gotenks';
  const isHaoriStyle =
    oStyle === 'haori_checker' ||
    oStyle === 'haori_triangle' ||
    oStyle === 'haori_flame' ||
    oStyle === 'haori_split';

  const sleeveHex =
    isHaoriStyle && cid !== 'nezuko' && cid !== 'yoriichi'
      ? '#0F172A'
      : oStyle === 'akatsuki_cloak'
      ? '#0F172A'
      : oStyle === 'saiyan_armor' && (cid === 'vegeta' || cid === 'trunks')
      ? '#1D4ED8'
      : oStyle === 'pirate_vest' && cid === 'chopper'
      ? richSkinHex
      : vividPrimary;

  const pantsHex =
    cid === 'luffy'
      ? '#2563EB'
      : cid === 'ace' ||
        cid === 'naruto' ||
        cid === 'inosuke' ||
        (isHaoriStyle && cid !== 'nezuko') ||
        oStyle === 'akatsuki_cloak' ||
        oStyle === 'shihakusho'
      ? '#0F172A'
      : cid === 'vegeta' || cid === 'trunks'
      ? '#1D4ED8'
      : cid === 'piccolo'
      ? '#7C3AED'
      : vividPrimary;

  const sleeveMat = isBareTorsoArm || isShortSleeveGi
    ? skinMat
    : makeMat(sleeveHex, { surface: 'cloth' });
  const shortSleeveCapMat = makeMat(
    isShortSleeveGi && cid === 'goku'
      ? vividPrimary
      : isShortSleeveGi
      ? vividPrimary
      : vividPrimary,
    { surface: 'cloth' }
  );
  const gokuSleeveTrimMat =
    cid === 'goku' && !isBareTorsoArm
      ? makeMat('#122A6B', { surface: 'cloth' })
      : null;
  const pantsMat = makeMat(pantsHex, { surface: 'cloth' });

  const armBracerMat =
    cid === 'rocklee'
      ? makeMat('#F8FAFC', { surface: 'cloth' })
      : cid === 'saitama' || cid === 'allmight' || cid === 'deku'
      ? secondaryMat
      : cid === 'goku'
      ? makeMat('#1D4ED8', { surface: 'cloth' })
      : isBareTorsoArm
      ? skinMat
      : secondaryMat;
  const fistMat =
    cid === 'saitama'
      ? makeMat('#DC2626', { surface: 'cloth' })
      : cid === 'allmight' || cid === 'deku' || cid === 'vegeta'
      ? secondaryMat
      : skinMat;

  const bootOverrideHex =
    cid === 'goku'
      ? '#161B24'
      : oStyle === 'gi_orange' && cid !== 'naruto'
      ? '#1E3A8A'
      : cid === 'saitama'
      ? '#DC2626'
      : cid === 'luffy'
      ? '#B45309'
      : oStyle === 'survey_corps'
      ? '#78350F'
      : cid === 'rocklee' ||
        cid === 'naruto' ||
        cid === 'sasuke' ||
        isHaoriStyle ||
        oStyle === 'shihakusho' ||
        oStyle === 'captain_haori'
      ? '#0F172A'
      : null;
  const finalBootMat = bootOverrideHex
    ? makeMat(bootOverrideHex, { surface: 'metal', roughness: 0.42, metalness: 0.12, clearcoat: 0.2 })
    : makeMat(shiftHex(vividSecondary, -24), { surface: 'metal', roughness: 0.42, metalness: 0.12, clearcoat: 0.18 });

  // Balanced ~2.7-3.0 head heroic-chibi proportions matching turnaround sheets (sole stays flush at y=0)
  const isMuscular = build === 'muscular' || Boolean(profile.bulky);
  const isSlender = build === 'slender';
  const isTall = build === 'heroic_tall';
  const torsoScaleX = isMuscular ? 0.98 : isSlender ? 0.87 : isTall ? 0.94 : 0.94;
  const torsoScaleY = isTall ? 0.92 : isMuscular ? 0.91 : 0.9;
  const torsoScaleZ = isSlender ? 0.89 : 0.94;
  const legScaleX = isMuscular ? 1.0 : isSlender ? 0.88 : 0.98;
  const legScaleY = isTall ? 0.88 : isMuscular ? 0.86 : 0.88;
  const legHipX = isSlender ? 0.122 : isMuscular ? 0.142 : 0.13;
  const torsoYPos = isTall ? 0.63 : isMuscular ? 0.61 : 0.61;
  const shoulderYPos = isTall ? 0.84 : isMuscular ? 0.81 : 0.82;
  const headYPos = isTall ? 1.39 : isMuscular ? 1.36 : 1.37;

  // Compact Chibi Legs + Anime Footwear + Leg Warmers / Gi Boot Stripes
  const legGeo = isMuscular ? GEO.legBulky : GEO.leg;
  const warmerColorHex =
    cid === 'rocklee'
      ? '#FF7A00'
      : cid === 'guy'
      ? '#EF4444'
      : isHaoriStyle && cid !== 'nezuko'
      ? '#F8FAFC'
      : null;
  const legWarmerMat = warmerColorHex
    ? makeMat(warmerColorHex, { surface: 'cloth', emissive: warmerColorHex, emissiveIntensity: 0.08 })
    : null;
  const hasGiBootStripes = cid === 'goku' || (cid === 'gohan' && stageIndex === 0);
  const giBootStripeMat =
    cid === 'goku'
      ? makeMat('#FACC15', { surface: 'metal', roughness: 0.25, metalness: 0.45, emissive: '#CA8A04', emissiveIntensity: 0.12 })
      : hasGiBootStripes
      ? makeMat('#DC2626', { surface: 'cloth' })
      : null;
  const giBootCuffMat =
    cid === 'goku'
      ? makeMat('#DC2626', { surface: 'cloth', emissive: '#991B1B', emissiveIntensity: 0.08 })
      : hasGiBootStripes
      ? makeMat('#FACC15', { surface: 'cloth', emissive: '#CA8A04', emissiveIntensity: 0.12 })
      : null;
  const gokuBootGoldRimMat =
    cid === 'goku'
      ? makeMat('#FACC15', { surface: 'metal', roughness: 0.22, metalness: 0.68 })
      : null;

  const legYPos = isTall ? 0.34 : 0.335;
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-legHipX, legYPos, 0);
  addPart(leftLeg, legGeo, pantsMat, [0, 0.03, 0], [legScaleX, legScaleY, legScaleX]);
  if (legWarmerMat) {
    addPart(leftLeg, GEO.bracer, legWarmerMat, [0, -0.15, 0], [1.06, 1.24, 1.06]);
  }
  addPart(leftLeg, GEO.boot, finalBootMat, [0, -0.24, 0.045], [legScaleX * 1.0, 0.92, 1.08]);
  addPart(leftLeg, GEO.bootSole, soleMat, [0, -0.292, 0.048], [legScaleX * 1.0, 0.92, 1.1]);
  addPart(leftLeg, GEO.cuffSleeve, giBootCuffMat || trimGlowMat, [0, -0.18, 0.0], [0.105 * legScaleX, 1.0, 0.105 * legScaleX]);
  if (gokuBootGoldRimMat) {
    addPart(leftLeg, GEO.cuffSleeve, gokuBootGoldRimMat, [0, -0.16, 0.0], [0.107 * legScaleX, 0.42, 0.107 * legScaleX]);
  }
  if (giBootStripeMat) {
    addPart(leftLeg, GEO.lapel, giBootStripeMat, [0, -0.215, 0.122], [0.34, 0.26, 0.45], [-0.15, 0, 0], false, 0);
  }
  proceduralGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(legHipX, legYPos, 0);
  addPart(rightLeg, legGeo, pantsMat, [0, 0.03, 0], [legScaleX, legScaleY, legScaleX]);
  if (legWarmerMat) {
    addPart(rightLeg, GEO.bracer, legWarmerMat, [0, -0.15, 0], [1.06, 1.24, 1.06]);
  }
  addPart(rightLeg, GEO.boot, finalBootMat, [0, -0.24, 0.045], [legScaleX * 1.0, 0.92, 1.08]);
  addPart(rightLeg, GEO.bootSole, soleMat, [0, -0.292, 0.048], [legScaleX * 1.0, 0.92, 1.1]);
  addPart(rightLeg, GEO.cuffSleeve, giBootCuffMat || trimGlowMat, [0, -0.18, 0.0], [0.105 * legScaleX, 1.0, 0.105 * legScaleX]);
  if (gokuBootGoldRimMat) {
    addPart(rightLeg, GEO.cuffSleeve, gokuBootGoldRimMat, [0, -0.16, 0.0], [0.107 * legScaleX, 0.42, 0.107 * legScaleX]);
  }
  if (giBootStripeMat) {
    addPart(rightLeg, GEO.lapel, giBootStripeMat, [0, -0.215, 0.122], [0.34, 0.26, 0.45], [-0.15, 0, 0], false, 0);
  }
  proceduralGroup.add(rightLeg);

  // Contoured Anime Torso + 3D Garment Layers + Sculpted Belt Buckle
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, torsoYPos, 0);
  const torsoGeo = isMuscular ? GEO.torsoBulky : GEO.torso;
  const torsoW = isMuscular ? 0.305 : isSlender ? 0.245 : 0.27;
  const torsoMat = isBareTorsoArm ? skinMat : primaryMat;
  addPart(torsoGroup, torsoGeo, torsoMat, [0, 0, 0], [torsoScaleX, torsoScaleY, torsoScaleZ]);
  addPart(torsoGroup, GEO.beltWrap, secondaryMat, [0, -0.09, 0], [torsoW * 0.96, 1.0, torsoW * 0.96]);
  if (cid !== 'goku' && profile.outfitStyle !== 'gi_orange' && profile.outfitStyle !== 'gi_purple') {
    addPart(torsoGroup, GEO.beltBuckle, trimGlowMat, [0, -0.09, 0.228 * (isSlender ? 0.9 : 1.0)], [0.96, 0.94, 0.96]);
    addPart(torsoGroup, GEO.diamondGem, trimGlowMat, [0, -0.09, 0.252 * (isSlender ? 0.9 : 1.0)], [0.036, 0.036, 0.025], undefined, false);
  }

  // Compact cleanly-seated 3D chibi neck bridging torso collar smoothly into jawline
  const isGokuBaseRefined = cid === 'goku' && stageIndex === 0 && enhancedTorreSalas;
  const neckW = isMuscular ? 1.0 : isSlender ? 0.86 : 0.92;
  const neckY = 0.285 * (torsoScaleY / 0.88);
  addPart(
    torsoGroup,
    GEO.neck,
    skinMat,
    [0, neckY, 0.008],
    [neckW, isGokuBaseRefined ? 1.12 : 1.04, neckW],
    undefined,
    true,
    0.008
  );

  if (cid === 'rocklee' || cid === 'guy') {
    const konohaPlateMat = makeMat('#CBD5E1', { surface: 'metal', roughness: 0.2, metalness: 0.82 });
    addPart(torsoGroup, GEO.beltBuckle, konohaPlateMat, [0, -0.085, 0.242], [1.18, 0.88, 0.88]);
  }

  // 100% Pure 3D Conformal Outfit Chest Inserts, V-Collars, Emblems, Sashes & Armor Trims
  buildTorsoGarmentDetails3D(
    torsoGroup,
    profile,
    torsoGeo,
    skinMat,
    primaryMat,
    secondaryMat,
    trimGlowMat,
    torsoW,
    torsoScaleX,
    torsoScaleY,
    torsoScaleZ,
    stageIndex,
    enhancedTorreSalas
  );

  if (
    profile.outfitStyle === 'saiyan_armor' ||
    profile.outfitStyle === 'saint_cloth' ||
    profile.outfitStyle === 'bio_carapace'
  ) {
    addPart(torsoGroup, GEO.pauldron, secondaryMat, [-torsoW * 0.9, 0.17, 0], [1.06, 0.86, 0.96], [0, 0, 0.2]);
    addPart(torsoGroup, GEO.pauldron, secondaryMat, [torsoW * 0.9, 0.17, 0], [-1.06, 0.86, 0.96], [0, 0, -0.2]);
  } else if (
    profile.outfitStyle === 'akatsuki_cloak' ||
    profile.outfitStyle === 'captain_haori' ||
    profile.outfitStyle === 'shadow_coat' ||
    profile.outfitStyle === 'alchemist_coat' ||
    profile.outfitStyle === 'sage_robe'
  ) {
    const skirtGeo = profile.bulky ? GEO.coatSkirtBulky : GEO.coatSkirt;
    addPart(torsoGroup, skirtGeo, primaryMat, [0, -0.09, -0.02], [0.98, 0.72, 0.98]);
    const collarMat =
      profile.outfitStyle === 'akatsuki_cloak' ? secondaryMat : primaryMat;
    addPart(torsoGroup, GEO.collar, collarMat, [0, 0.18, -0.02], [0.98, 0.84, 0.98]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [-torsoW * 0.56, 0.0, 0.19], [0.96, 0.76, 0.96], [0.06, 0.24, 0.06]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [torsoW * 0.56, 0.0, 0.19], [-0.96, 0.76, 0.96], [0.06, -0.24, -0.06]);
  } else if (
    profile.outfitStyle === 'haori_checker' ||
    profile.outfitStyle === 'haori_triangle' ||
    profile.outfitStyle === 'haori_flame' ||
    profile.outfitStyle === 'haori_split' ||
    (profile.outfitStyle === 'pirate_vest' &&
      cid !== 'ace' &&
      cid !== 'inosuke' &&
      cid !== 'chopper' &&
      cid !== 'goku')
  ) {
    const skirtGeo = profile.bulky ? GEO.coatSkirtBulky : GEO.coatSkirt;
    addPart(torsoGroup, skirtGeo, primaryMat, [0, -0.08, -0.02], [0.94, 0.68, 0.94]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [-torsoW * 0.54, 0.02, 0.175], [0.92, 0.72, 0.92], [0.04, 0.22, 0.06]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [torsoW * 0.54, 0.02, 0.175], [-0.92, 0.72, 0.92], [0.04, -0.22, -0.06]);
  } else if (
    profile.outfitStyle === 'gi_orange' ||
    profile.outfitStyle === 'gi_purple'
  ) {
    if (cid === 'goku') {
      // Lateral hip belt sash ribbons flowing from Goku's side-tied blue obi
      addPart(torsoGroup, GEO.sashTail, secondaryMat, [0.18, -0.175, 0.165], [1.02, 0.98, 1.02], [-0.08, 0.56, -0.24]);
      addPart(torsoGroup, GEO.sashTail, secondaryMat, [0.22, -0.182, 0.095], [-0.95, 0.9, 1.0], [-0.04, 0.68, -0.38]);
    } else {
      addPart(torsoGroup, GEO.sashTail, secondaryMat, [0.055, -0.175, 0.228], [1.0, 0.95, 1.0], [-0.14, 0, -0.22]);
      addPart(torsoGroup, GEO.sashTail, secondaryMat, [-0.045, -0.178, 0.228], [-1.0, 0.9, 1.0], [-0.12, 0, 0.24]);
    }
  } else if (profile.outfitStyle === 'jujutsu_uniform') {
    addPart(torsoGroup, GEO.collar, secondaryMat, [0, 0.17, -0.01], [0.96, 0.82, 0.96]);
  }
  buildBackGear3D(torsoGroup, profile);

  // Iconic 3D neck scarf / high collar
  if (profile.facialMark === 'high_collar') {
    const scarfColor =
      profile.charId === 'mikasa'
        ? '#DC2626'
        : profile.charId === 'byakuya'
        ? '#E2E8F0'
        : profile.secondaryColor || '#1E293B';
    const scarfMat = makeMat(scarfColor, { surface: 'cloth' });
    addPart(torsoGroup, GEO.cuffSleeve, scarfMat, [0, 0.22, 0.02], [0.2, 2.2, 0.2]);
    if (profile.charId === 'mikasa' || profile.charId === 'byakuya') {
      addPart(torsoGroup, GEO.sashTail, scarfMat, [0.12, 0.05, -0.22], [1.25, 1.15, 1.15], [0.35, 0, -0.22]);
    }
  } else if (profile.facialMark === 'hoodie_red') {
    const hoodieMat = makeMat('#EF4444', { surface: 'cloth', emissive: '#DC2626', emissiveIntensity: 0.16 });
    addPart(torsoGroup, GEO.cuffSleeve, hoodieMat, [0, 0.2, -0.02], [0.2, 1.8, 0.2], [-0.18, 0, 0]);
    addPart(torsoGroup, GEO.collar, hoodieMat, [0, 0.18, -0.06], [1.0, 0.74, 1.0]);
  }

  // Canonical Piccolo weighted white shoulder pauldrons & Freezer purple bio-domes
  if (profile.charId === 'piccolo') {
    const pPadMat = makeMat('#F8FAFC', { surface: 'cloth' });
    addPart(torsoGroup, GEO.pauldron, pPadMat, [-torsoW * 0.96, 0.18, 0], [1.18, 0.9, 1.04], [0, 0, 0.18]);
    addPart(torsoGroup, GEO.pauldron, pPadMat, [torsoW * 0.96, 0.18, 0], [-1.18, 0.9, 1.04], [0, 0, -0.18]);
  } else if (profile.charId === 'freezer') {
    const bioDomeMat = makeMat('#7E22CE', { surface: 'cloth', emissive: '#6B21A8', emissiveIntensity: 0.12 });
    addPart(torsoGroup, GEO.medalDisc, bioDomeMat, [-torsoW * 0.88, 0.15, 0.02], [0.095, 0.26, 0.095]);
    addPart(torsoGroup, GEO.medalDisc, bioDomeMat, [torsoW * 0.88, 0.15, 0.02], [0.095, 0.26, 0.095]);
  }

  if (!isPlayer) {
    if (isBoss) {
      const bossHaloMat = makeMat('#FACC15', {
        surface: 'metal',
        roughness: 0.18,
        metalness: 0.8,
        clearcoat: 0.55,
        emissive: '#EF4444',
        emissiveIntensity: 0.44,
      });
      const bossWingMat = makeMat('#DC2626', {
        surface: 'vfx',
        emissive: '#EF4444',
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      addPart(torsoGroup, GEO.thinRingBand, bossHaloMat, [0, 0.48, -0.34], [0.56, 0.56, 0.56], [0.22, 0, 0], false);
      addPart(torsoGroup, GEO.auraFlame, bossWingMat, [-0.36, 0.28, -0.22], [0.64, 0.6, 0.5], [-0.15, 0.28, 0.48], false);
      addPart(torsoGroup, GEO.auraFlame, bossWingMat, [0.36, 0.28, -0.22], [-0.64, 0.6, 0.5], [-0.15, -0.28, -0.48], false);
    } else if (enemyRole === 'dasher') {
      const speedTrailMat = makeMat('#FBBF24', {
        surface: 'vfx',
        roughness: 0.22,
        emissive: '#F59E0B',
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      });
      addPart(torsoGroup, GEO.thinRingBand, speedTrailMat, [0, -0.12, -0.02], [0.37, 0.37, 0.34], [Math.PI / 2, 0, 0], false);
      addPart(torsoGroup, GEO.wing, speedTrailMat, [-0.22, 0.2, -0.24], [-0.72, 0.68, 0.72], [-0.18, 0.36, 0.22], false);
      addPart(torsoGroup, GEO.wing, speedTrailMat, [0.22, 0.2, -0.24], [0.72, 0.68, 0.72], [-0.18, -0.36, -0.22], false);
    } else if (enemyRole === 'shooter') {
      const arcaneMat = makeMat('#A855F7', {
        surface: 'vfx',
        roughness: 0.18,
        emissive: '#C084FC',
        emissiveIntensity: 0.78,
        transparent: true,
        opacity: 0.9,
      });
      const arcaneRimMat = makeMat('#E879F9', {
        surface: 'metal',
        roughness: 0.22,
        metalness: 0.65,
        emissive: '#A855F7',
        emissiveIntensity: 0.5,
      });
      addPart(torsoGroup, GEO.thinRingBand, arcaneRimMat, [0, 0.42, -0.3], [0.5, 0.5, 0.5], [0.24, 0, 0], false);
      addPart(torsoGroup, GEO.teardropOrb, arcaneMat, [-0.42, 0.36, -0.14], [0.095, 0.12, 0.095], undefined, false);
      addPart(torsoGroup, GEO.teardropOrb, arcaneMat, [0.42, 0.36, -0.14], [0.095, 0.12, 0.095], undefined, false);
    } else {
      // Crimson Melee Chaser distinct silhouette: clean back fury flare + crimson waist band (preserves anime outfit & hair)
      const meleeBeltMat = makeMat('#DC2626', {
        surface: 'vfx',
        emissive: '#EF4444',
        emissiveIntensity: 0.48,
      });
      const meleeFlareMat = makeMat('#FF4D2E', {
        surface: 'vfx',
        emissive: '#FF3B30',
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
      });
      addPart(torsoGroup, GEO.thinRingBand, meleeBeltMat, [0, -0.1, -0.01], [torsoW * 1.08, torsoW * 1.08, 0.35], [Math.PI / 2, 0, 0], false);
      addPart(torsoGroup, GEO.auraFlame, meleeFlareMat, [0, 0.24, -0.24], [0.54, 0.58, 0.48], [-0.2, 0, 0], false);
    }

    if (!isBoss && isElite) {
      const eliteCrownMat = makeMat('#FACC15', {
        surface: 'metal',
        roughness: 0.16,
        metalness: 0.86,
        clearcoat: 0.5,
        emissive: '#F59E0B',
        emissiveIntensity: 0.58,
      });
      const eliteFlareMat = makeMat('#F43F5E', {
        surface: 'vfx',
        emissive: '#FB7185',
        emissiveIntensity: 0.68,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      });
      addPart(torsoGroup, GEO.thinRingBand, eliteCrownMat, [0, 0.46, -0.28], [0.46, 0.46, 0.46], [0.28, 0, 0], false);
      addPart(torsoGroup, GEO.diamondGem, eliteCrownMat, [0, 0.52, -0.22], [0.052, 0.072, 0.042], undefined, false);
      addPart(torsoGroup, GEO.auraFlame, eliteFlareMat, [-0.31, 0.26, -0.2], [0.48, 0.46, 0.4], [-0.14, 0.26, 0.45], false);
      addPart(torsoGroup, GEO.auraFlame, eliteFlareMat, [0.31, 0.26, -0.2], [-0.48, 0.46, 0.4], [-0.14, -0.26, -0.45], false);
    }
  }

  proceduralGroup.add(torsoGroup);

  // Articulated Compact Chibi Arms + Short Sleeve Caps / Forearm Bracers + Fists (tightly seated shoulder sockets)
  const shoulderX = isMuscular ? 0.312 : isSlender ? 0.238 : isTall ? 0.275 : 0.268;
  const armGeo = isMuscular ? GEO.armBulky : GEO.arm;
  const armWScale = isMuscular ? 1.02 : isSlender ? 0.86 : 0.98;
  const armHScale = isTall ? 0.84 : 0.8;
  const bracerScale = isMuscular ? 1.06 : isSlender ? 0.86 : 0.96;
  const cuffAccentMat =
    cid === 'goku'
      ? makeMat('#122A6B', { surface: 'cloth' })
      : oStyle === 'gi_orange'
      ? secondaryMat
      : trimGlowMat;

  const leftArm = new THREE.Group();
  leftArm.position.set(-shoulderX, shoulderYPos, 0);
  addPart(leftArm, armGeo, sleeveMat, [0, 0, 0], [armWScale, armHScale, armWScale]);
  if (isShortSleeveGi && !isBareTorsoArm) {
    addPart(leftArm, GEO.armSleeveCap, shortSleeveCapMat, [0, 0.018, 0], [armWScale * 0.95, 0.86, armWScale * 0.95]);
    if (gokuSleeveTrimMat) {
      addPart(leftArm, GEO.cuffSleeve, gokuSleeveTrimMat, [0, -0.042, 0], [0.118 * armWScale, 0.72, 0.118 * armWScale]);
    }
  }
  addPart(leftArm, GEO.bracer, armBracerMat, [0, -0.125, 0], [bracerScale, cid === 'rocklee' ? 1.16 : 0.86, bracerScale]);
  addPart(leftArm, GEO.cuffSleeve, cuffAccentMat, [0, -0.17, 0], [0.088 * armWScale, 1.0, 0.088 * armWScale]);
  addPart(leftArm, GEO.fist, fistMat, [0, -0.215, 0.01], [armWScale, armWScale, armWScale]);
  proceduralGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderX, shoulderYPos, 0);
  addPart(rightArm, armGeo, sleeveMat, [0, 0, 0], [armWScale, armHScale, armWScale]);
  if (isShortSleeveGi && !isBareTorsoArm) {
    addPart(rightArm, GEO.armSleeveCap, shortSleeveCapMat, [0, 0.018, 0], [armWScale * 0.95, 0.86, armWScale * 0.95]);
    if (gokuSleeveTrimMat) {
      addPart(rightArm, GEO.cuffSleeve, gokuSleeveTrimMat, [0, -0.042, 0], [0.118 * armWScale, 0.72, 0.118 * armWScale]);
    }
  }
  addPart(rightArm, GEO.bracer, armBracerMat, [0, -0.125, 0], [bracerScale, cid === 'rocklee' ? 1.16 : 0.86, bracerScale]);
  addPart(rightArm, GEO.cuffSleeve, cuffAccentMat, [0, -0.17, 0], [0.088 * armWScale, 1.0, 0.088 * armWScale]);
  addPart(rightArm, GEO.fist, fistMat, [0, -0.215, 0.01], [armWScale, armWScale, armWScale]);
  buildHandItem3D(rightArm, leftArm, profile, stageIndex);
  if (!isPlayer && enemyRole === 'shooter') {
    const casterOrbMat = makeMat('#A855F7', {
      surface: 'vfx',
      roughness: 0.18,
      clearcoat: 0.75,
      emissive: '#C084FC',
      emissiveIntensity: 0.82,
      transparent: true,
      opacity: 0.92,
    });
    addPart(rightArm, GEO.teardropOrb, casterOrbMat, [0.15, -0.16, 0.15], [0.105, 0.13, 0.105], undefined, false);
    addPart(rightArm, GEO.thinRingBand, casterOrbMat, [0.15, -0.16, 0.15], [0.135, 0.135, 0.14], [Math.PI / 2, 0.3, 0], false);
  }
  proceduralGroup.add(rightArm);

  // Balanced True-3D Chibi Head (turnaround proportions, sculpted jaw/cheekbone variants, 100% 3D facial geometry)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, isGokuBaseRefined ? 1.35 : headYPos, 0);
  const headScaleFactor = isGokuBaseRefined
    ? 0.98
    : isMuscular
    ? 0.98
    : isTall
    ? 0.97
    : isSlender
    ? 0.97
    : 0.96;
  headGroup.scale.setScalar(headScaleFactor);
  const headGeo =
    profile.headShape === 'sharp_v'
      ? GEO.headSharp
      : profile.headShape === 'square_jaw'
      ? GEO.headSquare
      : profile.headShape === 'slender_oval'
      ? GEO.headSlender
      : GEO.head;
  const headMesh = addPart(headGroup, headGeo, headSkinMat, [0, 0, 0], [1, 1, 1], undefined, true, 0.011);
  headMesh.receiveShadow = false;
  const earGeo = profile.charId === 'piccolo' ? GEO.pointedEar : GEO.ear;
  const earX = profile.headShape === 'square_jaw' ? 0.422 : profile.headShape === 'slender_oval' ? 0.402 : 0.414;
  addPart(headGroup, earGeo, skinMat, [-earX, -0.04, 0.0], [1, 1, 1], [0, Math.PI / 2, 0]);
  addPart(headGroup, earGeo, skinMat, [earX, -0.04, 0.0], [1, 1, 1], [0, -Math.PI / 2, 0]);

  // 100% Pure Conformal 3D Eyes, Irises, Pupils, Catchlights, Lashes, Eyebrows, Nose, Mouth & Facial Marks
  const faceResult = buildFaceFeatures3D(
    headGroup,
    profile,
    headGeo,
    headSkinMat,
    neckShadowSkinMat,
    stageIndex,
    enhancedTorreSalas
  );

  const electricSparksGroup = buildHair3D(headGroup, profile, stageIndex, enhancedTorreSalas);
  buildHeadgear3D(headGroup, profile);
  proceduralGroup.add(headGroup);
  activeOutlineMaterial = null;
  activeOutlineBoost = 1.0;

  // 6. Optional orbiting Accessory relics for Player
  const accessoryNodes: THREE.Mesh[] = [];
  if (isPlayer && equippedAccessories.length > 0) {
    for (const acc of equippedAccessories.slice(0, 6)) {
      const gemMat = makeMat(acc.accentColor || '#2DD4BF', {
        surface: 'metal',
        roughness: 0.15,
        metalness: 0.7,
        emissive: acc.accentColor || '#2DD4BF',
        emissiveIntensity: 0.65,
      });
      const gem = new THREE.Mesh(GEO.diamondGem, gemMat);
      gem.scale.setScalar(0.11);
      bodyPivot.add(gem);
      accessoryNodes.push(gem);
    }
  }

  // Collect materials for fast hit-flash pulse (excludes BackSide outline materials)
  const flashMaterials: Array<THREE.MeshStandardMaterial | THREE.MeshToonMaterial> = [];
  const baseEmissives: Array<{ color: THREE.Color; intensity: number }> = [];
  const seenFlashMats = new Set<THREE.Material>();
  proceduralGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mat = (obj as THREE.Mesh).material;
      if (
        (mat instanceof THREE.MeshStandardMaterial ||
          mat instanceof THREE.MeshToonMaterial) &&
        !seenFlashMats.has(mat)
      ) {
        seenFlashMats.add(mat);
        flashMaterials.push(mat);
        baseEmissives.push({
          color: mat.emissive.clone(),
          intensity: mat.emissiveIntensity,
        });
      }
    }
  });

  const rig: ChibiRig3D = {
    charId: opts.charId,
    motionProfile: computeFighterMotionProfile(opts.charId, enemyRole, isBoss, isElite),
    root,
    bodyPivot,
    proceduralGroup,
    torsoGroup,
    headGroup,
    spriteMesh: null,
    spriteMat: null,
    shadowDisc,
    auraRing,
    auraShell,
    hitImpactRing,
    shieldDome,
    statusWaterRing,
    statusSandRing,
    statusBurnRing,
    accessoryNodes,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    browLeftGroup: faceResult.browLeftGroup,
    browRightGroup: faceResult.browRightGroup,
    browBaseY: faceResult.browBaseY,
    mouthDefaultGroup: faceResult.mouthDefaultGroup,
    mouthActionGroup: faceResult.mouthActionGroup,
    mouthHitGroup: faceResult.mouthHitGroup,
    electricSparksGroup,
    expressionTone: faceResult.expressionTone,
    flashMaterials,
    baseEmissives,
    isBoss,
    isElite,
    enemyRole,
    handItem: profile.handItem,
    baseScale,
  };

  return rig;
}

export interface PetRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  shadowDisc: THREE.Mesh;
  spriteMesh: THREE.Mesh | null;
  shockwaveRing: THREE.Mesh;
}

export function buildPetRig3D(
  pet: MiniPetDef,
  opts?: { isEnemy?: boolean }
): PetRig3D {
  const isEnemy = Boolean(opts?.isEnemy);
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shadowDisc = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: getSoftShadowTexture(),
      transparent: true,
      opacity: isEnemy ? 0.62 : 0.56,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;
  shadowDisc.scale.setScalar(isEnemy ? 1.08 : 0.98);
  root.add(shadowDisc);

  if (!isEnemy) {
    // Subtle allied companion ring so player pets stay distinct from enemy pets
    const allyRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.56, 24),
      new THREE.MeshBasicMaterial({
        color: '#2DD4BF',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    allyRing.rotation.x = -Math.PI / 2;
    allyRing.position.y = 0.025;
    root.add(allyRing);
  }

  const shockwaveRing = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: getAuraRingTexture(),
      color: pet.accentColor,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shockwaveRing.rotation.x = -Math.PI / 2;
  shockwaveRing.position.y = 0.05;
  shockwaveRing.visible = false;
  root.add(shockwaveRing);

  // Calibrate allied pet scale to ~74-78% of base playable Chibi height (~1.32u vs ~1.74u fighter)
  const procGroup = buildDetailedPetMesh3D(pet, { includeFlair: true, isEnemy });
  procGroup.position.y = 0.06;
  procGroup.scale.setScalar(1.56);
  bodyPivot.add(procGroup);

  return {
    root,
    bodyPivot,
    shadowDisc,
    spriteMesh: null,
    shockwaveRing,
  };
}

export function disposeGroup3D(group: THREE.Object3D): void {
  if (typeof group.userData.markDisposed === 'function') {
    group.userData.markDisposed();
  }
  disposePetMesh3D(group);
  const sharedGeos = new Set<THREE.BufferGeometry>(Object.values(GEO));
  const sharedTex = new Set<THREE.Texture>([
    ...(SHADOW_TEXTURE ? [SHADOW_TEXTURE] : []),
    ...(AURA_RING_TEXTURE ? [AURA_RING_TEXTURE] : []),
    ...TOON_GRADIENT_CACHE.values(),
  ]);
  const disposedMats = new Set<THREE.Material>();

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (
        m.geometry &&
        !sharedGeos.has(m.geometry) &&
        !SHARED_OUTLINE_GEOS.has(m.geometry)
      ) {
        m.geometry.dispose();
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat || disposedMats.has(mat)) continue;
        disposedMats.add(mat);
        const std = mat as THREE.MeshStandardMaterial & { gradientMap?: THREE.Texture | null };
        if (std.map && !sharedTex.has(std.map)) {
          std.map.dispose();
        }
        if (std.bumpMap && !sharedTex.has(std.bumpMap)) {
          std.bumpMap.dispose();
        }
        if (std.gradientMap && !sharedTex.has(std.gradientMap)) {
          std.gradientMap.dispose();
        }
        mat.dispose();
      }
    }
  });
}
