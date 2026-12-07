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
  // Multi-ring sculpted anime chibi head (ZERO SphereGeometry, CCW outward winding):
  // Flatter front face plane, crisp cheekbone facets, sleek diagonal V-jaw, prominent chiseled chin & tapered nape
  const rows = 26;
  const cols = 44;
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const isSharp = variant === 'sharp_v';
  const isSquare = variant === 'square_jaw';
  const isSlender = variant === 'slender_oval';

  const jawWidthMin = isSquare ? 0.098 : isSharp ? 0.042 : isSlender ? 0.046 : 0.052;
  const jawWidthMid = isSquare ? 0.258 : isSharp ? 0.192 : isSlender ? 0.198 : 0.218;
  const cheekPeak = isSquare ? 0.422 : isSharp ? 0.394 : isSlender ? 0.384 : 0.412;
  const templeWidth = isSquare ? 0.396 : isSharp ? 0.366 : isSlender ? 0.358 : 0.382;
  const chinProjBoost = isSharp ? 0.096 : isSquare ? 0.068 : 0.082;
  const jawRiseAmt = isSharp ? 0.098 : isSquare ? 0.058 : isSlender ? 0.078 : 0.084;

  const pushVertex = (x: number, y: number, z: number, sinT: number) => {
    vertices.push(x, y, z);
    const uBase = THREE.MathUtils.clamp(0.5 + x / 0.82, 0.08, 0.92);
    const vBase = THREE.MathUtils.clamp(0.52 + y / 0.92, 0.12, 0.88);
    if (sinT >= 0) {
      uvs.push(uBase, vBase);
    } else {
      // Smoothly route back-of-skull UVs into pure-skin bottom strip (v = 0.04) so zero seam stripes cross features
      const backBlend = THREE.MathUtils.clamp(-sinT / 0.35, 0, 1);
      const safeU =
        x >= 0
          ? THREE.MathUtils.lerp(0.92, 0.5, backBlend)
          : THREE.MathUtils.lerp(0.08, 0.5, backBlend);
      const safeV = THREE.MathUtils.lerp(vBase, 0.04, backBlend);
      uvs.push(safeU, safeV);
    }
  };

  // Bottom chiseled chin pole (index 0) - lower & forward so V-jaw/chin silhouette pops from overhead camera too
  pushVertex(0, isSharp ? -0.482 : isSquare ? -0.462 : -0.468, isSharp ? 0.245 : 0.228, 1);

  for (let i = 1; i < rows; i += 1) {
    const t = i / rows; // 0 (chin) -> 1 (crown)
    const baseY = (isSharp ? -0.472 : -0.458) + t * (isSharp ? 0.912 : 0.892);

    // Non-spherical width silhouette: pointed chin -> sharp diagonal V-jaw -> angled cheekbone corner -> tapered anime cranium
    let rx: number;
    if (t < 0.18) {
      rx = THREE.MathUtils.lerp(jawWidthMin, jawWidthMid, Math.pow(t / 0.18, 0.88));
    } else if (t < 0.41) {
      rx = THREE.MathUtils.lerp(jawWidthMid, cheekPeak, (t - 0.18) / 0.23);
    } else if (t < 0.68) {
      rx = THREE.MathUtils.lerp(cheekPeak, templeWidth, (t - 0.41) / 0.27);
    } else {
      const topT = (t - 0.68) / 0.32;
      rx = templeWidth * Math.pow(Math.cos(topT * Math.PI * 0.5), 0.72);
    }

    // Front vs back cranial depths (flatter planar face + sleek tapered occipital curve)
    const rzFront =
      t < 0.34
        ? THREE.MathUtils.lerp(0.185, 0.336, Math.pow(t / 0.34, 0.76))
        : t < 0.7
        ? THREE.MathUtils.lerp(0.336, 0.324, (t - 0.34) / 0.36)
        : 0.324 * Math.pow(Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.5), 0.76);

    const rzBack =
      t < 0.3
        ? THREE.MathUtils.lerp(0.095, 0.295, Math.pow(t / 0.3, 0.9))
        : t < 0.68
        ? THREE.MathUtils.lerp(0.295, 0.382, (t - 0.3) / 0.38)
        : 0.382 * Math.pow(Math.cos(((t - 0.68) / 0.32) * Math.PI * 0.5), 0.74);

    const chinZShift = t < 0.3 ? (1.0 - t / 0.3) * chinProjBoost : 0;

    for (let j = 0; j <= cols; j += 1) {
      const theta = (j / cols) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const x = cosT * rx;
      let y = baseY;
      let z: number;

      if (sinT >= 0) {
        const absCos = Math.abs(cosT);
        // Distinct planar front face so head never resembles a smooth ball
        const flatMask = 1.0 - Math.max(0, 1.0 - absCos * 1.38) * 0.125;
        const cheekBevel = Math.pow(absCos, 1.48) * 0.135;
        z = sinT * rzFront * flatMask * (1.0 - cheekBevel) + chinZShift;

        // Subtle anime nose-bridge prominence along center mid-face
        if (t > 0.32 && t < 0.65 && absCos < 0.22) {
          z += (1.0 - absCos / 0.22) * 0.022;
        }

        // Sharp upward jawline sweep from pointed chin toward ear-jaw corner
        if (t < 0.36) {
          const jawFactor = 1.0 - t / 0.36;
          const sideRise = Math.min(1.0, absCos * 1.62);
          y += jawFactor * sideRise * jawRiseAmt;
          const chinCenter = Math.max(0, 1.0 - absCos * (isSquare ? 1.55 : 2.3));
          z += jawFactor * chinCenter * (isSharp ? 0.048 : 0.036);
        }
      } else {
        const backCorner = 1.0 - Math.pow(Math.abs(cosT), 2.0) * 0.08;
        z = sinT * rzBack * backCorner + chinZShift * 0.28;
      }

      if (t > 0.84) {
        y -= (t - 0.84) * 0.09;
      }

      pushVertex(x, y, z, sinT);
    }
  }

  // Top crown pole
  const topPoleIdx = vertices.length / 3;
  pushVertex(0, isSharp ? 0.43 : 0.42, -0.025, -1);

  const stride = cols + 1;
  // CCW Outward Bottom chin cap
  for (let j = 0; j < cols; j += 1) {
    indices.push(0, 1 + j, 1 + j + 1);
  }
  // CCW Outward Body rings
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
  // CCW Outward Top crown cap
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
  // Tightly fitted angular anime hair shell (ZERO SphereGeometry, CCW outward winding):
  // Hugs temples & cheekbones cleanly so sculpted V-jaw and chin remain crisp and non-round
  const rows = 20;
  const cols = 38;
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  vertices.push(0, -0.25, -0.15);
  uvs.push(0.5, 0);

  for (let i = 1; i < rows; i += 1) {
    const t = i / rows;
    const baseY = -0.24 + t * 0.7;

    let rx: number;
    if (t < 0.28) {
      rx = THREE.MathUtils.lerp(0.265, 0.405, t / 0.28);
    } else if (t < 0.72) {
      rx = THREE.MathUtils.lerp(0.405, 0.392, (t - 0.28) / 0.44);
    } else {
      rx = 0.392 * Math.pow(Math.cos(((t - 0.72) / 0.28) * Math.PI * 0.5), 0.72);
    }

    const rzFront =
      t < 0.72
        ? THREE.MathUtils.lerp(0.22, 0.34, Math.sin(Math.min(1, t / 0.65) * Math.PI * 0.5))
        : 0.34 * Math.pow(Math.cos(((t - 0.72) / 0.28) * Math.PI * 0.5), 0.74);
    const rzBack =
      t < 0.7
        ? THREE.MathUtils.lerp(0.24, 0.404, Math.sin((t / 0.7) * Math.PI * 0.5))
        : 0.404 * Math.pow(Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.5), 0.72);

    for (let j = 0; j <= cols; j += 1) {
      const theta = (j / cols) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const absCos = Math.abs(cosT);

      const crownPart = t > 0.72 ? Math.abs(cosT) * 0.028 - (1 - absCos) * 0.012 : 0;
      let x = cosT * rx;
      let y = baseY + crownPart;
      let z: number;

      if (sinT > 0) {
        const windowT =
          THREE.MathUtils.clamp((0.72 - t) / 0.44, 0, 1) *
          Math.max(0, 1 - absCos * 0.75);
        z = sinT * rzFront * (1.0 - windowT * 0.68);
        x *= 1.0 - windowT * 0.16;
      } else {
        z = sinT * rzBack * (1.0 - Math.pow(absCos, 2.2) * 0.08);
        if (t < 0.26) {
          y -= (0.26 - t) * 0.13 * (1 - absCos * 0.5);
        }
      }

      vertices.push(x, y, z);
      uvs.push(j / cols, t);
    }
  }

  const topPoleIdx = vertices.length / 3;
  vertices.push(0, 0.455, -0.02);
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
  // Lathe profile from pelvis up to sculpted shoulders and neck socket
  const pts = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(0.24 * s, -0.32),
    new THREE.Vector2(0.28 * s, -0.2),
    new THREE.Vector2(0.23 * s, -0.06), // subtle chibi waist tuck
    new THREE.Vector2(0.28 * s, 0.1),  // chest contour
    new THREE.Vector2(0.29 * s, 0.22), // shoulders
    new THREE.Vector2(0.18 * s, 0.29),
    new THREE.Vector2(0.12, 0.33),     // neck base
    new THREE.Vector2(0.0, 0.34),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(1.06, 1.0, 0.84);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedNeckGeo(): THREE.BufferGeometry {
  // Short differentiated chibi neck ordered bottom-to-top for CCW outward normals
  const pts = [
    new THREE.Vector2(0.0, -0.075),
    new THREE.Vector2(0.132, -0.068),
    new THREE.Vector2(0.106, -0.01),
    new THREE.Vector2(0.102, 0.055),
    new THREE.Vector2(0.114, 0.118),
    new THREE.Vector2(0.0, 0.13),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.02, 1.0, 0.94);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedSleeveArmGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.22 : 1.0;
  // Ordered bottom-to-top so LatheGeometry generates outward CCW normals
  const pts = [
    new THREE.Vector2(0.0, -0.26),
    new THREE.Vector2(0.09 * s, -0.26),
    new THREE.Vector2(0.125 * s, -0.24), // flared sleeve / glove cuff
    new THREE.Vector2(0.095 * s, -0.17), // elbow contour
    new THREE.Vector2(0.1 * s, -0.09),   // upper arm
    new THREE.Vector2(0.115 * s, 0.03),  // rounded deltoid shoulder cap
    new THREE.Vector2(0.0, 0.06),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedLegGeo(bulky: boolean): THREE.BufferGeometry {
  const s = bulky ? 1.18 : 1.0;
  const pts = [
    new THREE.Vector2(0.0, -0.35),
    new THREE.Vector2(0.095 * s, -0.34), // ankle
    new THREE.Vector2(0.13 * s, -0.28),  // boot cuff lip
    new THREE.Vector2(0.11 * s, -0.22),  // knee
    new THREE.Vector2(0.125 * s, -0.13), // thigh / pant fold
    new THREE.Vector2(0.135 * s, 0.0),   // hip
    new THREE.Vector2(0.0, 0.05),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBootGeo(): THREE.BufferGeometry {
  // Beveled rounded sneaker / shinobi boot silhouette extruded laterally
  const shape = new THREE.Shape();
  shape.moveTo(-0.1, -0.04);
  shape.lineTo(0.11, -0.04);
  shape.quadraticCurveTo(0.19, -0.03, 0.19, 0.03);
  shape.quadraticCurveTo(0.17, 0.09, 0.06, 0.095);
  shape.lineTo(-0.07, 0.11);
  shape.quadraticCurveTo(-0.12, 0.09, -0.11, 0.01);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.center();
  // Rotate so toe points toward +Z
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createArmSleeveCapGeo(): THREE.BufferGeometry {
  // Short-sleeve cuff geometry ordered bottom-to-top for CCW outward normals
  const pts = [
    new THREE.Vector2(0.0, -0.09),
    new THREE.Vector2(0.132, -0.08),
    new THREE.Vector2(0.148, -0.02),
    new THREE.Vector2(0.122, 0.05),
    new THREE.Vector2(0.0, 0.075),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createBowlCrownGeo(): THREE.BufferGeometry {
  // Sleek glossy sculpted 3D anime bowl-cut crown (CCW bottom-to-top LatheGeometry)
  const pts = [
    new THREE.Vector2(0.0, 0.10),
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
  // Crisp beveled horizontal straight-cut fringe plate for Rock Lee / Guy bowl cut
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
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 8,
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
  const pts = [
    new THREE.Vector2(0.0, -0.085),
    new THREE.Vector2(0.095, -0.08),
    new THREE.Vector2(0.118, -0.05),
    new THREE.Vector2(0.128, 0.02),
    new THREE.Vector2(0.112, 0.07),
    new THREE.Vector2(0.0, 0.08),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedFistGeo(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.102, 1);
  geo.scale(0.96, 1.04, 1.1);
  geo.computeVertexNormals();
  return geo;
}

function createAnimeNoseWedgeGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.018, -0.022);
  shape.lineTo(0.018, -0.022);
  shape.lineTo(0, 0.028);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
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
  tipR = 0.012,
  squash = 0.9,
  tubularSegs = 12,
  radialSegs = 10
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

    // Smooth taper envelope: full base/mid swell -> crisp 3D anime tip
    const r =
      t < 0.36
        ? THREE.MathUtils.lerp(baseR, midR, t / 0.36)
        : THREE.MathUtils.lerp(midR, tipR, Math.pow((t - 0.36) / 0.64, 1.2));

    for (let j = 0; j <= radialSegs; j += 1) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a) * squash;
      const vx = pt.x + (N.x * cosA + B.x * sinA) * r;
      const vy = pt.y + (N.y * cosA + B.y * sinA) * r;
      const vz = pt.z + (N.z * cosA + B.z * sinA) * r;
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

/**
 * Generates a sculpted volumetric 3D ConeGeometry hair spike anchored at its base
 * with subtle organic anime curvature so light and cast shadows sculpt every lock.
 */
function createVolumetricConeSpikeGeo(
  radius: number,
  height: number,
  radialSegments = 12,
  bendX = 0,
  bendZ = 0
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegments, 4, false);
  geo.translate(0, height * 0.44, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const swell = Math.sin(t * Math.PI) * 0.14 + 1.0;
    const x = pos.getX(i) * swell + bendX * t * t;
    const z = pos.getZ(i) * swell + bendZ * t * t;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Shared sculpted geometries (never disposed per fighter)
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

  // Faceted & curved geometric primitives (ZERO SphereGeometry anywhere in character rigs)
  facetedOrb: new THREE.IcosahedronGeometry(1, 1),
  bevelDisc: new THREE.CylinderGeometry(1, 1, 0.45, 16),
  capsule: new THREE.CapsuleGeometry(0.5, 0.8, 8, 16),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 20),
  octa: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.22, 12, 28),
  plane: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1),

  // Volumetric 3D ConeGeometry horns & curved anime hair blade-locks (sculpted ribbon cross-sections)
  coneSpikeTall: createVolumetricConeSpikeGeo(0.165, 0.64, 12, 0.04, -0.05),
  coneSpikeWide: createVolumetricConeSpikeGeo(0.195, 0.5, 12, 0.05, -0.03),
  coneSpikeBang: createVolumetricConeSpikeGeo(0.105, 0.34, 10, 0.02, 0.05),
  coneHorn: createVolumetricConeSpikeGeo(0.08, 0.42, 10, 0.02, 0.04),

  lockGokuWing: createHairLockGeo(
    [[0, 0, 0], [0.15, 0.08, -0.02], [0.34, 0.12, -0.05], [0.54, 0.02, -0.08]],
    0.165,
    0.138,
    0.014,
    0.62
  ),
  lockSaiyanMain: createHairLockGeo(
    [[0, 0, 0], [0.08, 0.18, -0.01], [0.23, 0.38, -0.04], [0.42, 0.52, -0.07]],
    0.155,
    0.132,
    0.014,
    0.68
  ),
  lockSaiyanBroad: createHairLockGeo(
    [[0, 0, 0], [0.1, 0.15, -0.02], [0.25, 0.29, -0.05], [0.4, 0.36, -0.08]],
    0.17,
    0.145,
    0.015,
    0.64
  ),
  lockSaiyanFlame: createHairLockGeo(
    [[0, 0, 0], [0.02, 0.23, -0.02], [-0.02, 0.48, -0.05], [0.02, 0.72, -0.02]],
    0.195,
    0.148,
    0.015,
    0.72
  ),
  lockBangArch: createHairLockGeo(
    [[0, 0.18, -0.08], [0.01, 0.14, 0.08], [0.02, -0.02, 0.15], [0.01, -0.17, 0.12]],
    0.095,
    0.082,
    0.01,
    0.6
  ),
  lockBangSweep: createHairLockGeo(
    [[0, 0.16, -0.06], [0.07, 0.1, 0.08], [0.13, -0.04, 0.14], [0.08, -0.2, 0.11]],
    0.115,
    0.095,
    0.012,
    0.58
  ),
  lockSideCurl: createHairLockGeo(
    [[0, 0.16, -0.02], [0.04, 0.0, 0.06], [0.05, -0.16, 0.1], [0.0, -0.32, 0.08]],
    0.096,
    0.082,
    0.011,
    0.64
  ),
  lockBackLayer: createHairLockGeo(
    [[0, 0.16, 0], [0.02, -0.02, -0.1], [0.04, -0.22, -0.14], [0.02, -0.44, -0.09]],
    0.165,
    0.142,
    0.016,
    0.68
  ),
  lockTwinLush: createHairLockGeo(
    [[0, 0, 0], [0.06, -0.1, -0.14], [0.1, -0.28, -0.22], [0.05, -0.52, -0.14]],
    0.14,
    0.165,
    0.015,
    0.82
  ),

  lockSweepUp: createHairLockGeo(
    [[0, 0, 0], [0.15, 0.14, 0.03], [0.32, 0.24, 0.0], [0.48, 0.2, -0.06]],
    0.17,
    0.145,
    0.014,
    0.76
  ),
  lockFlameUp: createHairLockGeo(
    [[0, 0, 0], [0.02, 0.24, -0.02], [-0.03, 0.48, -0.06], [0.0, 0.7, -0.03]],
    0.23,
    0.18,
    0.016,
    0.8
  ),
  lockSpikeOut: createHairLockGeo(
    [[0, 0, 0], [0.12, 0.16, -0.02], [0.24, 0.34, -0.06], [0.32, 0.48, -0.08]],
    0.155,
    0.13,
    0.014,
    0.76
  ),
  lockBangForehead: createHairLockGeo(
    [[0, 0.2, -0.04], [0.02, 0.12, 0.1], [0.04, -0.02, 0.15], [0.02, -0.14, 0.13]],
    0.115,
    0.095,
    0.012,
    0.68
  ),
  lockSideDrape: createHairLockGeo(
    [[0, 0.12, -0.02], [0.04, -0.02, 0.06], [0.05, -0.18, 0.09], [0.02, -0.32, 0.07]],
    0.115,
    0.095,
    0.012,
    0.68
  ),
  lockBackFlow: createHairLockGeo(
    [[0, 0.12, 0], [0.02, -0.04, -0.1], [0.05, -0.24, -0.15], [0.03, -0.46, -0.12]],
    0.18,
    0.155,
    0.016,
    0.72
  ),
  lockPonytail: createHairLockGeo(
    [[0, 0, 0], [0, -0.08, -0.16], [0, -0.26, -0.24], [0, -0.48, -0.18]],
    0.15,
    0.17,
    0.016,
    0.85
  ),
  lockHornCurved: createHairLockGeo(
    [[0, 0, 0], [0.05, 0.12, 0.04], [0.09, 0.24, 0.08], [0.05, 0.35, 0.04]],
    0.07,
    0.052,
    0.01,
    0.94
  ),
  lockTailCurved: createHairLockGeo(
    [[0, 0, 0], [0.1, -0.06, -0.2], [0.24, 0.04, -0.34], [0.3, 0.22, -0.3]],
    0.068,
    0.058,
    0.022,
    0.95
  ),
};

// Cached pure-3D conformal face geometries, outlines & DataTextures (ZERO <canvas> / CanvasTexture)
const CONFORMAL_FACE_GEO_CACHE = new Map<string, THREE.BufferGeometry>();
const HEAD_FRONT_SAMPLES_CACHE = new Map<
  THREE.BufferGeometry,
  Array<{ x: number; y: number; z: number; nx: number; ny: number; nz: number }>
>();
const OUTLINE_GEO_CACHE = new Map<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
const MIRRORED_X_GEO_CACHE = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
const SHARED_OUTLINE_GEOS = new Set<THREE.BufferGeometry>();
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
  const clean = (hex || '#F1BE93').trim().toUpperCase();
  if (clean === '#FDE2C4' || clean === '#FDE6C4' || clean === '#FEF3C7') {
    return '#F2C298';
  }
  const c = new THREE.Color(clean);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.l > 0.94) {
    c.setHSL(hsl.h, hsl.s, 0.92);
    return `#${c.getHexString().toUpperCase()}`;
  }
  return clean;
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
  segs = 20
): THREE.BufferGeometry {
  const key = `disc:${getHeadGeoTag(headGeo)}:${cx.toFixed(4)}:${cy.toFixed(4)}:${rx.toFixed(4)}:${ry.toFixed(4)}:${rotRad.toFixed(3)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}:${segs}`;
  const cached = CONFORMAL_FACE_GEO_CACHE.get(key);
  if (cached) return cached;

  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const positions: number[] = [];
  const indices: number[] = [];

  const cSample = sampleFrontHeadPointAndNormal(headGeo, cx, cy, zLift);
  positions.push(cSample.px, cSample.py, cSample.pz);

  const frontStart = 1;
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const u = Math.cos(a) * rx;
    const v = Math.sin(a) * ry;
    const sx = cx + u * cosR - v * sinR;
    const sy = cy + u * sinR + v * cosR;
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
      const sx = cx + u * cosR - v * sinR;
      const sy = cy + u * sinR + v * cosR;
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
  segs = 24
): THREE.BufferGeometry {
  const key = `ring:${getHeadGeoTag(headGeo)}:${cx.toFixed(4)}:${cy.toFixed(4)}:${rxInner.toFixed(4)}:${ryInner.toFixed(4)}:${rxOuter.toFixed(4)}:${ryOuter.toFixed(4)}:${rotRad.toFixed(3)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}:${segs}`;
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
    const ix = cx + ca * rxInner * cosR - sa * ryInner * sinR;
    const iy = cy + ca * rxInner * sinR + sa * ryInner * cosR;
    const ox = cx + ca * rxOuter * cosR - sa * ryOuter * sinR;
    const oy = cy + ca * rxOuter * sinR + sa * ryOuter * cosR;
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
      const ix = cx + ca * rxInner * cosR - sa * ryInner * sinR;
      const iy = cy + ca * rxInner * sinR + sa * ryInner * cosR;
      const ox = cx + ca * rxOuter * cosR - sa * ryOuter * sinR;
      const oy = cy + ca * rxOuter * sinR + sa * ryOuter * cosR;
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
    `rib:${getHeadGeoTag(headGeo)}:${pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}:${Array.isArray(halfWidths) ? halfWidths.map((w) => w.toFixed(4)).join(',') : halfWidths.toFixed(4)}:${zLift.toFixed(4)}:${thickness.toFixed(4)}`;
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
    const nx = -ty;
    const ny = tx;
    const hw = Array.isArray(halfWidths) ? halfWidths[i] : halfWidths;
    const topX = pts[i][0] + nx * hw;
    const topY = pts[i][1] + ny * hw;
    const botX = pts[i][0] - nx * hw;
    const botY = pts[i][1] - ny * hw;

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
  const segs = 24;
  const ringPts: Array<[number, number]> = [];
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    let lx = ca * ew;
    let ly = sa * eh;

    if (eyeShape === 'fierce') {
      // Iconic Dragon Ball / Goku fierce angled eye: sharp flat slanted upper lid + crisp lower curve
      if (sa > 0) {
        const inwardBoost = (1 - ca * side) * 0.24;
        ly = eh * (0.76 - inwardBoost * 0.55) * Math.pow(sa, 0.72);
        lx = ca * ew * (1 + sa * 0.06);
      } else {
        ly = -eh * 0.86 * Math.pow(-sa, 0.78);
      }
      if (ca * side > 0.3) {
        ly += Math.max(0, ca * side - 0.3) * eh * 0.28;
      }
    } else if (eyeShape === 'heroic') {
      if (sa > 0) {
        ly = eh * (0.94 - (1 - ca * side) * 0.14) * Math.pow(sa, 0.78);
      } else {
        ly = -eh * 0.9 * Math.pow(-sa, 0.84);
      }
    } else if (eyeShape === 'cool') {
      if (sa > 0) {
        ly = eh * (0.64 - (1 - ca * side) * 0.12) * Math.pow(sa, 0.74);
      } else {
        ly = -eh * 0.62 * Math.pow(-sa, 0.8);
      }
      lx *= 1.06;
    } else if (eyeShape === 'wide') {
      ly = Math.sign(sa) * eh * 1.12 * Math.pow(Math.abs(sa), 0.86);
      lx *= 1.02;
    } else if (eyeShape === 'demon') {
      ly = sa * eh * 0.88 + ca * side * eh * 0.24;
      lx *= 1.05;
    } else if (eyeShape === 'deadpan') {
      if (sa > 0) {
        ly = eh * 0.62 * Math.pow(sa, 0.7);
      } else {
        ly = -eh * 0.72 * Math.pow(-sa, 0.85);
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
): THREE.MeshStandardMaterial {
  const mat = makeMat(colorHex, {
    roughness: opts?.roughness ?? 0.34,
    metalness: opts?.metalness ?? 0.04,
    clearcoat: opts?.clearcoat ?? 0,
    clearcoatRoughness: opts?.clearcoatRoughness ?? 0.2,
    envMapIntensity: 0.22,
    emissive: opts?.emissive ?? colorHex,
    emissiveIntensity: opts?.emissiveIntensity ?? 0.05,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
  });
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
  skinMat: THREE.MeshStandardMaterial,
  _neckShadowSkinMat: THREE.MeshStandardMaterial,
  stageIndex: number
): void {
  const mark = profile.facialMark || 'none';
  const cid = profile.charId;
  const eyeShape: ChibiEyeShape = profile.eyeShape || 'heroic';
  const richSkin = boostSkinToneHex(profile.skinColor);
  const darkSkinShadow = shiftHex(richSkin, -32);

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
  const blushMat = makeFaceMat('#F47280', {
    roughness: 0.62,
    transparent: true,
    opacity: 0.22,
    emissiveIntensity: 0.04,
  });

  const isBlindfolded = profile.headgear === 'blindfold' && stageIndex < 2;
  const isFullBoarMask = profile.headgear === 'boar_mask';
  const isTobiMask = profile.headgear === 'tobi_mask';

  const eyeX =
    eyeShape === 'fierce'
      ? 0.146
      : eyeShape === 'cool'
      ? 0.15
      : eyeShape === 'wide'
      ? 0.152
      : 0.148;
  const eyeY =
    eyeShape === 'wide' ? 0.012 : eyeShape === 'deadpan' ? 0.024 : 0.008;
  const ew =
    eyeShape === 'wide'
      ? 0.095
      : eyeShape === 'fierce'
      ? 0.092
      : eyeShape === 'cool'
      ? 0.088
      : eyeShape === 'deadpan'
      ? 0.072
      : 0.09;
  const eh =
    eyeShape === 'wide'
      ? 0.082
      : eyeShape === 'fierce'
      ? 0.072
      : eyeShape === 'cool'
      ? 0.056
      : eyeShape === 'deadpan'
      ? 0.044
      : 0.075;

  const vividEyeHex = boostAnimeHex(profile.eyeColor || '#1E293B', {
    minSat: 0.85,
    minLight: 0.26,
    maxLight: 0.72,
  });
  const irisBaseColor = new THREE.Color(profile.eyeColor || '#1E293B');
  const irisHsl = { h: 0, s: 0, l: 0 };
  irisBaseColor.getHSL(irisHsl);
  const isVeryDarkIris = irisHsl.l < 0.22;
  const irisFillHex = isVeryDarkIris ? '#1B2538' : vividEyeHex;
  const irisRingHex = isVeryDarkIris ? '#060911' : shiftHex(vividEyeHex, -52);
  const irisLowerHex = isVeryDarkIris ? '#3B4D6E' : shiftHex(vividEyeHex, 48);

  const defaultScleraHex =
    mark === 'majin_eyes' || mark === 'cyborg_eyes'
      ? '#0B0F19'
      : mark === 'six_eyes'
      ? '#E0F2FE'
      : mark === 'byakugan'
      ? '#FAF5FF'
      : '#FFFFFF';
  const scleraMat = makeFaceMat(defaultScleraHex, {
    roughness: 0.16,
    clearcoat: 0.45,
    emissive: defaultScleraHex === '#0B0F19' ? '#000000' : defaultScleraHex,
    emissiveIntensity: defaultScleraHex === '#0B0F19' ? 0 : 0.18,
  });
  const darkScleraMat = makeFaceMat('#090D16', { roughness: 0.24, emissiveIntensity: 0 });

  const irisMat = makeFaceMat(irisFillHex, {
    roughness: 0.14,
    clearcoat: 0.72,
    emissive: irisFillHex,
    emissiveIntensity: isVeryDarkIris ? 0.06 : 0.24,
  });
  const irisRingMat = makeFaceMat(irisRingHex, { roughness: 0.24, emissiveIntensity: 0.04 });
  const irisLowerMat = makeFaceMat(irisLowerHex, {
    roughness: 0.16,
    emissive: irisLowerHex,
    emissiveIntensity: isVeryDarkIris ? 0.12 : 0.34,
  });
  const pupilMat = makeFaceMat('#030712', { roughness: 0.12, emissiveIntensity: 0 });

  if (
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
        createConformalDiscGeo(headGeo, side * 0.225, -0.092, 0.052, 0.024, 0, 0.0022, 0.002, 16),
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
          createConformalDiscGeo(headGeo, side * 0.145, 0.015, 0.088, 0.082, side * 0.12, 0.006, 0.006, 20),
          socketMat
        );
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.145, 0.015, 0.022, 0.022, 0, 0.01, 0.004, 14),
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
          createConformalDiscGeo(headGeo, side * 0.145, 0.02, 0.095, 0.062, side * 0.18, 0.006, 0.005, 18),
          hollowMat
        );
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.135, 0.018, 0.024, 0.018, 0, 0.011, 0.004, 14),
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
          0.006,
          0.0045
        );
        addFaceLayer(headGroup, scleraGeo, localScleraMat);

        const ix = cx - side * 0.01;
        const iy = eyeShape === 'fierce' ? cy - 0.002 : cy;
        const irx = eyeShape === 'deadpan' ? 0.022 : eyeShape === 'cool' ? 0.041 : 0.047;
        const iry = eyeShape === 'deadpan' ? 0.024 : eyeShape === 'cool' ? 0.044 : 0.055;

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
          ? makeFaceMat('#EF4444', { emissive: '#DC2626', emissiveIntensity: 0.45 })
          : isHollowLeft
          ? makeFaceMat('#FACC15', { emissive: '#EAB308', emissiveIntensity: 0.5 })
          : isHeteroRight
          ? makeFaceMat('#FACC15', { emissive: '#EAB308', emissiveIntensity: 0.35 })
          : isHeteroLeft
          ? makeFaceMat('#0EA5E9', { emissive: '#0284C7', emissiveIntensity: 0.35 })
          : isRightRinnegan
          ? makeFaceMat('#A855F7', { emissive: '#9333EA', emissiveIntensity: 0.4 })
          : isSharinganEye
          ? makeFaceMat('#DC2626', { emissive: '#B91C1C', emissiveIntensity: 0.35 })
          : irisMat;

        if (mark === 'saitama_deadpan' || eyeShape === 'deadpan') {
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy, 0.02, 0.022, 0, 0.0095, 0.004, 16),
            pupilMat
          );
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix - 0.006, iy + 0.007, 0.007, 0.007, 0, 0.012, 0.002, 10),
            catchlightMat
          );
        } else {
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy, irx + 0.007, iry + 0.007, 0, 0.0085, 0.003, 22),
            irisRingMat
          );
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy, irx, iry, 0, 0.0095, 0.003, 22),
            localIrisMat
          );
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, ix, iy - iry * 0.36, irx * 0.72, iry * 0.42, 0, 0.0102, 0.0025, 18),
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
                  0.011,
                  0.002,
                  20
                ),
                rRingMat
              );
            }
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, 0.014, 0.014, 0, 0.0115, 0.0025, 14),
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
                0.011,
                0.002,
                18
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
                  0.0085,
                  0.0085,
                  0,
                  0.0115,
                  0.002,
                  10
                ),
                pupilMat
              );
            }
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, 0.016, 0.016, 0, 0.0115, 0.0025, 14),
              pupilMat
            );
          } else if (mark === 'power_eyes') {
            const yellowMat = makeFaceMat('#FACC15', { emissive: '#FACC15', emissiveIntensity: 0.45 });
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, [[ix - 0.024, iy], [ix + 0.024, iy]], 0.006, 0.0115, 0.002),
              yellowMat
            );
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, [[ix, iy - 0.026], [ix, iy + 0.026]], 0.006, 0.0115, 0.002),
              yellowMat
            );
          } else if (mark === 'sage_eyes') {
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, [[ix - 0.03, iy], [ix + 0.03, iy]], 0.009, 0.0115, 0.003),
              pupilMat
            );
          } else if (eyeShape === 'demon' || mark === 'kurama_whiskers') {
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, 0.011, iry * 0.72, 0, 0.0112, 0.0025, 14),
              pupilMat
            );
          } else if (mark !== 'byakugan') {
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix, iy, irx * 0.5, iry * 0.5, 0, 0.0112, 0.0025, 16),
              pupilMat
            );
          }

          if (mark === 'six_eyes') {
            const sixGlowMat = makeFaceMat('#BAE6FD', { emissive: '#38BDF8', emissiveIntensity: 0.85 });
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
                0.0116,
                0.002,
                18
              ),
              sixGlowMat
            );
          }

          if (mark !== 'blind_tears' && mark !== 'byakugan') {
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix - 0.016, iy + iry * 0.34, 0.014, 0.014, 0, 0.0124, 0.002, 12),
              catchlightMat
            );
            addFaceLayer(
              headGroup,
              createConformalDiscGeo(headGeo, ix + 0.016, iy - iry * 0.32, 0.0075, 0.0075, 0, 0.0124, 0.0018, 10),
              catchlightMat
            );
          }
        }

        // Upper eyelash ribbon (thick crisp anime upper lid + wing flick)
        const lashPts = [...topRidgePts];
        const outerPt = side < 0 ? lashPts[Math.floor(lashPts.length / 2)] : lashPts[0];
        if (side > 0) {
          lashPts.unshift([outerPt[0] + 0.018, outerPt[1] + 0.008]);
        } else {
          lashPts.push([outerPt[0] - 0.018, outerPt[1] + 0.008]);
        }
        const lashWidths = lashPts.map((_, idx) => {
          const mid = (lashPts.length - 1) * 0.5;
          const dist = Math.abs(idx - mid) / Math.max(1, mid);
          return (eyeShape === 'fierce' || eyeShape === 'cool' ? 0.014 : 0.012) * (1 - dist * 0.35);
        });
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, lashPts, lashWidths, 0.0128, 0.0055),
          inkMat
        );

        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, bottomRidgePts.slice(1, -1), 0.0045, 0.0102, 0.003),
          inkMat
        );

        if (eyeShape !== 'deadpan') {
          const creasePts: Array<[number, number]> = [
            [cx - side * (ew * 0.55), cy + eh * 0.94],
            [cx, cy + eh * 1.06],
            [cx + side * (ew * 0.58), cy + eh * 0.96],
          ];
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(headGeo, creasePts, 0.0038, 0.0055, 0.002),
            noseShadowMat
          );
        }

        if (mark !== 'no_brow_ssj3') {
          const browColor =
            profile.hairStyle === 'bald' || cid === 'saitama' || cid === 'piccolo'
              ? '#0F172A'
              : cid === 'goku' && stageIndex === 0
              ? '#070B12'
              : boostAnimeHex(profile.hairColor || '#0F172A', {
                  minSat: 0.6,
                  minLight: 0.12,
                  maxLight: 0.72,
                });
          const browMat = makeFaceMat(mark === 'rengoku_brows' ? '#DC2626' : browColor, {
            roughness: 0.36,
            emissiveIntensity: 0.04,
          });

          if (mark === 'sanji_brow') {
            addFaceLayer(
              headGroup,
              createConformalRingGeo(
                headGeo,
                cx - side * 0.03,
                cy + eh + 0.032,
                0.012,
                0.012,
                0.022,
                0.022,
                0,
                0.0115,
                0.003,
                14
              ),
              browMat
            );
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(
                headGeo,
                [[cx - side * 0.03, cy + eh + 0.044], [cx + side * 0.078, cy + eh + 0.032]],
                0.007,
                0.0115,
                0.003
              ),
              browMat
            );
          } else {
            const innerBrowX = side * (eyeShape === 'fierce' ? 0.042 : 0.056);
            const outerBrowX = side * (eyeShape === 'fierce' ? 0.236 : 0.228);
            const innerBrowY =
              eyeShape === 'fierce'
                ? cy + eh + 0.004
                : eyeShape === 'cool' || eyeShape === 'demon'
                ? cy + eh + 0.01
                : cy + eh + 0.028;
            const midBrowX = side * 0.145;
            const midBrowY =
              eyeShape === 'fierce' ? cy + eh + 0.032 : cy + eh + 0.042;
            const outerBrowY =
              eyeShape === 'fierce' || eyeShape === 'demon'
                ? cy + eh + 0.05
                : eyeShape === 'deadpan'
                ? cy + eh + 0.022
                : cy + eh + 0.034;

            const browBaseHalf =
              mark === 'bushy_brows' || mark === 'rengoku_brows'
                ? 0.021
                : eyeShape === 'fierce'
                ? 0.0155
                : 0.0115;

            const browPts: Array<[number, number]> =
              side < 0
                ? [[outerBrowX, outerBrowY], [midBrowX, midBrowY], [innerBrowX, innerBrowY]]
                : [[innerBrowX, innerBrowY], [midBrowX, midBrowY], [outerBrowX, outerBrowY]];
            const browWidths =
              side < 0
                ? [browBaseHalf * 0.68, browBaseHalf, browBaseHalf * 1.1]
                : [browBaseHalf * 1.1, browBaseHalf, browBaseHalf * 0.68];
            addFaceLayer(
              headGroup,
              createConformalRibbonGeo(headGeo, browPts, browWidths, 0.0126, 0.005),
              browMat
            );
          }
        } else if (side === 1) {
          // SSJ3 heavy sculpted brow ridge without eyebrows
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(
              headGeo,
              [[-0.21, 0.082], [-0.08, 0.064], [0, 0.072], [0.08, 0.064], [0.21, 0.082]],
              0.016,
              0.009,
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
      createConformalRibbonGeo(headGeo, [[-0.24, 0.012], [0, 0.01], [0.24, 0.012]], 0.036, 0.016, 0.01),
      visorBarMat
    );
  }

  // 2. Sculpted 3D Anime Nose anchored cleanly onto the front facial plane
  if (!isFullBoarMask && !isTobiMask && cid !== 'krilin' && mark !== 'freezer_face') {
    if (mark === 'long_nose') {
      const nPt = sampleFrontHeadPointAndNormal(headGeo, 0, -0.068, 0.002);
      addPart(headGroup, GEO.capsule, skinMat, [nPt.px, nPt.py, nPt.pz + 0.065], [0.055, 0.18, 0.055], [Math.PI / 2 - 0.12, 0, 0], false, 0);
    } else if (mark === 'chopper_nose') {
      const blueNoseMat = makeFaceMat('#0284C7', { roughness: 0.22, clearcoat: 0.6 });
      const nPt = sampleFrontHeadPointAndNormal(headGeo, 0, -0.062, 0.016);
      addPart(headGroup, GEO.facetedOrb, blueNoseMat, [nPt.px, nPt.py, nPt.pz], [0.048, 0.038, 0.04], undefined, false, 0);
    } else {
      const nPt = sampleFrontHeadPointAndNormal(headGeo, 0, -0.072, -0.002);
      addPart(headGroup, GEO.noseWedge, skinMat, [nPt.px, nPt.py, nPt.pz], [0.95, 0.92, 0.95], [0.08, 0, 0], false, 0);
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0.004, -0.092, 0.016, 0.009, 0.18, 0.004, 0.003, 12),
        noseShadowMat
      );
    }
  }

  // 3. Conformal 3D Anime Mouth + Chin Cleft
  if (!isFullBoarMask && !isTobiMask) {
    const my = -0.172;
    if (mark === 'bamboo') {
      const bambooMat = makeFaceMat('#16A34A', { roughness: 0.36, clearcoat: 0.25 });
      const strapMat = makeFaceMat('#DC2626', { roughness: 0.5 });
      const mPt = sampleFrontHeadPointAndNormal(headGeo, 0, my + 0.006, 0.026);
      addPart(headGroup, GEO.capsule, bambooMat, [mPt.px, mPt.py, mPt.pz], [0.052, 0.17, 0.052], [0, 0, Math.PI / 2], false, 0);
      addPart(headGroup, GEO.torus, strapMat, [mPt.px, mPt.py, mPt.pz], [0.038, 0.038, 0.012], [0, Math.PI / 2, 0], false, 0);
    } else if (mark === 'skull_face') {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[-0.085, my + 0.008], [-0.03, my - 0.004], [0.03, my - 0.004], [0.085, my + 0.008]],
          0.022,
          0.009,
          0.005
        ),
        teethMat
      );
      for (const tx of [-0.052, -0.018, 0.018, 0.052]) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[tx, my - 0.022], [tx, my + 0.024]], 0.004, 0.0115, 0.002),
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
        createConformalDiscGeo(headGeo, 0, -0.165, 0.255, 0.125, 0, 0.01, 0.012, 22),
        clothMaskMat
      );
    } else if (mark === 'shark_grin' || mark === 'power_eyes') {
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, my, 0.09, 0.032, 0, 0.0085, 0.004, 18),
        teethMat
      );
      for (const fx of [-0.06, -0.025, 0.01, 0.045]) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, fx, my, 0.012, 0.02, 0.4, 0.0105, 0.002, 8),
          inkMat
        );
      }
    } else if (cid === 'goku' || cid === 'gohan' || cid === 'vegeta') {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [
            [-0.054, my - 0.002],
            [-0.012, my - 0.008],
            [0.032, my - 0.002],
            [0.064, my + 0.015],
          ],
          [0.0055, 0.007, 0.007, 0.005],
          0.009,
          0.004
        ),
        mouthLineMat
      );
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(headGeo, [[-0.016, my - 0.044], [0.016, my - 0.044]], 0.004, 0.006, 0.002),
        noseShadowMat
      );
    } else if (
      cid === 'luffy' ||
      cid === 'naruto' ||
      cid === 'allmight' ||
      cid === 'gon' ||
      mark === 'allmight_eyes'
    ) {
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, my - 0.002, 0.078, 0.03, 0, 0.0082, 0.004, 18),
        inkMat
      );
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, my + 0.002, 0.068, 0.021, 0, 0.0098, 0.003, 18),
        teethMat
      );
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, my - 0.014, 0.038, 0.012, 0, 0.0094, 0.002, 12),
        tongueMat
      );
    } else if (eyeShape === 'cool' || eyeShape === 'deadpan') {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[-0.044, my - 0.004], [0.0, my - 0.005], [0.044, my - 0.002]],
          0.006,
          0.0088,
          0.004
        ),
        mouthLineMat
      );
    } else {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(
          headGeo,
          [[-0.048, my + 0.004], [0, my - 0.008], [0.048, my + 0.005]],
          0.006,
          0.0088,
          0.004
        ),
        mouthLineMat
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
              [[side * 0.14, -0.09 + dy], [side * 0.25, -0.095 + dy * 1.1]],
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
          [[-0.205, -0.072], [-0.145, -0.088], [-0.095, -0.072]],
          0.006,
          0.0085,
          0.003
        ),
        luffyScarMat
      );
      for (const sx of [-0.175, -0.145, -0.115]) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[sx, -0.094], [sx, -0.068]], 0.0035, 0.0095, 0.002),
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
        createConformalDiscGeo(headGeo, -0.175, 0.155, 0.056, 0.044, 0.35, 0.0065, 0.003, 14),
        demonFlameMat
      );
      const hanafudaMat = makeFaceMat('#F8FAFC', { roughness: 0.28 });
      const sunRedMat = makeFaceMat('#EF4444', {
        roughness: 0.3,
        emissive: '#DC2626',
        emissiveIntensity: 0.22,
      });
      for (const side of [-1, 1] as const) {
        addPart(headGroup, GEO.box, hanafudaMat, [side * 0.42, -0.14, 0.02], [0.015, 0.09, 0.055], undefined, false, 0);
        addPart(headGroup, GEO.facetedOrb, sunRedMat, [side * 0.42, -0.125, 0.02], [0.022, 0.022, 0.022], undefined, false, 0);
      }
    } else if (mark === 'todoroki_burn' || mark === 'heterochromia') {
      const burnMat = makeFaceMat('#DC2626', {
        roughness: 0.55,
        emissive: '#B91C1C',
        emissiveIntensity: 0.1,
      });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0.145, 0.035, 0.105, 0.09, 0.12, 0.0042, 0.003, 18),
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
        createConformalDiscGeo(headGeo, -0.15, 0.02, 0.17, 0.26, 0.08, 0.0042, 0.004, 20),
        maskWhite
      );
      for (const dy of [-0.08, 0.02, 0.12]) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[-0.26, dy], [-0.07, dy + 0.04]], 0.014, 0.007, 0.003),
          maskStripe
        );
      }
    } else if (mark === 'sukuna') {
      addFaceLayer(
        headGroup,
        createConformalRibbonGeo(headGeo, [[-0.08, 0.17], [0.0, 0.19], [0.08, 0.17]], 0.012, 0.008, 0.003),
        inkMat
      );
      const slitGold = makeFaceMat('#FACC15', { emissive: '#EAB308', emissiveIntensity: 0.35 });
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.16, -0.075, 0.026, 0.015, side * 0.3, 0.011, 0.003, 12),
          inkMat
        );
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.16, -0.075, 0.01, 0.01, 0, 0.0125, 0.002, 8),
          slitGold
        );
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[side * 0.22, 0.08], [side * 0.22, -0.12]], 0.007, 0.008, 0.003),
          inkMat
        );
      }
    } else if (mark === 'jester_paint') {
      const starMat = makeFaceMat('#EC4899', { roughness: 0.3 });
      const tearMat = makeFaceMat('#0EA5E9', { roughness: 0.3 });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, -0.17, -0.078, 0.024, 0.024, 0.4, 0.008, 0.003, 8),
        starMat
      );
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0.17, -0.078, 0.02, 0.026, 0, 0.008, 0.003, 10),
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
        createConformalDiscGeo(headGeo, 0, 0.165, 0.022, 0.032, 0, 0.009, 0.003, 4),
        diaMat
      );
    } else if (mark === 'shaolin_dots') {
      const dotMat = makeFaceMat('#78350F', { roughness: 0.5 });
      for (let r = 0; r < 2; r += 1) {
        for (let c = -1; c <= 1; c += 1) {
          addFaceLayer(
            headGroup,
            createConformalDiscGeo(headGeo, c * 0.044, 0.15 + r * 0.045, 0.012, 0.012, 0, 0.008, 0.003, 10),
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
        createConformalDiscGeo(headGeo, 0, 0.155, 0.03, 0.018, Math.PI / 2, 0.008, 0.003, 14),
        thirdMat
      );
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, 0.155, 0.008, 0.012, 0, 0.01, 0.002, 10),
        pupilMat
      );
    } else if (mark === 'majin_m' || mark === 'widow_peak') {
      const peakMat = makeFaceMat('#090D16', { roughness: 0.38 });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0, 0.245, 0.16, 0.075, 0, 0.007, 0.004, 10),
        peakMat
      );
      if (mark === 'majin_m') {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(
            headGeo,
            [[-0.055, 0.12], [-0.035, 0.195], [0, 0.135], [0.035, 0.195], [0.055, 0.12]],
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
        createConformalDiscGeo(headGeo, -0.175, 0.155, 0.03, 0.034, 0.15, 0.008, 0.003, 8),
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
            createConformalRibbonGeo(headGeo, [[0.14 + ox, 0.1], [0.15 + ox, -0.075]], 0.0045, 0.011, 0.003),
            scarMat
          );
        }
      } else {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[0.12, 0.11], [0.16, -0.095]], 0.006, 0.011, 0.003),
          scarMat
        );
        if (mark === 'sanemi_scars') {
          addFaceLayer(
            headGroup,
            createConformalRibbonGeo(headGeo, [[-0.185, 0.06], [-0.06, -0.11]], 0.006, 0.011, 0.003),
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
          createConformalRibbonGeo(headGeo, [[side * 0.12, -0.035], [side * 0.11, -0.125]], 0.0055, 0.0085, 0.003),
          lineMat
        );
      }
    } else if (mark === 'tengen_tattoo') {
      const tatMat = makeFaceMat('#BE123C', { roughness: 0.42 });
      addFaceLayer(
        headGroup,
        createConformalDiscGeo(headGeo, 0.155, -0.01, 0.048, 0.07, 0.18, 0.0055, 0.003, 12),
        tatMat
      );
    } else if (mark === 'mitsuri_moles') {
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalDiscGeo(headGeo, side * 0.18, -0.072, 0.007, 0.007, 0, 0.009, 0.002, 8),
          inkMat
        );
      }
    } else if (mark === 'freckles') {
      const freckleMat = makeFaceMat('#78350F', { roughness: 0.55 });
      for (const side of [-1, 1] as const) {
        for (const [fx, fy] of [[0.14, -0.065], [0.18, -0.075], [0.16, -0.09]]) {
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
          createConformalDiscGeo(headGeo, side * 0.165, -0.055, 0.016, 0.01, side * 0.35, 0.008, 0.002, 6),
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
        createConformalDiscGeo(headGeo, 0, 0.175, 0.038, 0.026, 0, 0.008, 0.004, 14),
        gemMat
      );
      for (const side of [-1, 1] as const) {
        addFaceLayer(
          headGroup,
          createConformalRibbonGeo(headGeo, [[side * 0.13, -0.04], [side * 0.19, -0.175]], 0.0075, 0.0075, 0.003),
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
      addPart(headGroup, GEO.lockSaiyanBroad, beardMat, [0, -0.22, 0.25], [0.76, 0.52, 0.72], [Math.PI, 0, 0], false, 0);
      addPart(headGroup, GEO.capsule, beardMat, [-0.07, -0.155, 0.305], [0.026, 0.085, 0.026], [0, 0, 1.32], false, 0);
      addPart(headGroup, GEO.capsule, beardMat, [0.07, -0.155, 0.305], [0.026, 0.085, 0.026], [0, 0, -1.32], false, 0);
    }
  }
}

/**
 * Pure 3D Garment Chest Inserts, Collars, Emblems & Waist Sashes (ZERO <canvas>).
 */
function buildTorsoGarmentDetails3D(
  torsoGroup: THREE.Group,
  profile: ChibiVisualProfile,
  skinMat: THREE.MeshStandardMaterial,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial,
  trimGlowMat: THREE.MeshStandardMaterial,
  torsoW: number,
  torsoScaleX: number,
  torsoScaleY: number,
  stageIndex: number
): void {
  const oStyle = profile.outfitStyle;
  const cid = profile.charId;
  const yScale = torsoScaleY / 0.75;
  const frontZ = 0.225 * (torsoScaleX < 0.9 ? 0.92 : 1.0);

  if (oStyle === 'gi_orange' || oStyle === 'gi_purple') {
    const underShirtColor = oStyle === 'gi_orange' ? '#1D4ED8' : '#0F172A';
    const underShirtMat = makeMat(underShirtColor, { roughness: 0.52 });
    const whiteMat = makeMat('#F8FAFC', { roughness: 0.3, emissive: '#FFFFFF', emissiveIntensity: 0.1 });
    const darkInkMat = makeMat('#0F172A', { roughness: 0.4 });
    darkInkMat.userData.skipHitFlash = true;

    if (!(cid === 'goku' && stageIndex >= 4)) {
      addPart(torsoGroup, GEO.box, underShirtMat, [0, 0.1 * yScale, frontZ * 0.9], [0.19, 0.24 * yScale, 0.048], undefined, false, 0);
      addPart(torsoGroup, GEO.torus, underShirtMat, [0, 0.215 * yScale, 0.015], [0.15, 0.15, 0.06], [Math.PI / 2 - 0.12, 0, 0], false, 0);
      addPart(torsoGroup, GEO.octa, skinMat, [0, 0.205 * yScale, frontZ * 0.92], [0.065, 0.065, 0.032], undefined, false, 0);
    }

    addPart(torsoGroup, GEO.lapel, primaryMat, [-0.115, 0.08 * yScale, frontZ * 0.94], [1.04, 0.58 * yScale, 0.95], [0.08, 0.18, -0.34], true, 0);
    addPart(torsoGroup, GEO.lapel, primaryMat, [0.115, 0.08 * yScale, frontZ * 0.94], [-1.04, 0.58 * yScale, 0.95], [0.08, -0.18, 0.34], true, 0);

    // Iconic white circular Kame chest badge + 3D dark kanji strokes
    addPart(torsoGroup, GEO.bevelDisc, whiteMat, [0.105, 0.085 * yScale, frontZ + 0.015], [0.056, 0.018, 0.056], [Math.PI / 2, 0, 0], false, 0);
    addPart(torsoGroup, GEO.box, darkInkMat, [0.105, 0.095 * yScale, frontZ + 0.025], [0.042, 0.008, 0.006], undefined, false, 0);
    addPart(torsoGroup, GEO.box, darkInkMat, [0.105, 0.075 * yScale, frontZ + 0.025], [0.044, 0.008, 0.006], undefined, false, 0);
    addPart(torsoGroup, GEO.box, darkInkMat, [0.105, 0.085 * yScale, frontZ + 0.025], [0.009, 0.044, 0.006], undefined, false, 0);

    addPart(torsoGroup, GEO.facetedOrb, secondaryMat, [-0.02, -0.09, frontZ + 0.012], [0.05, 0.042, 0.036], undefined, false, 0);
    return;
  }

  if (oStyle === 'saiyan_armor' || oStyle === 'saint_cloth') {
    const whiteMat = makeMat('#F8FAFC', { roughness: 0.24, metalness: 0.16, clearcoat: 0.25 });
    const goldMat = makeMat(profile.trimColor || '#FACC15', { roughness: 0.2, metalness: 0.72 });
    addPart(torsoGroup, GEO.box, whiteMat, [0, 0.06 * yScale, frontZ * 0.92], [torsoW * 1.48, 0.26 * yScale, 0.055], undefined, false, 0);
    addPart(torsoGroup, GEO.box, goldMat, [-torsoW * 0.44, 0.12 * yScale, frontZ + 0.014], [0.058, 0.22 * yScale, 0.022], undefined, false, 0);
    addPart(torsoGroup, GEO.box, goldMat, [torsoW * 0.44, 0.12 * yScale, frontZ + 0.014], [0.058, 0.22 * yScale, 0.022], undefined, false, 0);
    addPart(torsoGroup, GEO.box, goldMat, [0, 0.01 * yScale, frontZ + 0.016], [torsoW * 1.38, 0.028, 0.02], undefined, false, 0);
    return;
  }

  if (oStyle === 'akatsuki_cloak') {
    const cloudMat = makeMat('#EF4444', { roughness: 0.34, emissive: '#DC2626', emissiveIntensity: 0.22 });
    const cloudRimMat = makeMat('#F8FAFC', { roughness: 0.38 });
    for (const [cx, cy] of [[-0.12, 0.07], [0.13, -0.01], [-0.08, -0.14]]) {
      addPart(torsoGroup, GEO.bevelDisc, cloudRimMat, [cx, cy * yScale, frontZ + 0.008], [0.05, 0.016, 0.036], [Math.PI / 2, 0, 0], false, 0);
      addPart(torsoGroup, GEO.bevelDisc, cloudMat, [cx, cy * yScale, frontZ + 0.014], [0.04, 0.018, 0.028], [Math.PI / 2, 0, 0], false, 0);
    }
    return;
  }

  if (oStyle === 'pirate_vest') {
    if (cid === 'luffy' || cid === 'ace') {
      if (cid === 'luffy') {
        const scarMat = makeMat('#B91C1C', { roughness: 0.45 });
        addPart(torsoGroup, GEO.box, scarMat, [0, 0.09 * yScale, frontZ + 0.01], [0.15, 0.024, 0.014], [0, 0, 0.72], false, 0);
        addPart(torsoGroup, GEO.box, scarMat, [0, 0.09 * yScale, frontZ + 0.01], [0.15, 0.024, 0.014], [0, 0, -0.72], false, 0);
      } else {
        const beadMat = makeMat('#DC2626', { roughness: 0.3 });
        for (let b = -2; b <= 2; b += 1) {
          addPart(torsoGroup, GEO.facetedOrb, beadMat, [b * 0.045, (0.19 - Math.abs(b) * 0.012) * yScale, frontZ + 0.01], [0.018, 0.018, 0.016], undefined, false, 0);
        }
      }
      const goldMat = makeMat('#FACC15', { roughness: 0.22, metalness: 0.72 });
      addPart(torsoGroup, GEO.facetedOrb, goldMat, [-0.11, 0.14 * yScale, frontZ + 0.016], [0.022, 0.022, 0.015], undefined, false, 0);
      addPart(torsoGroup, GEO.facetedOrb, goldMat, [-0.11, 0.02 * yScale, frontZ + 0.016], [0.022, 0.022, 0.015], undefined, false, 0);
    } else if (cid === 'franky') {
      const starMat = makeMat('#FACC15', { roughness: 0.24, emissive: '#EAB308', emissiveIntensity: 0.2 });
      addPart(torsoGroup, GEO.octa, starMat, [0, 0.09 * yScale, frontZ + 0.015], [0.075, 0.075, 0.024], undefined, false, 0);
    } else if (cid === 'chopper') {
      const whiteMat = makeMat('#F8FAFC', { roughness: 0.35 });
      addPart(torsoGroup, GEO.box, whiteMat, [0, 0.08 * yScale, frontZ + 0.01], [0.14, 0.026, 0.014], [0, 0, 0.78], false, 0);
      addPart(torsoGroup, GEO.box, whiteMat, [0, 0.08 * yScale, frontZ + 0.01], [0.14, 0.026, 0.014], [0, 0, -0.78], false, 0);
    } else if (cid === 'inosuke') {
      const furMat = makeMat('#78350F', { roughness: 0.75 });
      addPart(torsoGroup, GEO.torus, furMat, [0, -0.09, 0], [torsoW * 1.0, torsoW * 0.85, 0.26], [Math.PI / 2, 0, 0], false, 0);
    }
    return;
  }

  if (oStyle === 'naruto_track' || oStyle === 'konoha_vest') {
    const darkMat = makeMat('#0F172A', { roughness: 0.48 });
    const zipMat = makeMat('#E2E8F0', { roughness: 0.24, metalness: 0.78 });
    if (oStyle === 'naruto_track') {
      addPart(torsoGroup, GEO.box, darkMat, [0, 0.16 * yScale, frontZ * 0.88], [torsoW * 1.45, 0.13 * yScale, 0.05], undefined, false, 0);
      addPart(torsoGroup, GEO.box, zipMat, [0, 0.05 * yScale, frontZ + 0.012], [0.022, 0.34 * yScale, 0.014], undefined, false, 0);
    } else {
      addPart(torsoGroup, GEO.box, primaryMat, [-0.11, 0.04 * yScale, frontZ + 0.012], [0.072, 0.11 * yScale, 0.024], undefined, false, 0);
      addPart(torsoGroup, GEO.box, primaryMat, [0.11, 0.04 * yScale, frontZ + 0.012], [0.072, 0.11 * yScale, 0.024], undefined, false, 0);
    }
    const spiralMat = makeMat('#EF4444', { roughness: 0.32 });
    addPart(torsoGroup, GEO.torus, spiralMat, [0, 0.08 * yScale, -frontZ - 0.01], [0.07, 0.07, 0.02], undefined, false, 0);
    return;
  }

  if (
    oStyle === 'haori_checker' ||
    oStyle === 'haori_triangle' ||
    oStyle === 'haori_flame' ||
    oStyle === 'haori_split'
  ) {
    const blackUniformMat = makeMat('#0F172A', { roughness: 0.5 });
    const goldBtnMat = makeMat('#FACC15', { roughness: 0.22, metalness: 0.8 });
    if (cid === 'nezuko') {
      const obiRed = makeMat('#DC2626', { roughness: 0.4 });
      const cordGreen = makeMat('#22C55E', { roughness: 0.42 });
      addPart(torsoGroup, GEO.box, obiRed, [0, -0.05 * yScale, frontZ + 0.01], [torsoW * 1.38, 0.14 * yScale, 0.032], undefined, false, 0);
      addPart(torsoGroup, GEO.box, cordGreen, [0, -0.05 * yScale, frontZ + 0.022], [torsoW * 1.4, 0.028, 0.02], undefined, false, 0);
    } else {
      addPart(torsoGroup, GEO.box, blackUniformMat, [0, 0.07 * yScale, frontZ * 0.94], [0.14, 0.3 * yScale, 0.04], undefined, false, 0);
      addPart(torsoGroup, GEO.facetedOrb, goldBtnMat, [0, 0.15 * yScale, frontZ + 0.014], [0.016, 0.016, 0.012], undefined, false, 0);
      addPart(torsoGroup, GEO.facetedOrb, goldBtnMat, [0, 0.05 * yScale, frontZ + 0.014], [0.016, 0.016, 0.012], undefined, false, 0);
      if (oStyle === 'haori_checker') {
        const greenBlock = makeMat('#10B981', { roughness: 0.45 });
        const blackBlock = makeMat('#0F172A', { roughness: 0.5 });
        addPart(torsoGroup, GEO.box, greenBlock, [-0.14, 0.12 * yScale, frontZ + 0.01], [0.068, 0.075, 0.02], undefined, false, 0);
        addPart(torsoGroup, GEO.box, blackBlock, [-0.14, 0.02 * yScale, frontZ + 0.01], [0.068, 0.075, 0.02], undefined, false, 0);
        addPart(torsoGroup, GEO.box, blackBlock, [0.14, 0.12 * yScale, frontZ + 0.01], [0.068, 0.075, 0.02], undefined, false, 0);
        addPart(torsoGroup, GEO.box, greenBlock, [0.14, 0.02 * yScale, frontZ + 0.01], [0.068, 0.075, 0.02], undefined, false, 0);
      } else if (oStyle === 'haori_triangle') {
        const triWhite = makeMat('#F8FAFC', { roughness: 0.38 });
        addPart(torsoGroup, GEO.octa, triWhite, [-0.14, 0.08 * yScale, frontZ + 0.012], [0.038, 0.042, 0.015], undefined, false, 0);
        addPart(torsoGroup, GEO.octa, triWhite, [0.14, 0.08 * yScale, frontZ + 0.012], [0.038, 0.042, 0.015], undefined, false, 0);
      } else if (oStyle === 'haori_split') {
        const giyuRed = makeMat('#991B1B', { roughness: 0.45 });
        addPart(torsoGroup, GEO.box, giyuRed, [-0.14, 0.06 * yScale, frontZ + 0.01], [0.072, 0.24 * yScale, 0.024], undefined, false, 0);
      }
    }
    return;
  }

  if (oStyle === 'shihakusho' || oStyle === 'captain_haori') {
    const whiteCollar = makeMat('#F8FAFC', { roughness: 0.34 });
    addPart(torsoGroup, GEO.box, whiteCollar, [-0.045, 0.14 * yScale, frontZ + 0.008], [0.042, 0.18 * yScale, 0.02], [0, 0, 0.42], false, 0);
    addPart(torsoGroup, GEO.box, whiteCollar, [0.045, 0.14 * yScale, frontZ + 0.008], [0.042, 0.18 * yScale, 0.02], [0, 0, -0.42], false, 0);
    if (cid === 'ichigo') {
      const hollowRed = makeMat('#DC2626', { roughness: 0.34 });
      addPart(torsoGroup, GEO.box, hollowRed, [0, 0.06 * yScale, frontZ + 0.014], [0.056, 0.32 * yScale, 0.018], [0, 0, 0.56], false, 0);
    }
    return;
  }

  if (oStyle === 'hero_suit') {
    const whiteMat = makeMat('#F8FAFC', { roughness: 0.28 });
    if (cid === 'saitama') {
      addPart(torsoGroup, GEO.box, whiteMat, [0, 0.06 * yScale, frontZ + 0.01], [0.028, 0.32 * yScale, 0.018], undefined, false, 0);
      const claspMat = makeMat('#0F172A', { roughness: 0.3 });
      addPart(torsoGroup, GEO.bevelDisc, claspMat, [-0.14, 0.19 * yScale, frontZ + 0.012], [0.032, 0.016, 0.032], [Math.PI / 2, 0, 0], false, 0);
      addPart(torsoGroup, GEO.bevelDisc, claspMat, [0.14, 0.19 * yScale, frontZ + 0.012], [0.032, 0.016, 0.032], [Math.PI / 2, 0, 0], false, 0);
    } else if (cid === 'allmight') {
      const redMat = makeMat('#DC2626', { roughness: 0.3 });
      addPart(torsoGroup, GEO.box, redMat, [0, 0.13 * yScale, frontZ + 0.01], [0.1, 0.16 * yScale, 0.024], [0, 0, 0.45], false, 0);
      addPart(torsoGroup, GEO.box, redMat, [0, 0.13 * yScale, frontZ + 0.01], [0.1, 0.16 * yScale, 0.024], [0, 0, -0.45], false, 0);
      addPart(torsoGroup, GEO.box, whiteMat, [-0.14, 0.02 * yScale, frontZ + 0.01], [0.055, 0.2 * yScale, 0.02], [0, 0, 0.22], false, 0);
      addPart(torsoGroup, GEO.box, whiteMat, [0.14, 0.02 * yScale, frontZ + 0.01], [0.055, 0.2 * yScale, 0.02], [0, 0, -0.22], false, 0);
    } else {
      addPart(torsoGroup, GEO.box, whiteMat, [0, 0.06 * yScale, frontZ + 0.01], [0.055, 0.3 * yScale, 0.02], undefined, false, 0);
    }
    return;
  }

  if (oStyle === 'survey_corps') {
    const leatherMat = makeMat('#78350F', { roughness: 0.56 });
    const whiteMat = makeMat('#F8FAFC', { roughness: 0.32 });
    addPart(torsoGroup, GEO.box, whiteMat, [0, 0.07 * yScale, frontZ * 0.94], [0.13, 0.28 * yScale, 0.038], undefined, false, 0);
    addPart(torsoGroup, GEO.box, leatherMat, [-0.08, 0.07 * yScale, frontZ + 0.012], [0.032, 0.32 * yScale, 0.016], [0, 0, -0.25], false, 0);
    addPart(torsoGroup, GEO.box, leatherMat, [0.08, 0.07 * yScale, frontZ + 0.012], [0.032, 0.32 * yScale, 0.016], [0, 0, 0.25], false, 0);
    return;
  }

  if (oStyle === 'suit_dark' || oStyle === 'jujutsu_uniform') {
    if (oStyle === 'suit_dark') {
      const shirtMat = makeMat('#F8FAFC', { roughness: 0.3 });
      const tieMat = makeMat(profile.trimColor || '#EF4444', { roughness: 0.34 });
      addPart(torsoGroup, GEO.octa, shirtMat, [0, 0.14 * yScale, frontZ + 0.006], [0.07, 0.12 * yScale, 0.024], undefined, false, 0);
      addPart(torsoGroup, GEO.box, tieMat, [0, 0.08 * yScale, frontZ + 0.016], [0.026, 0.18 * yScale, 0.014], undefined, false, 0);
    } else {
      const btnMat = makeMat('#FACC15', { roughness: 0.22, metalness: 0.85 });
      addPart(torsoGroup, GEO.facetedOrb, btnMat, [0.035, 0.18 * yScale, frontZ + 0.014], [0.018, 0.018, 0.012], undefined, false, 0);
    }
    return;
  }

  if (oStyle === 'sage_robe') {
    if (cid === 'sasuke') {
      addPart(torsoGroup, GEO.octa, skinMat, [0, 0.16 * yScale, frontZ + 0.006], [0.078, 0.11 * yScale, 0.028], undefined, false, 0);
      const ropeMat = makeMat('#7E22CE', { roughness: 0.45 });
      addPart(torsoGroup, GEO.torus, ropeMat, [0, -0.09, 0], [torsoW * 0.98, torsoW * 0.84, 0.24], [Math.PI / 2, 0, 0], false, 0);
    } else {
      const greenWrapMat = makeMat('#15803D', { roughness: 0.5 });
      addPart(torsoGroup, GEO.box, greenWrapMat, [0, -0.06 * yScale, frontZ + 0.008], [torsoW * 1.4, 0.13 * yScale, 0.028], undefined, false, 0);
    }
    return;
  }

  if (oStyle === 'bio_carapace') {
    const bioPlate = makeMat(profile.secondaryColor || '#7E22CE', {
      roughness: 0.2,
      metalness: 0.3,
      clearcoat: 0.55,
    });
    addPart(torsoGroup, GEO.bevelDisc, bioPlate, [0, 0.11 * yScale, frontZ + 0.012], [0.082, 0.024, 0.072], [Math.PI / 2, 0, 0], false, 0);
    if (cid === 'cell') {
      const spotMat = makeMat('#064E3B', { roughness: 0.4 });
      addPart(torsoGroup, GEO.facetedOrb, spotMat, [-0.14, 0.14 * yScale, frontZ + 0.01], [0.024, 0.024, 0.015], undefined, false, 0);
      addPart(torsoGroup, GEO.facetedOrb, spotMat, [0.14, 0.14 * yScale, frontZ + 0.01], [0.024, 0.024, 0.015], undefined, false, 0);
    }
    return;
  }

  addPart(torsoGroup, GEO.box, trimGlowMat, [0, 0.15 * yScale, frontZ + 0.008], [0.03, 0.14 * yScale, 0.014], undefined, false, 0);
}

let activeOutlineMaterial: THREE.MeshBasicMaterial | null = null;

function makeMat(
  colorHex: string | number,
  opts?: {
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
): THREE.MeshStandardMaterial {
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

  const metal = opts?.metalness ?? 0.06;
  const rough = opts?.roughness ?? 0.5;
  const envInt = opts?.envMapIntensity ?? (metal >= 0.5 ? 0.62 : 0.24);

  if ((opts?.clearcoat ?? 0) > 0) {
    return new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: rough,
      metalness: metal,
      clearcoat: opts?.clearcoat ?? 0.45,
      clearcoatRoughness: opts?.clearcoatRoughness ?? 0.24,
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
  stageIndex = 0
): void {
  const baseColor = new THREE.Color(profile.hairColor || '#0B0F1A');
  const baseHsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(baseHsl);
  const isDarkHair = baseHsl.l < 0.16;

  const vividHair = isDarkHair
    ? '#111827'
    : boostAnimeHex(profile.hairColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.72 });
  const vividSecHair = profile.hairSecondaryColor
    ? boostAnimeHex(profile.hairSecondaryColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.72 })
    : isDarkHair
    ? '#263452'
    : vividHair;

  const glowBoost = isDarkHair
    ? 0.1
    : stageIndex > 0
    ? 0.08 + Math.min(0.06, stageIndex * 0.015)
    : 0.04;
  const hairMat = makeMat(vividHair, {
    roughness: isDarkHair ? 0.3 : 0.24,
    metalness: 0.08,
    clearcoat: isDarkHair ? 0.42 : 0.46,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.46,
    emissive: isDarkHair ? '#1E293B' : vividHair,
    emissiveIntensity: glowBoost,
  });
  const secHairMat =
    profile.hairSecondaryColor || isDarkHair
      ? makeMat(isDarkHair && !profile.hairSecondaryColor ? '#1E293B' : vividSecHair, {
          roughness: 0.28,
          metalness: 0.08,
          clearcoat: 0.4,
          clearcoatRoughness: 0.2,
          envMapIntensity: 0.42,
          emissive: isDarkHair && !profile.hairSecondaryColor ? '#334155' : vividSecHair,
          emissiveIntensity: Math.max(0.08, glowBoost),
        })
      : hairMat;

  const style = profile.hairStyle;
  if (style === 'bald') return;

  // Sculpted volumetric 3D hair cluster grouped directly onto headGroup (curved ribbon-blade anime locks, zero round-ball caps or straight pegs)
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  if (style === 'freezer_dome') {
    const domeMat = makeMat(profile.hairColor, { roughness: 0.16, metalness: 0.38, clearcoat: 0.7 });
    addPart(hairGroup, GEO.hairCap, domeMat, [0, 0.01, -0.01], [0.95, 0.86, 0.94], undefined, true, 0);
    addPart(hairGroup, GEO.ear, domeMat, [-0.435, -0.02, 0.0], [1.1, 1.1, 1.1], [0, Math.PI / 2, 0], true, 0);
    addPart(hairGroup, GEO.ear, domeMat, [0.435, -0.02, 0.0], [1.1, 1.1, 1.1], [0, -Math.PI / 2, 0], true, 0);
    return;
  }

  if (style === 'cell_crown') {
    const blackCap = makeMat('#1E293B', { roughness: 0.24, metalness: 0.38, clearcoat: 0.55 });
    addPart(hairGroup, GEO.hairCap, blackCap, [0, 0.01, 0], [0.98, 0.9, 0.98], undefined, true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [-0.14, 0.22, -0.02], [-1.05, 1.05, 1.05], [-0.12, 0, 0.38], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [0.14, 0.22, -0.02], [1.05, 1.05, 1.05], [-0.12, 0, -0.38], true, 0);
    return;
  }

  if (style === 'buu_tentacle') {
    addPart(hairGroup, GEO.lockTwinLush, hairMat, [0, 0.3, -0.02], [1.05, 1.15, 1.05], [-0.28, 0, 0], true, 0);
    return;
  }

  if (style === 'cloud_nika') {
    const cloudMat = makeMat('#F8FAFC', {
      roughness: 0.34,
      emissive: '#E0F2FE',
      emissiveIntensity: 0.34,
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
    return;
  }

  if (style === 'split_half') {
    addPart(hairGroup, GEO.hairCap, hairMat, [-0.04, 0.01, -0.01], [0.92, 0.96, 0.96], undefined, true, 0);
    addPart(hairGroup, GEO.hairCap, secHairMat, [0.04, 0.01, -0.01], [0.92, 0.96, 0.96], undefined, true, 0);
    // Clean split front curtain bangs + cheek framing locks + layered nape strands
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.08, 0.2, 0.24], [-1.05, 1.08, 1.02], [0.12, -0.14, 0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.21, 0.18, 0.21], [0.95, 0.98, 0.95], [0.08, 0.18, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.08, 0.2, 0.24], [1.05, 1.08, 1.02], [0.12, 0.14, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.21, 0.18, 0.21], [-0.95, 0.98, 0.95], [0.08, -0.18, -0.12], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.36, 0.04, 0.08], [-1.05, 1.05, 1.0], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.36, 0.04, 0.08], [1.05, 1.05, 1.0], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [-0.15, 0.06, -0.28], [-1.0, 0.95, 1.0], [-0.1, 0, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0.15, 0.06, -0.28], [1.0, 0.95, 1.0], [-0.1, 0, -0.12], true, 0);
    return;
  }

  // Sculpted non-spherical hair helmet cap framing temples & upper hairline
  addPart(hairGroup, GEO.hairCap, hairMat, [0, 0.01, -0.01], [1.0, 1.0, 1.0], undefined, true, 0);

  if (style === 'vegeta_flame') {
    if (profile.charId === 'allmight') {
      // Unmistakable twin towering golden V-antennas arching boldly upward & forward
      addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [-0.11, 0.2, 0.2], [0.85, 1.1, 0.9], [0.42, -0.16, 0.3], true, 0);
      addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0.11, 0.2, 0.2], [-0.85, 1.1, 0.9], [0.42, 0.16, -0.3], true, 0);
      addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [-0.22, 0.16, -0.06], [-0.95, 0.95, 0.92], [-0.22, 0, 0.5], true, 0);
      addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [0.22, 0.16, -0.06], [0.95, 0.95, 0.92], [-0.22, 0, -0.5], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.04, 0.08], [-0.9, 0.85, 0.9], [0, 0, 0.1], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.04, 0.08], [0.9, 0.85, 0.9], [0, 0, -0.1], true, 0);
    } else {
      // Vegeta's towering multi-tiered flame crown + sharp M-hairline drop + cheek sideburns
      addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0, 0.2, -0.04], [1.32, 1.18, 1.18], [-0.14, 0, 0], true, 0);
      addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [-0.15, 0.22, -0.04], [-1.02, 1.06, 0.96], [-0.1, 0, 0.26], true, 0);
      addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [0.15, 0.22, -0.04], [1.02, 1.06, 0.96], [-0.1, 0, -0.26], true, 0);
      addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.23, 0.12, -0.1], [-0.94, 0.92, 0.9], [-0.35, 0, 0.45], true, 0);
      addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.23, 0.12, -0.1], [0.94, 0.92, 0.9], [-0.35, 0, -0.45], true, 0);
      addPart(hairGroup, GEO.lockBangArch, hairMat, [0, 0.22, 0.24], [0.85, 0.72, 0.88], [0.06, 0, 0], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.36, 0.06, 0.06], [-0.88, 0.82, 0.88], [0, 0, 0.08], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.36, 0.06, 0.06], [0.88, 0.82, 0.88], [0, 0, -0.08], true, 0);
      addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.12, -0.28], [1.1, 0.72, 0.96], [-0.32, 0, 0], true, 0);
    }
  } else if (style === 'spiky_saiyan') {
    // Base Goku's unmistakable asymmetric 4-left / 3-right outward curved Dragon Ball wing spikes + tall rear crest + arched bangs leaving fierce eyes crystal clear
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [-0.15, 0.29, -0.02], [-1.06, 1.1, 1.0], [-0.14, 0.06, 0.42], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [-0.25, 0.18, -0.04], [-1.24, 1.2, 1.06], [-0.08, 0.08, 0.08], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [-0.27, 0.06, -0.05], [-1.14, 1.12, 1.02], [-0.04, 0.1, -0.22], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, secHairMat, [-0.25, -0.05, -0.09], [-0.96, 0.96, 0.96], [-0.08, 0.14, -0.48], true, 0);

    addPart(hairGroup, GEO.lockGokuWing, hairMat, [0.16, 0.28, -0.02], [1.08, 1.12, 1.02], [-0.14, -0.06, -0.4], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [0.26, 0.14, -0.04], [1.24, 1.2, 1.06], [-0.06, -0.1, 0.04], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, secHairMat, [0.25, 0.01, -0.08], [1.04, 1.0, 0.98], [-0.08, -0.12, 0.34], true, 0);

    // Tall back crown spines
    addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0.0, 0.25, -0.08], [1.06, 1.04, 1.02], [-0.42, 0, 0.04], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.16, 0.15, -0.26], [-1.04, 0.98, 0.98], [-0.72, -0.2, 0.42], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.16, 0.15, -0.26], [1.04, 0.98, 0.98], [-0.72, 0.2, -0.42], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.28], [1.12, 0.86, 0.98], [-0.36, 0, 0], true, 0);

    // Curved Goku 3 forehead bangs framing upper brow without occluding eyes + cheek sideburns
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.17, 0.25, 0.22], [0.96, 0.88, 0.96], [0.06, 0.14, 0.22], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.0, 0.265, 0.245], [0.98, 0.92, 0.98], [0.08, -0.02, -0.04], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.16, 0.25, 0.22], [-0.94, 0.86, 0.96], [0.06, -0.14, -0.2], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.05, 0.08], [-0.9, 0.84, 0.9], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.05, 0.08], [0.9, 0.84, 0.9], [0.04, 0, -0.08], true, 0);
  } else if (style === 'spiky_ssj') {
    // Upward-blazing Super Saiyan / God / Blue / UI crown spikes + sculpted parted forehead bangs
    addPart(hairGroup, GEO.lockFlameUp, hairMat, [0, 0.24, -0.02], [1.14, 1.18, 1.08], [-0.14, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [-0.14, 0.23, -0.03], [-1.08, 1.16, 1.02], [-0.12, 0.06, 0.3], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [0.14, 0.23, -0.03], [1.08, 1.16, 1.02], [-0.12, -0.06, -0.3], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.22, 0.15, -0.08], [-1.04, 1.04, 0.96], [-0.22, 0.1, 0.62], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.22, 0.15, -0.08], [1.04, 1.04, 0.96], [-0.22, -0.1, -0.62], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.16, 0.14, -0.25], [-0.98, 0.96, 0.96], [-0.64, -0.16, 0.36], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.16, 0.14, -0.25], [0.98, 0.96, 0.96], [-0.64, 0.16, -0.36], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.12, 0.21, 0.24], [-1.02, 1.06, 0.98], [0.08, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.12, 0.21, 0.24], [1.02, 1.06, 0.98], [0.08, -0.12, -0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.0, 0.22, 0.25], [0.92, 0.96, 0.95], [0.06, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.05, 0.08], [-0.9, 0.86, 0.9], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.05, 0.08], [0.9, 0.86, 0.9], [0.04, 0, -0.08], true, 0);
  } else if (style === 'spiky_naruto') {
    const spikeRing = [-0.24, -0.12, 0.0, 0.12, 0.24];
    for (let i = 0; i < spikeRing.length; i += 1) {
      const x = spikeRing[i];
      const mat = i % 2 === 1 ? secHairMat : hairMat;
      addPart(
        hairGroup,
        GEO.lockSaiyanBroad,
        mat,
        [x * 0.78, 0.2 + (1 - Math.abs(x) * 1.3) * 0.08, -0.04],
        [x < 0 ? -0.9 : 0.9, 0.84 + (i % 2) * 0.14, 0.9],
        [-0.22, 0, -x * 1.85],
        true,
        0
      );
    }
    for (const rx of [-0.18, 0, 0.18]) {
      addPart(hairGroup, GEO.lockBackLayer, hairMat, [rx, 0.12, -0.26], [rx < 0 ? -0.9 : 0.9, 0.78, 0.9], [-0.42, 0, -rx * 1.1], true, 0);
    }
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.18, 0.2, 0.22], [0.92, 0.88, 0.92], [0.06, 0.15, 0.2], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [-0.03, 0.21, 0.24], [0.95, 0.96, 0.95], [0.08, 0, 0.04], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.13, 0.2, 0.23], [-0.95, 0.92, 0.92], [0.06, -0.15, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.04, 0.08], [-0.92, 0.88, 0.92], [0.04, 0, 0.1], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.04, 0.08], [0.92, 0.88, 0.92], [0.04, 0, -0.1], true, 0);
  } else if (style === 'ichigo_spiky') {
    // Ichigo's sharper, forward-angled wild orange/hollow-white anime hair blades
    for (let i = -2; i <= 2; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSpikeOut,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.095, 0.21, -0.02],
        [i < 0 ? -0.84 : 0.84, 0.88 + (2 - Math.abs(i)) * 0.08, 0.84],
        [0.06, -i * 0.12, -i * 0.45 - 0.18],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.11, 0.2, 0.24], [-1.02, 1.06, 0.98], [0.1, 0.12, 0.18], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.1, 0.2, 0.24], [0.96, 1.02, 0.96], [0.08, -0.14, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.05, 0.09], [-0.96, 0.94, 0.94], [0.04, 0, 0.1], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.05, 0.09], [0.96, 0.94, 0.94], [0.04, 0, -0.1], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.1, -0.28], [1.1, 0.82, 0.96], [-0.28, 0, 0], true, 0);
  } else if (style === 'megumi_urchin') {
    // Radial sea-urchin anime quills bursting outward in every direction (Megumi, Yuji, Sanemi, Kirishima)
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI * 2) / 8 + 0.18;
      const mat = i % 2 === 0 ? hairMat : secHairMat;
      addPart(
        hairGroup,
        GEO.lockSpikeOut,
        mat,
        [Math.cos(ang) * 0.18, 0.18, Math.sin(ang) * 0.18 - 0.02],
        [Math.cos(ang) < 0 ? -0.9 : 0.9, 0.92, 0.88],
        [Math.sin(ang) * 0.52, 0, -Math.cos(ang) * 0.72],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0, 0.24, -0.02], [0.95, 0.86, 0.95], [-0.08, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.2, 0.24], [0.95, 1.0, 0.95], [0.06, 0.14, 0.18], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.14, 0.2, 0.24], [-0.95, 1.0, 0.95], [0.06, -0.14, -0.18], true, 0);
  } else if (style === 'broly_wild') {
    // Wild voluminous Broly Saiyan mane + sweeping horned crown + layered back locks
    addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0, 0.26, -0.02], [1.34, 1.24, 1.2], [-0.18, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [-0.2, 0.2, -0.04], [-1.22, 1.18, 1.1], [-0.12, 0.1, 0.68], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [0.2, 0.2, -0.04], [1.22, 1.18, 1.1], [-0.12, -0.1, -0.68], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.26, 0.04, -0.12], [-1.14, 1.08, 1.02], [-0.2, 0.14, 1.12], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.26, 0.04, -0.12], [1.14, 1.08, 1.02], [-0.2, -0.14, -1.12], true, 0);
    addPart(hairGroup, GEO.lockBackFlow, hairMat, [-0.14, 0.08, -0.29], [-1.08, 1.14, 1.04], [-0.18, 0, 0.18], true, 0);
    addPart(hairGroup, GEO.lockBackFlow, secHairMat, [0.14, 0.08, -0.29], [1.08, 1.14, 1.04], [-0.18, 0, -0.18], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.02, 0.22, 0.25], [1.08, 1.12, 1.02], [0.08, -0.05, -0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [-0.36, 0.04, 0.09], [-1.02, 1.04, 1.0], [0.06, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [0.36, 0.04, 0.09], [1.02, 1.04, 1.0], [0.06, 0, -0.08], true, 0);
  } else if (style === 'killua_fluffy') {
    // Killua / Toshiro fluffy layered swooping bangs & flared tousled crown
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockBangSweep, i % 2 === 0 ? hairMat : secHairMat, [i * 0.1, 0.2, 0.23], [i < 0 ? -0.96 : 0.96, 1.02, 0.96], [0.08, -i * 0.1, -i * 0.14], true, 0);
    }
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [-0.2, 0.2, -0.04], [-0.88, 0.84, 0.88], [-0.14, 0, 0.36], true, 0);
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [0.2, 0.2, -0.04], [0.88, 0.84, 0.88], [-0.14, 0, -0.36], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [-0.36, 0.06, 0.07], [-0.98, 0.92, 0.96], [0.06, 0, 0.14], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [0.36, 0.06, 0.07], [0.98, 0.92, 0.96], [0.06, 0, -0.14], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.29], [1.14, 0.78, 0.98], [-0.26, 0, 0], true, 0);
  } else if (style === 'rengoku_flame') {
    // Rengoku / Endeavor golden lion-mane curtain with crimson flame tips
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockSaiyanMain, i === 0 ? hairMat : secHairMat, [i * 0.11, 0.21, -0.06], [i < 0 ? -0.96 : 0.96, 1.02, 0.96], [-0.28, 0, -i * 0.28], true, 0);
    }
    addPart(hairGroup, GEO.lockBackFlow, secHairMat, [-0.16, 0.08, -0.28], [-1.06, 1.12, 1.02], [-0.08, 0, 0.22], true, 0);
    addPart(hairGroup, GEO.lockBackFlow, secHairMat, [0.16, 0.08, -0.28], [1.06, 1.12, 1.02], [-0.08, 0, -0.22], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [-0.36, 0.04, 0.09], [-1.04, 1.16, 1.0], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [0.36, 0.04, 0.09], [1.04, 1.16, 1.0], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.21, 0.24], [0.96, 1.0, 0.96], [0.06, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.14, 0.21, 0.24], [-0.96, 1.0, 0.96], [0.06, -0.12, -0.16], true, 0);
  } else if (style === 'hisoka_slick') {
    // Hisoka tall swept-back pompadour wave + sharp temple frame
    addPart(hairGroup, GEO.lockFlameUp, hairMat, [0, 0.22, -0.04], [1.04, 1.02, 1.04], [-0.62, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.16, 0.2, -0.14], [-0.9, 0.92, 0.92], [-0.68, 0, 0.3], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.16, 0.2, -0.14], [0.9, 0.92, 0.92], [-0.68, 0, -0.3], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.06, 0.07], [-0.88, 0.78, 0.88], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.06, 0.07], [0.88, 0.78, 0.88], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.14, 0.22, 0.23], [-0.72, 0.72, 0.78], [0.06, -0.1, -0.16], true, 0);
  } else if (style === 'garou_horns') {
    // Garou iconic twin outward flared wolf-horn hair wings
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [-0.18, 0.2, -0.02], [-1.18, 1.12, 1.06], [-0.08, 0, 0.2], true, 0);
    addPart(hairGroup, GEO.lockSweepUp, hairMat, [0.18, 0.2, -0.02], [1.18, 1.12, 1.06], [-0.08, 0, -0.2], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.22, 0.14, -0.16], [-0.95, 0.9, 0.92], [-0.35, 0, 0.56], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.22, 0.14, -0.16], [0.95, 0.9, 0.92], [-0.35, 0, -0.56], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.1, 0.2, 0.23], [-0.96, 1.02, 0.94], [0.08, -0.12, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.1, 0.2, 0.23], [0.96, 1.02, 0.94], [0.08, 0.12, -0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.28], [1.1, 0.78, 0.96], [-0.34, 0, 0], true, 0);
  } else if (style === 'trunks_parted') {
    // Trunks / Uryu sharp center-parted sleek curtain bangs + clean nape undercut
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.1, 0.2, 0.24], [-1.12, 1.14, 1.02], [0.1, -0.14, 0.1], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.1, 0.2, 0.24], [1.12, 1.14, 1.02], [0.1, 0.14, -0.1], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [-0.35, 0.05, 0.08], [-1.0, 1.02, 0.98], [0.08, 0, 0.06], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, secHairMat, [0.35, 0.05, 0.08], [1.0, 1.02, 0.98], [0.08, 0, -0.06], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.08, -0.28], [1.16, 0.76, 0.96], [-0.1, 0, 0], true, 0);
  } else if (style === 'mitsuri_braids') {
    // Mitsuri Sakura-pink crown + 3 lush pink/lime-green twin+back braids
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.2, 0.23], [0.98, 0.98, 0.96], [0.06, 0.1, 0.14], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.14, 0.2, 0.23], [-0.98, 0.98, 0.96], [0.06, -0.1, -0.14], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [-0.36, 0.05, 0.08], [-1.02, 1.12, 1.0], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideDrape, hairMat, [0.36, 0.05, 0.08], [1.02, 1.12, 1.0], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [-0.35, -0.08, 0.06], [-0.88, 1.12, 0.88], [0.22, 0.16, 0.2], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [0.35, -0.08, 0.06], [0.88, 1.12, 0.88], [0.22, -0.16, -0.2], true, 0);
    addPart(hairGroup, GEO.lockPonytail, secHairMat, [0, 0.1, -0.32], [1.06, 1.18, 1.06], [-0.1, 0, 0], true, 0);
  } else if (style === 'gohan_beast_hair') {
    // Gohan SSJ2 / Beast towering vertical crown spikes + single sharp forehead bang lock
    addPart(hairGroup, GEO.lockFlameUp, hairMat, [0, 0.26, -0.02], [1.2, 1.38, 1.14], [-0.14, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [-0.16, 0.24, -0.04], [-1.08, 1.24, 1.02], [-0.14, 0, 0.34], true, 0);
    addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [0.16, 0.24, -0.04], [1.08, 1.24, 1.02], [-0.14, 0, -0.34], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.22, 0.14, -0.14], [-0.96, 1.02, 0.94], [-0.36, 0, 0.56], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.22, 0.14, -0.14], [0.96, 1.02, 0.94], [-0.36, 0, -0.56], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.02, 0.21, 0.25], [1.04, 1.22, 1.02], [0.12, -0.06, -0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.05, 0.08], [-0.9, 0.9, 0.9], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.05, 0.08], [0.9, 0.9, 0.9], [0.04, 0, -0.08], true, 0);
  } else if (style === 'luffy_bangs') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockBangArch, hairMat, [i * 0.105, 0.19, 0.23], [i < 0 ? 0.92 : -0.92, 0.96, 0.92], [0.06, -i * 0.08, -i * 0.16], true, 0);
    }
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.36, 0.04, 0.06], [-0.92, 0.84, 0.92], [0, 0, 0.14], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.36, 0.04, 0.06], [0.92, 0.84, 0.92], [0, 0, -0.14], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [-0.12, 0.04, -0.29], [-0.96, 0.68, 0.92], [-0.18, 0, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0.12, 0.04, -0.29], [0.96, 0.68, 0.92], [-0.18, 0, -0.12], true, 0);
  } else if (style === 'sasuke_duckbutt') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSaiyanBroad,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.1, 0.14 - Math.abs(i) * 0.03, -0.25],
        [i < 0 ? -0.98 : 0.98, 0.96, 0.96],
        [-0.95, 0, -i * 0.44],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.34, 0.05, 0.11], [-1.06, 1.12, 1.02], [0.1, 0, 0.06], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.34, 0.05, 0.11], [1.06, 1.12, 1.02], [0.1, 0, -0.06], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.08, 0.2, 0.24], [-0.98, 1.04, 0.96], [0.08, 0.1, 0.12], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.1, 0.2, 0.24], [0.94, 0.96, 0.96], [0.08, -0.12, -0.14], true, 0);
  } else if (style === 'gojo_tall') {
    for (let i = -3; i <= 3; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSaiyanFlame,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.08, 0.2 + (3 - Math.abs(i)) * 0.03, -0.02],
        [i < 0 ? -0.82 : 0.82, 0.82, 0.82],
        [-0.14, 0, -i * 0.24],
        true,
        0
      );
    }
    for (const rx of [-0.16, 0, 0.16]) {
      addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [rx, 0.16, -0.24], [rx < 0 ? -0.86 : 0.86, 0.84, 0.86], [-0.62, 0, -rx * 1.1], true, 0);
    }
    if (profile.headgear === 'none') {
      addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.14, 0.21, 0.24], [-0.94, 1.02, 0.92], [0.06, 0.14, 0.14], true, 0);
      addPart(hairGroup, GEO.lockBangArch, hairMat, [0.06, 0.22, 0.25], [0.92, 1.04, 0.92], [0.06, -0.08, -0.12], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.04, 0.08], [-0.9, 0.88, 0.9], [0, 0, 0.08], true, 0);
      addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.04, 0.08], [0.9, 0.88, 0.9], [0, 0, -0.08], true, 0);
    }
  } else if (style === 'jinwoo_monarch' || style === 'levi_undercut') {
    // Sleek layered curtain/comma bangs + undercut side sweeps + textured back layers
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [-0.09, 0.2, 0.24], [-1.06, 1.06, 1.0], [0.08, -0.12, 0.1], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.09, 0.2, 0.24], [1.06, 1.06, 1.0], [0.08, 0.12, -0.1], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.21, 0.18, 0.2], [0.92, 0.92, 0.92], [0.06, 0.18, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.21, 0.18, 0.2], [-0.92, 0.92, 0.92], [0.06, -0.18, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.05, 0.08], [-0.96, 0.92, 0.96], [0.06, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.05, 0.08], [0.96, 0.92, 0.96], [0.06, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.08, -0.28], [1.18, 0.7, 0.96], [-0.12, 0, 0], true, 0);
  } else if (style === 'deku_curls') {
    // Sculpted layered wild forest-green curly tufts (zero spherical balls)
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      addPart(
        hairGroup,
        GEO.lockSpikeOut,
        i % 2 === 1 ? secHairMat : hairMat,
        [Math.cos(ang) * 0.17, 0.21, Math.sin(ang) * 0.16 - 0.02],
        [Math.cos(ang) < 0 ? -0.92 : 0.92, 0.82, 0.88],
        [Math.sin(ang) * 0.42, 0, -Math.cos(ang) * 0.62],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.15, 0.22, 0.23], [0.96, 0.92, 0.92], [0.04, 0.16, 0.22], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.02, 0.23, 0.24], [0.9, 0.88, 0.9], [0.04, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.16, 0.22, 0.23], [-0.96, 0.92, 0.92], [0.04, -0.16, -0.22], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.36, 0.05, 0.08], [-0.95, 0.9, 0.92], [0.04, 0, 0.12], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.36, 0.05, 0.08], [0.95, 0.9, 0.92], [0.04, 0, -0.12], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0, 0.08, -0.29], [1.14, 0.8, 0.98], [-0.24, 0, 0], true, 0);
  } else if (style === 'tanjiro_swept') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockSaiyanBroad, i % 2 === 0 ? hairMat : secHairMat, [i * 0.1, 0.19, -0.08], [i < 0 ? -0.96 : 0.96, 0.92, 0.94], [-0.48, 0, -i * 0.42], true, 0);
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.13, 0.22, 0.23], [0.94, 0.92, 0.92], [0.05, -0.12, -0.18], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.34, 0.06, 0.06], [-0.92, 0.84, 0.9], [0, 0, 0.1], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.34, 0.06, 0.06], [0.92, 0.84, 0.9], [0, 0, -0.1], true, 0);
  } else if (style === 'tall_gon') {
    addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0, 0.22, -0.02], [1.18, 1.32, 1.12], [-0.08, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [-0.14, 0.18, 0.02], [-0.92, 1.0, 0.92], [0.06, 0, 0.4], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [0.14, 0.18, 0.02], [0.92, 1.0, 0.92], [0.06, 0, -0.4], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.1, 0.21, 0.23], [0.88, 0.84, 0.88], [0.04, 0.1, 0.15], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.1, 0.21, 0.23], [-0.88, 0.84, 0.88], [0.04, -0.1, -0.15], true, 0);
  } else if (style === 'madara_mane' || style === 'long_wild') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(
        hairGroup,
        GEO.lockSaiyanBroad,
        i === 0 ? secHairMat : hairMat,
        [i * 0.14, 0.12, -0.26],
        [i < 0 ? -1.12 : 1.12, 1.12, 1.08],
        [-1.25, 0, -i * 0.24],
        true,
        0
      );
      addPart(
        hairGroup,
        GEO.lockBackLayer,
        i % 2 === 0 ? hairMat : secHairMat,
        [i * 0.13, 0.08, -0.28],
        [i < 0 ? -1.04 : 1.04, 1.12, 1.0],
        [-0.08, 0, -i * 0.16],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.35, 0.04, 0.09], [-1.06, 1.15, 1.04], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.35, 0.04, 0.09], [1.06, 1.15, 1.04], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.13, 0.22, 0.24], [-1.0, 1.02, 0.96], [0.06, 0.12, 0.18], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.13, 0.22, 0.24], [1.0, 1.02, 0.96], [0.06, -0.12, -0.18], true, 0);
    if (profile.charId === 'nezuko') {
      const bowMat = makeMat('#F472B6', { roughness: 0.34, emissive: '#EC4899', emissiveIntensity: 0.24 });
      addPart(hairGroup, GEO.octa, bowMat, [-0.24, 0.28, 0.16], [0.08, 0.06, 0.05], [0.2, 0.2, 0.3], false);
    }
  } else if (style === 'kakashi_slant' || style === 'blindfold') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockSaiyanMain, hairMat, [i * 0.085, 0.22, -0.04], [0.95, 0.96, 0.94], [-0.16, 0, -0.42 - i * 0.22], true, 0);
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.1, 0.21, 0.23], [0.94, 0.98, 0.92], [0.06, -0.1, -0.16], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0.04, 0.08, -0.28], [1.06, 0.78, 0.95], [-0.18, 0, -0.18], true, 0);
  } else if (style === 'twintails') {
    const tieMat = makeMat(profile.trimColor || '#FACC15', { roughness: 0.25, metalness: 0.65 });
    addPart(hairGroup, GEO.torus, tieMat, [-0.36, 0.14, -0.08], [0.09, 0.09, 0.08], [0.2, 0.4, 0.3], true, 0);
    addPart(hairGroup, GEO.torus, tieMat, [0.36, 0.14, -0.08], [0.09, 0.09, 0.08], [0.2, -0.4, -0.3], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [-0.36, 0.14, -0.08], [-1.05, 1.05, 1.05], [0.12, 0.18, 0.34], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [0.36, 0.14, -0.08], [1.05, 1.05, 1.05], [0.12, -0.18, -0.34], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.22, 0.23], [0.95, 0.94, 0.95], [0.04, 0.1, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.14, 0.22, 0.23], [-0.95, 0.94, 0.95], [0.04, -0.1, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.04, 0.08], [-0.92, 0.92, 0.92], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.04, 0.08], [0.92, 0.92, 0.92], [0.04, 0, -0.08], true, 0);
  } else if (style === 'ponytail') {
    const tieMat = makeMat(profile.trimColor || '#EF4444', { roughness: 0.28, metalness: 0.5 });
    addPart(hairGroup, GEO.torus, tieMat, [0, 0.18, -0.33], [0.1, 0.1, 0.08], [Math.PI / 2 - 0.2, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, secHairMat, [0, 0.18, -0.34], [1.14, 1.15, 1.14], [-0.12, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.05, 0.09], [-0.96, 0.98, 0.94], [0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.05, 0.09], [0.96, 0.98, 0.94], [0.08, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.11, 0.22, 0.23], [-0.92, 0.92, 0.92], [0.04, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.11, 0.22, 0.23], [0.92, 0.92, 0.92], [0.04, -0.12, -0.16], true, 0);
  } else if (style === 'topknot') {
    const tieMat = makeMat(profile.trimColor || '#FACC15', { roughness: 0.3, metalness: 0.55 });
    addPart(hairGroup, GEO.torus, tieMat, [0, 0.4, -0.09], [0.09, 0.09, 0.07], [Math.PI / 2, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, hairMat, [0, 0.41, -0.09], [0.85, 0.72, 0.85], [-0.35, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockTwinLush, hairMat, [0, 0.45, -0.12], [0.76, 0.72, 0.76], [0.32, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.04, 0.08], [-0.88, 0.84, 0.88], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.04, 0.08], [0.88, 0.84, 0.88], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.1, 0.22, 0.23], [-0.86, 0.88, 0.88], [0.04, 0.12, 0.14], true, 0);
  } else if (style === 'pompadour') {
    addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0, 0.22, 0.12], [1.18, 0.84, 1.15], [0.98, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.04, 0.06], [-0.9, 0.84, 0.9], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.04, 0.06], [0.9, 0.84, 0.9], [0, 0, -0.08], true, 0);
  } else if (style === 'afro') {
    // Textured layered curly crown (zero giant sphere ball)
    addPart(hairGroup, GEO.hairCap, hairMat, [0, 0.06, -0.02], [1.14, 1.08, 1.12], undefined, true, 0);
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2;
      addPart(hairGroup, GEO.lockSideCurl, i % 2 === 0 ? hairMat : secHairMat, [Math.cos(ang) * 0.3, 0.22, Math.sin(ang) * 0.28 - 0.04], [Math.cos(ang) < 0 ? -1.04 : 1.04, 0.92, 1.04], [Math.sin(ang) * 0.22, ang, -Math.cos(ang) * 0.22], true, 0);
    }
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.13, 0.24, 0.24], [0.98, 0.72, 0.96], [0.06, 0.1, 0.14], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.13, 0.24, 0.24], [-0.98, 0.72, 0.96], [0.06, -0.1, -0.14], true, 0);
  } else if (style === 'bowl_cut') {
    // Glossy sculpted 3D anime bowl cut (Rock Lee / Might Guy): smooth dome helmet + straight horizontal bangs
    const bowlGlossMat = makeMat(profile.hairColor || '#0F172A', {
      roughness: 0.18,
      metalness: 0.14,
      clearcoat: 0.58,
      clearcoatRoughness: 0.16,
      emissive: profile.hairColor || '#0F172A',
      emissiveIntensity: 0.06,
    });
    addPart(hairGroup, GEO.bowlCrown, bowlGlossMat, [0, 0.03, -0.015], [0.97, 1.0, 0.98], undefined, true, 0);
    for (let i = -2; i <= 2; i += 1) {
      const ang = i * 0.25;
      addPart(
        hairGroup,
        GEO.bowlBangPlate,
        bowlGlossMat,
        [Math.sin(ang) * 0.325, 0.195, Math.cos(ang) * 0.34 - 0.01],
        [0.92, 0.95, 1.0],
        [-0.14, ang, 0],
        true,
        0
      );
    }
    addPart(hairGroup, GEO.bowlBangPlate, bowlGlossMat, [-0.36, 0.11, 0.07], [0.8, 0.95, 0.95], [0, -Math.PI * 0.44, 0.04], true, 0);
    addPart(hairGroup, GEO.bowlBangPlate, bowlGlossMat, [0.36, 0.11, 0.07], [0.8, 0.95, 0.95], [0, Math.PI * 0.44, -0.04], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, bowlGlossMat, [0, 0.09, -0.27], [1.08, 0.55, 0.92], [-0.08, 0, 0], true, 0);
  } else if (style === 'bob_cut') {
    // Sleek sculpted curved bob shell + layered front bangs hugging jawline
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.35, 0.06, 0.04], [-1.14, 0.98, 1.12], [0.04, 0, 0.04], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.35, 0.06, 0.04], [1.14, 0.98, 1.12], [0.04, 0, -0.04], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.14, 0.23, 0.22], [1.08, 0.72, 0.96], [0.04, 0.08, 0.06], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.0, 0.24, 0.23], [1.08, 0.72, 0.96], [0.04, 0, 0], true, 0);
    addPart(hairGroup, GEO.lockBangArch, secHairMat, [0.14, 0.23, 0.22], [-1.08, 0.72, 0.96], [0.04, -0.08, -0.06], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [-0.14, 0.08, -0.28], [-1.1, 0.7, 0.98], [-0.08, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, secHairMat, [0.14, 0.08, -0.28], [1.1, 0.7, 0.98], [-0.08, 0, -0.08], true, 0);
  } else if (style === 'sanji_swoop') {
    // Iconic golden swept bang draping diagonally across one eye
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [0.1, 0.22, 0.24], [1.26, 1.12, 1.04], [0.06, -0.14, -0.24], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.15, 0.22, 0.23], [0.95, 0.84, 0.94], [0.04, 0.14, 0.18], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.04, 0.08], [-0.94, 0.92, 0.92], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.28], [1.14, 0.68, 0.96], [-0.12, 0, 0], true, 0);
  } else if (style === 'moss_crop') {
    for (let i = -2; i <= 2; i += 1) {
      addPart(hairGroup, GEO.lockBangArch, hairMat, [i * 0.105, 0.22, 0.22], [0.84, 0.62, 0.86], [0.04, -i * 0.08, -i * 0.14], true, 0);
    }
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.35, 0.06, 0.06], [-0.88, 0.76, 0.88], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.35, 0.06, 0.06], [0.88, 0.76, 0.88], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.28], [1.08, 0.66, 0.92], [-0.12, 0, 0], true, 0);
  } else {
    // Rich layered short anime cut (never bare)
    for (let i = -1; i <= 1; i += 1) {
      addPart(hairGroup, GEO.lockSpikeOut, i === 0 ? secHairMat : hairMat, [i * 0.12, 0.21, -0.04], [i < 0 ? -0.82 : 0.82, 0.78, 0.84], [-0.14, 0, -i * 0.34], true, 0);
    }
    addPart(hairGroup, GEO.lockBangSweep, hairMat, [-0.12, 0.22, 0.23], [-0.96, 0.9, 0.94], [0.04, 0.12, 0.16], true, 0);
    addPart(hairGroup, GEO.lockBangSweep, secHairMat, [0.12, 0.22, 0.23], [0.96, 0.9, 0.94], [0.04, -0.12, -0.16], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [-0.35, 0.05, 0.07], [-0.92, 0.86, 0.9], [0, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, secHairMat, [0.35, 0.05, 0.07], [0.92, 0.86, 0.9], [0, 0, -0.08], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.28], [1.1, 0.72, 0.94], [-0.14, 0, 0], true, 0);
  }

  // Denji transformed forehead chainsaw crest
  if (profile.backGear === 'chainsaw' && stageIndex > 0) {
    const steelMat = makeMat('#E2E8F0', { roughness: 0.16, metalness: 0.9 });
    const jawMat = makeMat('#DC2626', { roughness: 0.32, metalness: 0.4 });
    addPart(headGroup, GEO.pauldron, jawMat, [0, 0.14, 0.24], [1.4, 1.6, 1.4], [0.4, Math.PI / 2, 0]);
    addPart(headGroup, GEO.greatSwordBlade, steelMat, [0, 0.24, 0.58], [0.75, 0.65, 1.2], [Math.PI / 2, 0, 0]);
  }
}

function buildHeadgear3D(
  headGroup: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const hg = profile.headgear;
  if (hg === 'none') return;

  if (hg === 'straw_hat') {
    const strawMat = makeMat('#FACC15', { roughness: 0.62 });
    const bandMat = makeMat('#DC2626', { roughness: 0.36 });
    addPart(headGroup, GEO.strawHat, strawMat, [0, 0.24, -0.02], [1.02, 1.0, 1.02], [-0.14, 0, 0]);
    addPart(headGroup, GEO.torus, bandMat, [0, 0.28, -0.01], [0.39, 0.39, 0.18], [Math.PI / 2 - 0.14, 0, 0]);
  } else if (hg === 'headband') {
    const bandColor =
      profile.charId === 'sakura' || profile.charId === 'kakashi' || profile.charId === 'sasuke'
        ? '#1E293B'
        : profile.charId === 'tengen'
        ? '#CBD5E1'
        : '#0F172A';
    const bandMat = makeMat(bandColor, { roughness: profile.charId === 'tengen' ? 0.24 : 0.56, metalness: profile.charId === 'tengen' ? 0.72 : 0.05 });
    const isRogue =
      profile.charId === 'itachi' ||
      profile.charId === 'kisame' ||
      profile.charId === 'nagato' ||
      profile.charId === 'pain';
    const plateMat = makeMat('#CBD5E1', {
      roughness: 0.18,
      metalness: 0.88,
      clearcoat: 0.4,
    });
    const symbolMat = makeMat('#1E293B', { roughness: 0.28, metalness: 0.75 });
    symbolMat.userData.skipHitFlash = true;
    addPart(headGroup, GEO.torus, bandMat, [0, 0.21, -0.02], [0.405, 0.405, 0.24], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.lapel, plateMat, [0, 0.21, 0.372], [1.85, 0.28, 0.85], [0, 0, Math.PI / 2]);
    // Pure 3D Konoha spiral relief + rogue slash bar
    addPart(headGroup, GEO.torus, symbolMat, [0, 0.21, 0.394], [0.026, 0.026, 0.012], undefined, false, 0);
    addPart(headGroup, GEO.octa, symbolMat, [0.032, 0.228, 0.395], [0.014, 0.018, 0.008], [0, 0, -0.5], false, 0);
    if (isRogue) {
      addPart(headGroup, GEO.box, symbolMat, [0, 0.21, 0.398], [0.16, 0.012, 0.01], [0, 0, 0.04], false, 0);
    }
    if (profile.charId === 'tengen') {
      const rubyMat = makeMat('#DC2626', { roughness: 0.16, metalness: 0.65, emissive: '#EF4444', emissiveIntensity: 0.36 });
      const goldGemMat = makeMat('#FACC15', { roughness: 0.18, metalness: 0.86 });
      addPart(headGroup, GEO.octa, rubyMat, [-0.15, 0.21, 0.382], [0.045, 0.06, 0.035], undefined, false);
      addPart(headGroup, GEO.octa, rubyMat, [0.15, 0.21, 0.382], [0.045, 0.06, 0.035], undefined, false);
      addPart(headGroup, GEO.octa, goldGemMat, [-0.24, 0.18, 0.35], [0.03, 0.045, 0.03], undefined, false);
      addPart(headGroup, GEO.octa, goldGemMat, [0.24, 0.18, 0.35], [0.03, 0.045, 0.03], undefined, false);
    }
  } else if (hg === 'blindfold') {
    const maskMat = makeMat('#0F172A', { roughness: 0.52 });
    addPart(headGroup, GEO.collar, maskMat, [0, 0.06, 0.0], [1.92, 0.85, 1.88], [0, Math.PI, 0]);
  } else if (hg === 'scouter') {
    const bodyMat = makeMat('#E2E8F0', { roughness: 0.24, metalness: 0.72 });
    const visorMat = makeMat('#22C55E', {
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.72,
      emissive: '#10B981',
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    });
    addPart(headGroup, GEO.capsule, bodyMat, [-0.41, 0.05, 0.06], [0.06, 0.14, 0.08], [0.3, 0, 0]);
    addPart(headGroup, GEO.lapel, visorMat, [-0.17, 0.06, 0.378], [1.35, 0.26, 0.55], [0, 0.12, Math.PI / 2], false);
  } else if (hg === 'chopper_hat') {
    const pinkMat = makeMat('#F472B6', { roughness: 0.58 });
    const xMat = makeMat('#F8FAFC', { roughness: 0.32 });
    const antlerMat = makeMat('#78350F', { roughness: 0.48 });
    addPart(headGroup, GEO.strawHat, pinkMat, [0, 0.28, 0], [0.95, 1.35, 0.95]);
    addPart(headGroup, GEO.capsule, xMat, [0, 0.44, 0.39], [0.05, 0.16, 0.04], [0, 0, 0.78]);
    addPart(headGroup, GEO.capsule, xMat, [0, 0.44, 0.39], [0.05, 0.16, 0.04], [0, 0, -0.78]);
    // Signature brown reindeer antlers flanking plush hat
    addPart(headGroup, GEO.lockHornCurved, antlerMat, [-0.36, 0.24, 0.02], [-1.0, 1.05, 1.0], [0.1, 0, 0.72]);
    addPart(headGroup, GEO.lockHornCurved, antlerMat, [0.36, 0.24, 0.02], [1.0, 1.05, 1.0], [0.1, 0, -0.72]);
    addPart(headGroup, GEO.capsule, antlerMat, [-0.46, 0.4, 0.02], [0.032, 0.14, 0.032], [0, 0, 0.28]);
    addPart(headGroup, GEO.capsule, antlerMat, [0.46, 0.4, 0.02], [0.032, 0.14, 0.032], [0, 0, -0.28]);
  } else if (hg === 'spotted_hat') {
    // Law's plush spotted northern hat: cylinder crown + fur rim + faceted spots (zero sphere)
    const hatMat = makeMat('#F8FAFC', { roughness: 0.72 });
    const spotMat = makeMat('#0F172A', { roughness: 0.6 });
    addPart(headGroup, GEO.cylinder, hatMat, [0, 0.32, -0.02], [0.38, 0.28, 0.36]);
    addPart(headGroup, GEO.torus, hatMat, [0, 0.24, -0.01], [0.41, 0.41, 0.24], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.bevelDisc, spotMat, [-0.21, 0.31, 0.32], [0.075, 0.05, 0.075], [Math.PI / 2, 0, -0.4]);
    addPart(headGroup, GEO.bevelDisc, spotMat, [0.19, 0.29, 0.33], [0.075, 0.05, 0.075], [Math.PI / 2, 0, 0.4]);
  } else if (hg === 'boar_mask') {
    const boarMat = makeMat('#94A3B8', { roughness: 0.66 });
    const earMat = makeMat('#64748B', { roughness: 0.64 });
    const snoutMat = makeMat('#F472B6', { roughness: 0.52 });
    const tuskMat = makeMat('#F8FAFC', { roughness: 0.26 });
    addPart(headGroup, GEO.head, boarMat, [0, 0.03, 0], [1.1, 1.02, 1.08]);
    addPart(headGroup, GEO.pointedEar, earMat, [-0.32, 0.32, 0.02], [0.9, 1.15, 0.9], [0, 0, 0.32]);
    addPart(headGroup, GEO.pointedEar, earMat, [0.32, 0.32, 0.02], [-0.9, 1.15, 0.9], [0, 0, -0.32]);
    addPart(headGroup, GEO.capsule, snoutMat, [0, -0.06, 0.41], [0.16, 0.12, 0.16], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.lockHornCurved, tuskMat, [-0.14, -0.08, 0.43], [0.6, 0.55, 0.6], [0.55, 0, 0.4]);
    addPart(headGroup, GEO.lockHornCurved, tuskMat, [0.14, -0.08, 0.43], [-0.6, 0.55, 0.6], [0.55, 0, -0.4]);
  } else if (hg === 'horns') {
    const hornMat = makeMat('#E2E8F0', { roughness: 0.28, metalness: 0.22 });
    addPart(headGroup, GEO.lockHornCurved, hornMat, [-0.2, 0.28, 0.08], [1.0, 1.1, 1.0], [0.2, 0, 0.36]);
    addPart(headGroup, GEO.lockHornCurved, hornMat, [0.2, 0.28, 0.08], [-1.0, 1.1, 1.0], [0.2, 0, -0.36]);
  } else if (hg === 'crown' || hg === 'tiara') {
    const goldMat = makeMat('#FACC15', { roughness: 0.2, metalness: 0.88, emissive: '#CA8A04', emissiveIntensity: 0.28 });
    addPart(headGroup, GEO.torus, goldMat, [0, 0.34, 0.03], [0.25, 0.25, 0.16], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.octa, goldMat, [0, 0.43, 0.25], [0.06, 0.12, 0.06]);
  } else if (hg === 'tobi_mask') {
    const tobiMat = makeMat('#F97316', {
      roughness: 0.34,
      clearcoat: 0.42,
    });
    const grooveMat = makeMat('#9A3412', { roughness: 0.44 });
    const socketMat = makeMat('#05070D', { roughness: 0.32 });
    const eyeGlowMat = makeMat('#EF4444', {
      roughness: 0.16,
      emissive: '#EF4444',
      emissiveIntensity: 0.7,
    });
    grooveMat.userData.skipHitFlash = true;
    socketMat.userData.skipHitFlash = true;
    eyeGlowMat.userData.skipHitFlash = true;
    addPart(headGroup, GEO.head, tobiMat, [0, 0, 0.03], [1.05, 1.02, 0.98]);
    // Raised 3D concentric swirl ridges around right peephole + Sharingan orb
    for (const r of [0.06, 0.125, 0.195]) {
      addPart(headGroup, GEO.torus, grooveMat, [0.115, 0.03, 0.365 - r * 0.18], [r, r, 0.018], [0, 0.22, 0], false, 0);
    }
    addPart(headGroup, GEO.bevelDisc, socketMat, [0.115, 0.03, 0.368], [0.044, 0.018, 0.044], [Math.PI / 2, 0, 0.18], false, 0);
    addPart(headGroup, GEO.facetedOrb, eyeGlowMat, [0.115, 0.03, 0.378], [0.025, 0.025, 0.014], undefined, false, 0);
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
      roughness: 0.12,
      metalness: 0.86,
      clearcoat: 0.92,
      emissive: profile.charId === 'roshi' || profile.charId === 'franky' ? lensColor : '#000000',
      emissiveIntensity: profile.charId === 'roshi' || profile.charId === 'franky' ? 0.22 : 0,
    });
    const lensScale: [number, number, number] =
      profile.charId === 'franky'
        ? [0.1, 0.068, 0.032]
        : profile.charId === 'roshi'
        ? [0.09, 0.09, 0.03]
        : [0.085, 0.08, 0.03];
    addPart(headGroup, GEO.capsule, frameMat, [-0.145, 0.055, 0.376], lensScale, [0, 0, Math.PI / 2]);
    addPart(headGroup, GEO.capsule, frameMat, [0.145, 0.055, 0.376], lensScale, [0, 0, Math.PI / 2]);
    addPart(headGroup, GEO.capsule, frameMat, [0, 0.065, 0.386], [0.018, 0.11, 0.018], [0, 0, Math.PI / 2]);
  } else if (hg === 'goggles') {
    const strapMat = makeMat('#475569', { roughness: 0.5 });
    const lensMat = makeMat('#38BDF8', { roughness: 0.12, metalness: 0.65, emissive: '#0284C7', emissiveIntensity: 0.35 });
    addPart(headGroup, GEO.torus, strapMat, [0, 0.24, -0.01], [0.4, 0.4, 0.22], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.torus, strapMat, [-0.14, 0.24, 0.365], [0.085, 0.085, 0.12]);
    addPart(headGroup, GEO.torus, strapMat, [0.14, 0.24, 0.365], [0.085, 0.085, 0.12]);
    addPart(headGroup, GEO.bevelDisc, lensMat, [-0.14, 0.24, 0.375], [0.072, 0.072, 0.072], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.bevelDisc, lensMat, [0.14, 0.24, 0.375], [0.072, 0.072, 0.072], [Math.PI / 2, 0, 0]);
  } else if (hg === 'student_cap' || hg === 'pirate_hat' || hg === 'knight_helm') {
    const capMat = makeMat(hg === 'knight_helm' ? '#CBD5E1' : '#0F172A', {
      roughness: hg === 'knight_helm' ? 0.22 : 0.56,
      metalness: hg === 'knight_helm' ? 0.85 : 0.14,
    });
    if (hg === 'student_cap') {
      const goldMat = makeMat('#FACC15', { roughness: 0.22, metalness: 0.86 });
      addPart(headGroup, GEO.cylinder, capMat, [0, 0.32, -0.02], [0.36, 0.22, 0.36]);
      addPart(headGroup, GEO.capBrim, capMat, [0, 0.22, 0.34], [1.0, 1.0, 1.0], [0.18, 0, 0]);
      addPart(headGroup, GEO.octa, goldMat, [0, 0.3, 0.36], [0.048, 0.048, 0.025]);
    } else {
      addPart(headGroup, GEO.strawHat, capMat, [0, 0.26, 0], [0.85, 0.95, 0.85]);
    }
  } else if (hg === 'bandana') {
    const clothMat = makeMat(profile.secondaryColor || '#F8FAFC', { roughness: 0.62 });
    const isNamekian =
      profile.charId === 'piccolo' ||
      profile.skinColor === '#46B868' ||
      profile.skinColor === '#FF8A2B' ||
      profile.skinColor === '#A3E635' ||
      profile.skinColor === '#4ADE80' ||
      profile.skinColor === '#FB923C';
    if (isNamekian) {
      addPart(headGroup, GEO.torus, clothMat, [0, 0.2, 0], [0.41, 0.41, 0.28], [Math.PI / 2, 0, 0]);
      addPart(headGroup, GEO.hairCap, clothMat, [0, 0.22, -0.02], [0.96, 0.64, 0.96]);
      const antMat = makeMat(profile.skinColor, { roughness: 0.4 });
      addPart(headGroup, GEO.lockHornCurved, antMat, [-0.13, 0.28, 0.32], [0.65, 0.65, 0.65], [0.65, 0, 0.18]);
      addPart(headGroup, GEO.lockHornCurved, antMat, [0.13, 0.28, 0.32], [-0.65, 0.65, 0.65], [0.65, 0, -0.18]);
    } else {
      addPart(headGroup, GEO.hairCap, clothMat, [0, 0.18, 0], [0.98, 0.62, 0.98]);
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
    const scabbard = makeMat('#0F172A', { roughness: 0.3, metalness: 0.5 });
    const hilt = makeMat('#FACC15', { roughness: 0.25, metalness: 0.85 });
    for (let i = -1; i <= 1; i += 1) {
      addPart(torsoGroup, GEO.katanaBlade, scabbard, [i * 0.06, 0.1, -0.3], [0.9, 1.15, 1.2], [0.22, 0, 0.65 + i * 0.18]);
      addPart(torsoGroup, GEO.capsule, hilt, [i * 0.14 - 0.26, 0.42 - i * 0.04, -0.26], [0.045, 0.18, 0.045], [0.22, 0, 0.65 + i * 0.18]);
    }
  } else if (bg === 'sword' || bg === 'dual_swords') {
    const blade = makeMat('#CBD5E1', { roughness: 0.2, metalness: 0.88 });
    const hilt = makeMat('#FACC15', { roughness: 0.25, metalness: 0.8 });
    addPart(torsoGroup, GEO.greatSwordBlade, blade, [0, 0.15, -0.32], [0.85, 0.95, 1.0], [0, 0, 0.48]);
    addPart(torsoGroup, GEO.capsule, hilt, [-0.24, 0.54, -0.32], [0.045, 0.2, 0.045], [0, 0, 0.48]);
    if (bg === 'dual_swords') {
      addPart(torsoGroup, GEO.greatSwordBlade, blade, [0, 0.15, -0.34], [0.85, 0.95, 1.0], [0, 0, -0.48]);
      addPart(torsoGroup, GEO.capsule, hilt, [0.24, 0.54, -0.34], [0.045, 0.2, 0.045], [0, 0, -0.48]);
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
    const capeMat = makeMat(capeColor, { roughness: 0.62, envMapIntensity: 0.2, side: THREE.DoubleSide });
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
      roughness: bg === 'wings_ice' ? 0.14 : 0.35,
      metalness: bg === 'wings_ice' ? 0.18 : 0.25,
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
      roughness: 0.18,
      metalness: 0.8,
      emissive: '#7C3AED',
      emissiveIntensity: 0.45,
    });
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 5) * Math.PI - Math.PI / 2;
      const ox = Math.sin(ang) * 0.68;
      const oy = 0.45 + Math.cos(ang) * 0.54;
      addPart(torsoGroup, GEO.facetedOrb, orbMat, [ox, oy, -0.34], [0.11, 0.11, 0.11]);
    }
  } else if (bg === 'nika_cloud') {
    const scarfMat = makeMat('#F8FAFC', {
      roughness: 0.4,
      emissive: '#E0F2FE',
      emissiveIntensity: 0.3,
    });
    addPart(torsoGroup, GEO.torus, scarfMat, [0, 0.46, -0.14], [0.46, 0.36, 0.22], [0.35, 0, 0]);
  } else if (bg === 'gourd') {
    const gourdMat = makeMat('#D97706', { roughness: 0.62 });
    addPart(torsoGroup, GEO.capsule, gourdMat, [0, 0.18, -0.36], [0.24, 0.44, 0.24], [0, 0, 0.25]);
  } else if (bg === 'scroll') {
    const scrollMat = makeMat('#DC2626', { roughness: 0.52 });
    addPart(torsoGroup, GEO.capsule, scrollMat, [0, 0.1, -0.34], [0.15, 0.65, 0.15], [0, 0, Math.PI / 2]);
  } else if (bg === 'turtle_shell') {
    const shellMat = makeMat('#B45309', { roughness: 0.55 });
    addPart(torsoGroup, GEO.turtleShell, shellMat, [0, 0.08, -0.28], [1.0, 1.0, 1.0]);
  } else if (bg === 'halo_gold') {
    const goldMat = makeMat('#FACC15', {
      roughness: 0.2,
      metalness: 0.85,
      emissive: '#FACC15',
      emissiveIntensity: 0.5,
    });
    addPart(torsoGroup, GEO.torus, goldMat, [0, 0.65, -0.36], [0.62, 0.62, 0.18]);
  } else if (bg === 'chainsaw') {
    const steelMat = makeMat('#CBD5E1', { roughness: 0.22, metalness: 0.88 });
    addPart(torsoGroup, GEO.greatSwordBlade, steelMat, [0, 0.55, 0.26], [0.65, 0.55, 1.0], [1.2, 0, 0]);
  } else if (bg === 'tail') {
    const tailMat = makeMat(profile.skinColor, { roughness: 0.4 });
    addPart(torsoGroup, GEO.lockTailCurved, tailMat, [0, -0.14, -0.22], [1.2, 1.2, 1.2]);
  }
}

function buildHandItem3D(
  rightArm: THREE.Group,
  leftArm: THREE.Group,
  profile: ChibiVisualProfile
): void {
  const item = profile.handItem;
  const handY = -0.215;

  if (item === 'none') {
    // Active signature energy wisp so every fighter projects power in combat stance
    const powerHex = boostAnimeHex(profile.trimColor || profile.auraColor || '#38BDF8', {
      minSat: 0.96,
      minLight: 0.48,
      maxLight: 0.64,
    });
    const wispMat = makeMat(powerHex, {
      transparent: true,
      opacity: 0.78,
      emissive: powerHex,
      emissiveIntensity: 0.82,
    });
    addPart(rightArm, GEO.facetedOrb, wispMat, [0, handY - 0.01, 0.05], [0.11, 0.11, 0.11], undefined, false);
    addPart(rightArm, GEO.torus, wispMat, [0, handY - 0.01, 0.05], [0.13, 0.13, 0.05], [Math.PI / 2, 0.4, 0], false);
    return;
  }

  if (item === 'katana' || item === 'dual_katana' || item === 'great_sword') {
    const bladeMat = makeMat('#E2E8F0', {
      roughness: 0.16,
      metalness: 0.92,
      emissive: profile.trimColor,
      emissiveIntensity: 0.18,
    });
    const guardMat = makeMat('#FACC15', { roughness: 0.22, metalness: 0.88 });
    const geo = item === 'great_sword' ? GEO.greatSwordBlade : GEO.katanaBlade;
    addPart(rightArm, GEO.torus, guardMat, [0, handY - 0.01, 0.14], [0.06, 0.06, 0.04], [Math.PI / 2, 0, 0]);
    addPart(rightArm, geo, bladeMat, [0, handY, 0.52], [1, 1, 1], [Math.PI / 2, 0, 0]);
    if (item === 'dual_katana') {
      addPart(leftArm, GEO.torus, guardMat, [0, handY - 0.01, 0.14], [0.06, 0.06, 0.04], [Math.PI / 2, 0, 0]);
      addPart(leftArm, geo, bladeMat, [0, handY, 0.52], [1, 1, 1], [Math.PI / 2, 0, 0]);
    }
  } else if (item === 'aura_fist' || item === 'gauntlets') {
    const fistMat = makeMat(profile.trimColor || profile.auraColor, {
      transparent: true,
      opacity: 0.76,
      emissive: profile.trimColor || profile.auraColor,
      emissiveIntensity: 0.85,
    });
    addPart(rightArm, GEO.facetedOrb, fistMat, [0, handY, 0.04], [0.15, 0.15, 0.15], undefined, false);
    if (item === 'gauntlets') {
      addPart(leftArm, GEO.facetedOrb, fistMat, [0, handY, 0.04], [0.15, 0.15, 0.15], undefined, false);
    }
  } else if (item === 'staff' || item === 'scythe') {
    const staffMat = makeMat('#78350F', {});
    const tipMat = makeMat(profile.trimColor || '#FACC15', {
      roughness: 0.2,
      metalness: 0.85,
      emissive: profile.trimColor || '#FACC15',
      emissiveIntensity: 0.3,
    });
    addPart(rightArm, GEO.capsule, staffMat, [0, handY + 0.18, 0.14], [0.035, 1.0, 0.035]);
    addPart(rightArm, GEO.torus, tipMat, [0, handY + 0.76, 0.14], [0.11, 0.11, 0.12]);
  } else if (item === 'hammer') {
    const handleMat = makeMat('#78350F', {});
    const headMat = makeMat('#475569', { roughness: 0.35, metalness: 0.72 });
    addPart(rightArm, GEO.capsule, handleMat, [0, handY, 0.32], [0.035, 0.45, 0.035], [Math.PI / 2, 0, 0]);
    addPart(rightArm, GEO.capsule, headMat, [0, handY, 0.58], [0.13, 0.2, 0.13], [0, 0, Math.PI / 2]);
  } else if (item === 'kunai') {
    const kunaiMat = makeMat('#CBD5E1', { roughness: 0.18, metalness: 0.9 });
    addPart(rightArm, GEO.katanaBlade, kunaiMat, [0, handY, 0.26], [0.72, 0.36, 0.72], [Math.PI / 2, 0, 0]);
  } else if (item === 'cards') {
    const cardMat = makeMat('#EC4899', { emissive: '#EC4899', emissiveIntensity: 0.38 });
    addPart(rightArm, GEO.lapel, cardMat, [0, handY, 0.16], [0.85, 0.32, 0.85], [0.2, 0.25, 0]);
  } else if (item === 'bow') {
    const bowMat = makeMat('#38BDF8', { emissive: '#38BDF8', emissiveIntensity: 0.65 });
    addPart(leftArm, GEO.torus, bowMat, [0, handY + 0.04, 0.16], [0.35, 0.35, 0.1], [0, Math.PI / 2, 0]);
  } else if (item === 'automail') {
    const metalMat = makeMat('#CBD5E1', { roughness: 0.22, metalness: 0.9 });
    addPart(rightArm, GEO.arm, metalMat, [0, 0, 0], [1.06, 0.84, 1.06]);
  } else if (item === 'gun_finger') {
    const kiMat = makeMat('#38BDF8', { emissive: '#38BDF8', emissiveIntensity: 0.95 });
    addPart(rightArm, GEO.facetedOrb, kiMat, [0, handY - 0.01, 0.14], [0.095, 0.095, 0.095], undefined, false);
  }
}

export type FighterRoleKind = 'chaser' | 'shooter' | 'dasher' | 'boss';

export interface ChibiRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  proceduralGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  spriteMesh: THREE.Mesh | null;
  spriteMat: THREE.MeshBasicMaterial | null;
  auraRing: THREE.Mesh;
  auraShell: THREE.Mesh;
  hitImpactRing: THREE.Mesh;
  shieldDome: THREE.Mesh | null;
  accessoryNodes: THREE.Mesh[];
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flashMaterials: Array<THREE.MeshStandardMaterial | THREE.MeshToonMaterial>;
  baseEmissives: Array<{ color: THREE.Color; intensity: number }>;
  isBoss: boolean;
  enemyRole?: FighterRoleKind;
  handItem: ChibiVisualProfile['handItem'];
  baseScale: number;
}

export function buildChibiRig3D(opts: {
  charId: string;
  stageIndex: number;
  profile: ChibiVisualProfile;
  isPlayer: boolean;
  isBoss: boolean;
  enemyRole?: FighterRoleKind;
  equippedAccessories?: AnimeAccessoryDef[];
  skipSpriteOverride?: boolean;
}): ChibiRig3D {
  const {
    stageIndex,
    profile,
    isPlayer,
    isBoss,
    enemyRole,
    equippedAccessories = [],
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
  const baseScale = (isBoss ? 1.44 : isPlayer ? 1.02 : 0.91) * buildScaleMod;
  bodyPivot.scale.setScalar(baseScale);

  const outlineColor = isBoss ? '#3B0A1E' : isPlayer ? '#0F172A' : '#1E1B4B';
  activeOutlineBoost = isBoss ? 0.44 : isPlayer ? 0.4 : 0.36;
  activeOutlineMaterial = new THREE.MeshBasicMaterial({
    color: outlineColor,
    side: THREE.BackSide,
  });

  // 1. Subtle contact grounding occlusion (kept small & soft so real Three.js directional cast shadows stand out clearly)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: isBoss ? 0.42 : 0.32,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(GEO.plane, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.022;
  shadowDisc.scale.setScalar(isBoss ? 1.52 : isPlayer ? 0.96 : 0.84);
  root.add(shadowDisc);

  // 2. Crisp thin ground role ring framing feet (unmistakable player vs enemy role distinction without obscuring 3D mesh)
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
    ? auraColorHex
    : isBoss
    ? '#EF4444'
    : enemyRole === 'shooter'
    ? '#A855F7'
    : enemyRole === 'dasher'
    ? '#F59E0B'
    : '#FF4D2E';
  const auraRingMat = new THREE.MeshBasicMaterial({
    map: getAuraRingTexture(),
    color: roleRingColor,
    transparent: true,
    opacity: isPlayer ? 0.82 : isBoss ? 0.82 : 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(GEO.plane, auraRingMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.036;
  auraRing.scale.setScalar(
    isBoss ? 2.12 : isPlayer ? (stageIndex > 0 ? 1.5 : 1.36) : 1.08
  );
  root.add(auraRing);

  // Inner protagonist / boss crisp ring so protagonist pops at a single glance
  if (isPlayer || isBoss) {
    const heroInnerMat = new THREE.MeshBasicMaterial({
      color: isPlayer ? '#2DD4BF' : '#FACC15',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const heroInnerRing = new THREE.Mesh(GEO.torus, heroInnerMat);
    heroInnerRing.rotation.x = Math.PI / 2;
    heroInnerRing.position.y = 0.042;
    heroInnerRing.scale.set(
      isBoss ? 1.38 : 0.94,
      isBoss ? 1.38 : 0.94,
      0.24
    );
    root.add(heroInnerRing);
  }

  // 3. Keep auraShell hidden by default; add crisp hitImpactRing for deal/receive damage flash pulses
  const auraShellMat = new THREE.MeshBasicMaterial({
    color: auraColorHex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const auraShell = new THREE.Mesh(GEO.facetedOrb, auraShellMat);
  auraShell.position.set(0, 0.88, -0.22);
  auraShell.visible = false;
  bodyPivot.add(auraShell);

  const hitImpactMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const hitImpactRing = new THREE.Mesh(GEO.torus, hitImpactMat);
  hitImpactRing.rotation.x = Math.PI / 2;
  hitImpactRing.position.set(0, 0.72, 0.05);
  hitImpactRing.visible = false;
  bodyPivot.add(hitImpactRing);

  // Visible sculpted phase flares & halos behind upper torso on evolved phases (distinct from base!)
  if (stageIndex >= 1) {
    const flareMat = makeMat(auraColorHex, {
      emissive: auraColorHex,
      emissiveIntensity: stageIndex >= 2 ? 0.72 : 0.48,
      roughness: 0.22,
      transparent: true,
      opacity: stageIndex >= 2 ? 0.84 : 0.68,
      side: THREE.DoubleSide,
    });
    addPart(bodyPivot, GEO.auraFlame, flareMat, [-0.42, 0.88, -0.22], [0.56, 0.52, 0.45], [-0.15, 0.25, 0.42], false);
    addPart(bodyPivot, GEO.auraFlame, flareMat, [0.42, 0.88, -0.22], [-0.56, 0.52, 0.45], [-0.15, -0.25, -0.42], false);
  }
  if (stageIndex >= 2) {
    const phaseHaloMat = makeMat(trimColorHex, {
      emissive: trimColorHex,
      emissiveIntensity: 0.62,
      roughness: 0.22,
      metalness: 0.65,
    });
    addPart(bodyPivot, GEO.torus, phaseHaloMat, [0, 1.44, -0.42], [0.54, 0.54, 0.13], [0.25, 0, 0], false);
  }

  // 4. Optional Player Shield Dome
  let shieldDome: THREE.Mesh | null = null;
  if (isPlayer) {
    const shieldMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    shieldDome = new THREE.Mesh(GEO.facetedOrb, shieldMat);
    shieldDome.position.y = 0.92;
    shieldDome.scale.setScalar(1.12);
    shieldDome.visible = false;
    bodyPivot.add(shieldDome);
  }

  // 5. Sculpted True-3D Chibi Body & Prominent Expressive Head (ZERO <canvas> textures)
  const proceduralGroup = new THREE.Group();
  bodyPivot.add(proceduralGroup);

  const richSkinHex = boostSkinToneHex(profile.skinColor);
  const vividPrimary = boostAnimeHex(profile.primaryColor, { minSat: 0.9, minLight: 0.3, maxLight: 0.64 });
  const vividSecondary = boostAnimeHex(profile.secondaryColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.68 });

  const headSkinMat = makeMat(richSkinHex, {
    roughness: 0.66,
    metalness: 0.0,
    clearcoat: 0.0,
    envMapIntensity: 0.14,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
  headSkinMat.userData.isFaceSkin = true;
  const skinMat = makeMat(richSkinHex, {
    roughness: 0.66,
    metalness: 0.0,
    clearcoat: 0.0,
    envMapIntensity: 0.14,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
  const neckShadowSkinMat = makeMat(shiftHex(richSkinHex, -30), {
    roughness: 0.72,
    metalness: 0.0,
    envMapIntensity: 0.1,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
  const primaryMat = makeMat(vividPrimary, {
    roughness: 0.54,
    metalness: 0.06,
    envMapIntensity: 0.32,
    emissive: vividPrimary,
    emissiveIntensity: 0.05,
  });
  const secondaryMat = makeMat(vividSecondary, {
    roughness: 0.38,
    metalness: 0.18,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.4,
    emissive: vividSecondary,
    emissiveIntensity: 0.07,
  });
  const trimGlowMat = makeMat(trimColorHex, {
    roughness: 0.24,
    metalness: 0.68,
    clearcoat: 0.38,
    envMapIntensity: 0.58,
    emissive: trimColorHex,
    emissiveIntensity: stageIndex > 0 ? 0.34 : isPlayer || isBoss ? 0.22 : 0.16,
  });
  const bootMat = makeMat(shiftHex(vividSecondary, -24), {
    roughness: 0.4,
    metalness: 0.12,
    clearcoat: 0.16,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.36,
    emissive: vividSecondary,
    emissiveIntensity: 0.04,
  });
  const soleMat = makeMat(profile.charId === 'goku' ? '#D6B48A' : '#111827', {
    roughness: 0.68,
    metalness: 0.06,
    envMapIntensity: 0.22,
  });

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
    (cid === 'goku' && stageIndex >= 4);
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
    : makeMat(sleeveHex, { roughness: 0.52, metalness: 0.06, envMapIntensity: 0.34 });
  const shortSleeveCapMat = makeMat(
    isShortSleeveGi && cid === 'goku' ? vividPrimary : vividPrimary,
    { roughness: 0.5, metalness: 0.06, envMapIntensity: 0.36 }
  );
  const pantsMat = makeMat(pantsHex, { roughness: 0.54, metalness: 0.06, envMapIntensity: 0.34 });

  const armBracerMat =
    cid === 'rocklee'
      ? makeMat('#F8FAFC', { roughness: 0.58 })
      : cid === 'saitama' || cid === 'allmight' || cid === 'deku'
      ? secondaryMat
      : isBareTorsoArm && cid !== 'goku'
      ? skinMat
      : secondaryMat;
  const fistMat =
    cid === 'saitama'
      ? makeMat('#DC2626', { roughness: 0.36, clearcoat: 0.22 })
      : cid === 'allmight' || cid === 'deku' || cid === 'vegeta'
      ? secondaryMat
      : skinMat;

  const bootOverrideHex =
    cid === 'goku'
      ? '#1E3A8A'
      : cid === 'saitama'
      ? '#DC2626'
      : cid === 'luffy'
      ? '#B45309'
      : cid === 'rocklee' || cid === 'naruto' || cid === 'sasuke' || isHaoriStyle
      ? '#0F172A'
      : null;
  const finalBootMat = bootOverrideHex
    ? makeMat(bootOverrideHex, { roughness: 0.38, metalness: 0.14, clearcoat: 0.18 })
    : bootMat;

  // True 3D Chibi proportions: compact heroic body + large expressive head clearly wider than shoulders (~48-55% cranium)
  const isMuscular = build === 'muscular' || Boolean(profile.bulky);
  const isSlender = build === 'slender';
  const isTall = build === 'heroic_tall';
  const torsoScaleX = isMuscular ? 1.04 : isSlender ? 0.84 : isTall ? 0.94 : 0.96;
  const torsoScaleY = isTall ? 0.8 : isMuscular ? 0.78 : 0.75;
  const legScaleX = isMuscular ? 1.04 : isSlender ? 0.86 : 0.98;
  const legScaleY = isTall ? 0.78 : isMuscular ? 0.76 : 0.74;
  const legHipX = isSlender ? 0.12 : isMuscular ? 0.15 : 0.135;
  const torsoYPos = isTall ? 0.56 : isMuscular ? 0.54 : 0.52;
  const shoulderYPos = isTall ? 0.73 : isMuscular ? 0.7 : 0.68;
  const headYPos = isTall ? 1.31 : isMuscular ? 1.27 : 1.25;

  // Compact Chibi Legs + Anime Footwear + Leg Warmers / Goku Boot Stripes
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
    ? makeMat(warmerColorHex, { roughness: 0.44, emissive: warmerColorHex, emissiveIntensity: 0.08 })
    : null;
  const gokuBootStripeMat = cid === 'goku' ? makeMat('#DC2626', { roughness: 0.34 }) : null;
  const gokuBootCuffMat = cid === 'goku' ? makeMat('#FACC15', { roughness: 0.3, emissive: '#CA8A04', emissiveIntensity: 0.12 }) : null;

  const legYPos = isTall ? 0.345 : 0.32;
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-legHipX, legYPos, 0);
  addPart(leftLeg, legGeo, pantsMat, [0, 0.03, 0], [legScaleX, legScaleY, legScaleX]);
  if (legWarmerMat) {
    addPart(leftLeg, GEO.bracer, legWarmerMat, [0, -0.15, 0], [1.06, 1.24, 1.06]);
  }
  addPart(leftLeg, GEO.boot, finalBootMat, [0, -0.24, 0.045], [legScaleX * 1.0, 0.92, 1.08]);
  addPart(leftLeg, GEO.bootSole, soleMat, [0, -0.292, 0.048], [legScaleX * 1.0, 0.92, 1.1]);
  addPart(leftLeg, GEO.torus, gokuBootCuffMat || trimGlowMat, [0, -0.18, 0.0], [0.114, 0.114, 0.088], [Math.PI / 2, 0, 0]);
  if (gokuBootStripeMat) {
    addPart(leftLeg, GEO.lapel, gokuBootStripeMat, [0, -0.215, 0.12], [0.36, 0.24, 0.45], [-0.15, 0, 0], false, 0);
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
  addPart(rightLeg, GEO.torus, gokuBootCuffMat || trimGlowMat, [0, -0.18, 0.0], [0.114, 0.114, 0.088], [Math.PI / 2, 0, 0]);
  if (gokuBootStripeMat) {
    addPart(rightLeg, GEO.lapel, gokuBootStripeMat, [0, -0.215, 0.12], [0.36, 0.24, 0.45], [-0.15, 0, 0], false, 0);
  }
  proceduralGroup.add(rightLeg);

  // Contoured Anime Torso + 3D Garment Layers + Sculpted Belt Buckle
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, torsoYPos, 0);
  const torsoGeo = isMuscular ? GEO.torsoBulky : GEO.torso;
  const torsoW = isMuscular ? 0.33 : isSlender ? 0.23 : 0.27;
  const torsoMat = isBareTorsoArm ? skinMat : primaryMat;
  addPart(torsoGroup, torsoGeo, torsoMat, [0, 0, 0], [torsoScaleX, torsoScaleY, isSlender ? 0.88 : 0.96]);
  addPart(torsoGroup, GEO.torus, secondaryMat, [0, -0.09, 0], [torsoW * 0.95, torsoW * 0.8, 0.2], [Math.PI / 2, 0, 0]);
  if (cid !== 'goku' && profile.outfitStyle !== 'gi_orange' && profile.outfitStyle !== 'gi_purple') {
    addPart(torsoGroup, GEO.beltBuckle, trimGlowMat, [0, -0.09, 0.228 * (isSlender ? 0.9 : 1.0)], [0.96, 0.94, 0.96]);
    addPart(torsoGroup, GEO.octa, trimGlowMat, [0, -0.09, 0.252 * (isSlender ? 0.9 : 1.0)], [0.036, 0.036, 0.025], undefined, false);
  }

  // Differentiated short 3D chibi neck bridging torso collar to jaw + under-chin contact occlusion band
  const neckW = isMuscular ? 1.04 : isSlender ? 0.84 : 0.94;
  const neckY = 0.26 * (torsoScaleY / 0.75);
  addPart(torsoGroup, GEO.neck, skinMat, [0, neckY, 0.01], [neckW, 1.02, neckW], undefined, true, 0.008);
  addPart(torsoGroup, GEO.torus, neckShadowSkinMat, [0, neckY + 0.08, 0.018], [0.092 * neckW, 0.092 * neckW, 0.04], [Math.PI / 2, 0, 0], false);

  if (cid === 'rocklee' || cid === 'guy') {
    const konohaPlateMat = makeMat('#CBD5E1', { roughness: 0.2, metalness: 0.82 });
    addPart(torsoGroup, GEO.beltBuckle, konohaPlateMat, [0, -0.085, 0.242], [1.18, 0.88, 0.88]);
  }

  // 100% Pure 3D Outfit Chest Inserts, V-Collars, Emblems, Sashes & Armor Trims
  buildTorsoGarmentDetails3D(
    torsoGroup,
    profile,
    skinMat,
    primaryMat,
    secondaryMat,
    trimGlowMat,
    torsoW,
    torsoScaleX,
    torsoScaleY,
    stageIndex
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
    profile.outfitStyle === 'pirate_vest'
  ) {
    const skirtGeo = profile.bulky ? GEO.coatSkirtBulky : GEO.coatSkirt;
    addPart(torsoGroup, skirtGeo, primaryMat, [0, -0.08, -0.02], [0.94, 0.68, 0.94]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [-torsoW * 0.58, 0.02, 0.18], [1.0, 0.76, 1.0], [0.04, 0.22, 0.06]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [torsoW * 0.58, 0.02, 0.18], [-1.0, 0.76, 1.0], [0.04, -0.22, -0.06]);
  } else if (
    profile.outfitStyle === 'gi_orange' ||
    profile.outfitStyle === 'gi_purple'
  ) {
    addPart(torsoGroup, GEO.lapel, secondaryMat, [0.09, -0.15, 0.225], [0.85, 0.44, 0.72], [-0.14, 0, -0.22]);
    addPart(torsoGroup, GEO.lapel, secondaryMat, [-0.04, -0.16, 0.225], [0.85, 0.41, 0.72], [-0.12, 0, 0.24]);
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
    const scarfMat = makeMat(scarfColor, { roughness: 0.58 });
    addPart(torsoGroup, GEO.torus, scarfMat, [0, 0.22, 0.02], [0.21, 0.21, 0.22], [Math.PI / 2, 0, 0]);
    if (profile.charId === 'mikasa' || profile.charId === 'byakuya') {
      addPart(torsoGroup, GEO.lapel, scarfMat, [0.12, 0.05, -0.22], [1.04, 0.68, 0.96], [0.35, 0, -0.22]);
    }
  } else if (profile.facialMark === 'hoodie_red') {
    const hoodieMat = makeMat('#EF4444', { roughness: 0.48, emissive: '#DC2626', emissiveIntensity: 0.16 });
    addPart(torsoGroup, GEO.torus, hoodieMat, [0, 0.2, -0.02], [0.21, 0.21, 0.15], [Math.PI / 2 - 0.18, 0, 0]);
    addPart(torsoGroup, GEO.collar, hoodieMat, [0, 0.18, -0.06], [1.0, 0.74, 1.0]);
  }

  // Canonical Piccolo weighted white shoulder pauldrons & Freezer purple bio-domes
  if (profile.charId === 'piccolo') {
    const pPadMat = makeMat('#F8FAFC', { roughness: 0.24, metalness: 0.18, clearcoat: 0.3 });
    addPart(torsoGroup, GEO.pauldron, pPadMat, [-torsoW * 0.96, 0.18, 0], [1.18, 0.9, 1.04], [0, 0, 0.18]);
    addPart(torsoGroup, GEO.pauldron, pPadMat, [torsoW * 0.96, 0.18, 0], [-1.18, 0.9, 1.04], [0, 0, -0.18]);
  } else if (profile.charId === 'freezer') {
    const bioDomeMat = makeMat('#7E22CE', { roughness: 0.16, metalness: 0.35, clearcoat: 0.72 });
    addPart(torsoGroup, GEO.bevelDisc, bioDomeMat, [-torsoW * 0.88, 0.15, 0.02], [0.095, 0.1, 0.095]);
    addPart(torsoGroup, GEO.bevelDisc, bioDomeMat, [torsoW * 0.88, 0.15, 0.02], [0.095, 0.1, 0.095]);
  }

  if (!isPlayer) {
    if (isBoss) {
      const bossHornMat = makeMat('#FACC15', {
        roughness: 0.2,
        metalness: 0.78,
        clearcoat: 0.55,
        emissive: '#EF4444',
        emissiveIntensity: 0.34,
      });
      addPart(torsoGroup, GEO.lockSpikeOut, bossHornMat, [-0.34, 0.22, -0.06], [-0.72, 0.78, 0.72], [0, 0, 0.42]);
      addPart(torsoGroup, GEO.lockSpikeOut, bossHornMat, [0.34, 0.22, -0.06], [0.72, 0.78, 0.72], [0, 0, -0.42]);
    } else if (enemyRole === 'dasher') {
      const speedTrailMat = makeMat('#F59E0B', {
        roughness: 0.24,
        emissive: '#F59E0B',
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.8,
      });
      addPart(torsoGroup, GEO.torus, speedTrailMat, [0, -0.16, -0.02], [0.33, 0.33, 0.07], [Math.PI / 2, 0, 0], false);
      addPart(torsoGroup, GEO.lapel, speedTrailMat, [-0.26, 0.14, -0.18], [-0.68, 0.62, 0.68], [-0.45, 0, 0.45], false);
      addPart(torsoGroup, GEO.lapel, speedTrailMat, [0.26, 0.14, -0.18], [0.68, 0.62, 0.68], [-0.45, 0, -0.45], false);
    }
  }

  proceduralGroup.add(torsoGroup);

  // Articulated Compact Chibi Arms + Short Sleeve Caps / Forearm Bracers + Fists
  const shoulderX = isMuscular ? 0.365 : isSlender ? 0.245 : isTall ? 0.3 : 0.29;
  const armGeo = isMuscular ? GEO.armBulky : GEO.arm;
  const armWScale = isMuscular ? 1.08 : isSlender ? 0.82 : 0.98;
  const armHScale = isTall ? 0.76 : 0.72;
  const bracerScale = isMuscular ? 1.14 : isSlender ? 0.82 : 0.96;

  const leftArm = new THREE.Group();
  leftArm.position.set(-shoulderX, shoulderYPos, 0);
  addPart(leftArm, armGeo, sleeveMat, [0, 0, 0], [armWScale, armHScale, armWScale]);
  if (isShortSleeveGi && !isBareTorsoArm) {
    addPart(leftArm, GEO.armSleeveCap, shortSleeveCapMat, [0, 0.015, 0], [armWScale, 0.92, armWScale]);
  }
  addPart(leftArm, GEO.bracer, armBracerMat, [0, -0.125, 0], [bracerScale, cid === 'rocklee' ? 1.16 : 0.86, bracerScale]);
  addPart(leftArm, GEO.torus, cid === 'goku' ? secondaryMat : trimGlowMat, [0, -0.17, 0], [0.096, 0.096, 0.075], [Math.PI / 2, 0, 0]);
  addPart(leftArm, GEO.fist, fistMat, [0, -0.215, 0.01], [armWScale, armWScale, armWScale]);
  proceduralGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderX, shoulderYPos, 0);
  addPart(rightArm, armGeo, sleeveMat, [0, 0, 0], [armWScale, armHScale, armWScale]);
  if (isShortSleeveGi && !isBareTorsoArm) {
    addPart(rightArm, GEO.armSleeveCap, shortSleeveCapMat, [0, 0.015, 0], [armWScale, 0.92, armWScale]);
  }
  addPart(rightArm, GEO.bracer, armBracerMat, [0, -0.125, 0], [bracerScale, cid === 'rocklee' ? 1.16 : 0.86, bracerScale]);
  addPart(rightArm, GEO.torus, cid === 'goku' ? secondaryMat : trimGlowMat, [0, -0.17, 0], [0.096, 0.096, 0.075], [Math.PI / 2, 0, 0]);
  addPart(rightArm, GEO.fist, fistMat, [0, -0.215, 0.01], [armWScale, armWScale, armWScale]);
  buildHandItem3D(rightArm, leftArm, profile);
  if (!isPlayer && enemyRole === 'shooter') {
    const casterOrbMat = makeMat('#A855F7', {
      roughness: 0.18,
      clearcoat: 0.75,
      emissive: '#C084FC',
      emissiveIntensity: 0.82,
      transparent: true,
      opacity: 0.92,
    });
    addPart(rightArm, GEO.octa, casterOrbMat, [0.15, -0.16, 0.15], [0.105, 0.135, 0.105], undefined, false);
    addPart(rightArm, GEO.torus, casterOrbMat, [0.15, -0.16, 0.15], [0.135, 0.135, 0.05], [Math.PI / 2, 0.3, 0], false);
  }
  proceduralGroup.add(rightArm);

  // Prominent True-3D Chibi Head (4 non-round sculpted jaw/cheekbone variants, larger chibi proportion, 100% 3D facial geometry)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, headYPos, 0);
  const headScaleFactor = isMuscular ? 1.13 : isTall ? 1.16 : isSlender ? 1.17 : 1.16;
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
  const earX = profile.headShape === 'square_jaw' ? 0.43 : profile.headShape === 'slender_oval' ? 0.388 : 0.415;
  addPart(headGroup, earGeo, skinMat, [-earX, -0.02, 0.0], [1, 1, 1], [0, Math.PI / 2, 0]);
  addPart(headGroup, earGeo, skinMat, [earX, -0.02, 0.0], [1, 1, 1], [0, -Math.PI / 2, 0]);

  // 100% Pure Conformal 3D Eyes, Irises, Pupils, Catchlights, Lashes, Eyebrows, Nose, Mouth & Facial Marks
  buildFaceFeatures3D(headGroup, profile, headGeo, skinMat, neckShadowSkinMat, stageIndex);

  buildHair3D(headGroup, profile, stageIndex);
  buildHeadgear3D(headGroup, profile);
  proceduralGroup.add(headGroup);
  activeOutlineMaterial = null;
  activeOutlineBoost = 1.0;

  // 6. Optional orbiting Accessory relics for Player
  const accessoryNodes: THREE.Mesh[] = [];
  if (isPlayer && equippedAccessories.length > 0) {
    for (const acc of equippedAccessories.slice(0, 6)) {
      const gemMat = makeMat(acc.accentColor || '#2DD4BF', {
        roughness: 0.15,
        metalness: 0.7,
        emissive: acc.accentColor || '#2DD4BF',
        emissiveIntensity: 0.65,
      });
      const gem = new THREE.Mesh(GEO.octa, gemMat);
      gem.scale.setScalar(0.115);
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
    root,
    bodyPivot,
    proceduralGroup,
    torsoGroup,
    headGroup,
    spriteMesh: null,
    spriteMat: null,
    auraRing,
    auraShell,
    hitImpactRing,
    shieldDome,
    accessoryNodes,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    flashMaterials,
    baseEmissives,
    isBoss,
    enemyRole,
    handItem: profile.handItem,
    baseScale,
  };

  return rig;
}

export interface PetRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  spriteMesh: THREE.Mesh | null;
  shockwaveRing: THREE.Mesh;
}

export function buildPetRig3D(pet: MiniPetDef): PetRig3D {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shadowDisc = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: getSoftShadowTexture(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  shadowDisc.scale.setScalar(0.6);
  root.add(shadowDisc);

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

  const procGroup = buildDetailedPetMesh3D(pet, { includeFlair: true });
  procGroup.position.y = 0.24;
  procGroup.scale.setScalar(0.76);
  bodyPivot.add(procGroup);

  return {
    root,
    bodyPivot,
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
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map && !sharedTex.has(std.map)) {
          std.map.dispose();
        }
        if (std.bumpMap && !sharedTex.has(std.bumpMap)) {
          std.bumpMap.dispose();
        }
        mat.dispose();
      }
    }
  });
}
