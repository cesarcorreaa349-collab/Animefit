import * as THREE from 'three';
import type { MiniPetDef } from '../data/petsCatalog';
import type { ChibiVisualProfile } from '../data/roomVisualCatalog';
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

// Cached procedural garment, face, hair, toon gradient & VFX textures
const GARMENT_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
const FACE_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
const HAIR_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();
const OUTLINE_GEO_CACHE = new Map<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
const MIRRORED_X_GEO_CACHE = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
const SHARED_OUTLINE_GEOS = new Set<THREE.BufferGeometry>();
let HAIR_BUMP_TEXTURE: THREE.CanvasTexture | null = null;
let SHADOW_TEXTURE: THREE.CanvasTexture | null = null;
let AURA_RING_TEXTURE: THREE.CanvasTexture | null = null;

function getHairBumpTexture(): THREE.CanvasTexture {
  if (HAIR_BUMP_TEXTURE) return HAIR_BUMP_TEXTURE;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      const grad = ctx.createLinearGradient(x, 0, x + 8, 0);
      grad.addColorStop(0, '#505050');
      grad.addColorStop(0.5, '#D8D8D8');
      grad.addColorStop(1, '#505050');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 8, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  HAIR_BUMP_TEXTURE = tex;
  return tex;
}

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

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#7C3F28').replace('#', '');
  const num = clean.length === 6 ? parseInt(clean, 16) : 0x7c3f28;
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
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

/**
 * 768x768 High-Detail Anime Face Texture mapped onto the sculpted chibi head.
 * Corner (0,0) holds clean base skin tone for back/sides of head.
 */
function getChibiFaceTexture(
  profile: ChibiVisualProfile,
  stageIndex: number
): THREE.CanvasTexture {
  const richSkin = boostSkinToneHex(profile.skinColor);
  const eyeShape = profile.eyeShape || 'heroic';
  const key = [
    'v15',
    profile.charId,
    richSkin,
    profile.eyeColor,
    profile.hairColor,
    profile.facialMark,
    profile.headgear,
    eyeShape,
    stageIndex,
  ].join(':');
  const cached = FACE_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base skin fill across full UV canvas before scaling virtual 512x512 face coordinates
    ctx.fillStyle = richSkin;
    ctx.fillRect(0, 0, 768, 768);

    ctx.save();
    ctx.scale(1.5, 1.5);

    const warmSkin = shiftHex(richSkin, -20);
    const skinShadow = shiftHex(richSkin, -44);
    const skinHighlight = shiftHex(richSkin, 18);
    const skinColorObj = new THREE.Color(richSkin);
    const skinHsl = { h: 0, s: 0, l: 0 };
    skinColorObj.getHSL(skinHsl);
    const isNonHumanSkin =
      skinHsl.h > 0.14 && skinHsl.h < 0.92 && skinHsl.s > 0.18;

    const softShade = ctx.createRadialGradient(256, 250, 54, 256, 250, 262);
    softShade.addColorStop(0, richSkin);
    softShade.addColorStop(0.74, richSkin);
    softShade.addColorStop(1, warmSkin);
    ctx.fillStyle = softShade;
    ctx.fillRect(40, 40, 432, 432);

    // Harmonious forehead bang contact shadow gradient for crisp anime hair-to-face separation
    const browShadow = ctx.createLinearGradient(0, 40, 0, 184);
    browShadow.addColorStop(0, hexToRgba(skinShadow, 0.34));
    browShadow.addColorStop(0.55, hexToRgba(skinShadow, 0.14));
    browShadow.addColorStop(1, hexToRgba(skinShadow, 0));
    ctx.fillStyle = browShadow;
    ctx.fillRect(56, 40, 400, 144);

    // Subtle under-chin contour shadow at lowest edge (keeps face luminous while defining jawline)
    const chinRim = ctx.createLinearGradient(0, 390, 0, 468);
    chinRim.addColorStop(0, hexToRgba(skinShadow, 0));
    chinRim.addColorStop(1, hexToRgba(skinShadow, 0.24));
    ctx.fillStyle = chinRim;
    ctx.fillRect(96, 390, 320, 78);

    // Soft anime chin & cheekbone cel accent matching the character's complexion
    const cheekLight = ctx.createRadialGradient(256, 362, 6, 256, 362, 58);
    cheekLight.addColorStop(0, hexToRgba(skinHighlight, 0.28));
    cheekLight.addColorStop(1, hexToRgba(skinHighlight, 0));
    ctx.fillStyle = cheekLight;
    ctx.beginPath();
    ctx.arc(256, 362, 58, 0, Math.PI * 2);
    ctx.fill();

    const mark = profile.facialMark;

    // Rosy anime cheek warmth with crisp subtle highlight ticks (harmonized per complexion)
    if (
      mark !== 'skull_face' &&
      mark !== 'allmight_eyes' &&
      mark !== 'freezer_face' &&
      mark !== 'cell_face'
    ) {
      const blushColor = isNonHumanSkin ? warmSkin : '#F47280';
      const blushAlpha = isNonHumanSkin ? 0.22 : 0.29;
      for (const side of [-1, 1]) {
        const bx = 256 + side * 102;
        const by = 298;
        const blush = ctx.createRadialGradient(bx, by, 4, bx, by, 34);
        blush.addColorStop(0, hexToRgba(blushColor, blushAlpha));
        blush.addColorStop(1, hexToRgba(blushColor, 0));
        ctx.fillStyle = blush;
        ctx.beginPath();
        ctx.arc(bx, by, 34, 0, Math.PI * 2);
        ctx.fill();
        if (!isNonHumanSkin && (eyeShape === 'wide' || eyeShape === 'heroic')) {
          ctx.strokeStyle = hexToRgba(skinHighlight, 0.36);
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx - 7, by + 3);
          ctx.lineTo(bx - 2, by - 4);
          ctx.moveTo(bx + 3, by + 4);
          ctx.lineTo(bx + 8, by - 3);
          ctx.stroke();
        }
      }
    }

    // Facial Underlays (burns, sockets, masks, eyeshadow, tattoos)
    if (mark === 'todoroki_burn' || mark === 'heterochromia') {
      const burnGrad = ctx.createRadialGradient(338, 242, 12, 338, 242, 66);
      burnGrad.addColorStop(0, 'rgba(153, 27, 27, 0.94)');
      burnGrad.addColorStop(0.65, 'rgba(185, 28, 28, 0.74)');
      burnGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
      ctx.fillStyle = burnGrad;
      ctx.beginPath();
      ctx.ellipse(338, 242, 62, 54, -0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (mark === 'hollow_mask') {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(40, 40);
      ctx.lineTo(246, 40);
      ctx.lineTo(234, 430);
      ctx.lineTo(40, 430);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(114, 120);
      ctx.lineTo(214, 168);
      ctx.moveTo(104, 332);
      ctx.lineTo(210, 362);
      ctx.stroke();
    } else if (mark === 'jester_paint') {
      // Hisoka's crimson 5-point star & cyan teardrop
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? 19 : 8.5;
        const px = 168 + Math.cos(ang) * rad;
        const py = 304 + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.moveTo(344, 286);
      ctx.quadraticCurveTo(362, 314, 344, 328);
      ctx.quadraticCurveTo(326, 314, 344, 286);
      ctx.closePath();
      ctx.fill();
    } else if (mark === 'gaara_kanji') {
      for (const side of [-1, 1]) {
        const ex = 256 + side * 82;
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(ex, 248, 56, 48, side * -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mark === 'allmight_eyes') {
      for (const side of [-1, 1]) {
        const ex = 256 + side * 82;
        ctx.fillStyle = '#05070D';
        ctx.beginPath();
        ctx.ellipse(ex, 248, 58, 48, side * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mark === 'sage_eyes') {
      for (const side of [-1, 1]) {
        const ex = 256 + side * 82;
        ctx.fillStyle = 'rgba(234, 88, 12, 0.85)';
        ctx.beginPath();
        ctx.ellipse(ex, 246, 56, 44, side * -0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mark === 'tengen_tattoo') {
      // Bold crimson festival burst tattoo around Tengen's left eye (u > 0.5)
      ctx.fillStyle = '#BE123C';
      for (const ang of [-0.6, 0.0, 0.65, 2.5, 3.1]) {
        ctx.save();
        ctx.translate(338, 248);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(28, -9);
        ctx.lineTo(66, 0);
        ctx.lineTo(28, 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (mark === 'freezer_face') {
      // Purple forehead bio-gem + dark purple cheek stripes
      ctx.fillStyle = '#7E22CE';
      ctx.strokeStyle = '#3B0764';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(256, 146, 26, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.strokeStyle = '#6B21A8';
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(256 + side * 82, 286);
        ctx.lineTo(256 + side * 88, 358);
        ctx.stroke();
      }
    } else if (mark === 'cell_face') {
      // Dark violet cheek ridges & forehead crown gem
      ctx.fillStyle = '#312E81';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256 + side * 116, 250);
        ctx.lineTo(256 + side * 144, 272);
        ctx.lineTo(256 + side * 102, 368);
        ctx.lineTo(256 + side * 82, 356);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#EC4899';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(256, 148, 16, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mark === 'blind_tears') {
      for (const side of [-1, 1]) {
        const ex = 256 + side * 82;
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - side * 12, 280);
        ctx.quadraticCurveTo(ex - side * 6, 330, ex - side * 22, 380);
        ctx.stroke();
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ex - side * 12, 280);
        ctx.quadraticCurveTo(ex - side * 6, 330, ex - side * 22, 380);
        ctx.stroke();
      }
    }

    // Widow's peak, Majin M, Majin vents & SSJ3 heavy brow ridge
    if (mark === 'widow_peak' || mark === 'majin_m') {
      const peakColor =
        new THREE.Color(profile.hairColor || '#090D16').getHSL({ h: 0, s: 0, l: 0 }).l < 0.16
          ? '#090D16'
          : boostAnimeHex(profile.hairColor, { minSat: 0.92, minLight: 0.32, maxLight: 0.56 });
      ctx.fillStyle = peakColor;
      ctx.beginPath();
      ctx.moveTo(208, 110);
      ctx.lineTo(304, 110);
      ctx.lineTo(256, 170);
      ctx.closePath();
      ctx.fill();
      if (mark === 'majin_m') {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 8.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(232, 166);
        ctx.lineTo(239, 132);
        ctx.lineTo(256, 154);
        ctx.lineTo(273, 132);
        ctx.lineTo(280, 166);
        ctx.stroke();
      }
    } else if (mark === 'majin_eyes') {
      ctx.fillStyle = '#7F1D1D';
      for (const dx of [-58, 58]) {
        ctx.beginPath();
        ctx.arc(256 + dx, 128, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mark === 'no_brow_ssj3') {
      ctx.fillStyle = shiftHex(richSkin, -46);
      ctx.beginPath();
      ctx.moveTo(132, 192);
      ctx.quadraticCurveTo(256, 218, 380, 192);
      ctx.lineTo(372, 216);
      ctx.quadraticCurveTo(256, 234, 140, 216);
      ctx.closePath();
      ctx.fill();
    }

    // Expressive Anime Eyes (unless blindfold/tobi_mask)
    if (profile.headgear !== 'blindfold' && profile.headgear !== 'tobi_mask') {
      const vividEye = boostAnimeHex(profile.eyeColor, { minSat: 0.88, minLight: 0.44, maxLight: 0.66 });
      const browColor =
        mark === 'bushy_brows' ||
        new THREE.Color(profile.hairColor || '#1E293B').getHSL({ h: 0, s: 0, l: 0 }).l < 0.18
          ? '#070A12'
          : mark === 'rengoku_brows'
          ? '#DC2626'
          : shiftHex(boostAnimeHex(profile.hairColor), -18);

      const isDeadpan = eyeShape === 'deadpan' || mark === 'saitama_deadpan';
      const isFierce = eyeShape === 'fierce' || mark === 'no_brow_ssj3';
      const isCool = eyeShape === 'cool';
      const isWide = eyeShape === 'wide';
      const isDemon = eyeShape === 'demon';

      for (const side of [-1, 1]) {
        const cx = 256 + side * 84;
        const cy = 232;

        if (side === 1 && profile.headgear === 'eyepatch') {
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.moveTo(260, 174);
          ctx.lineTo(448, 148);
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.ellipse(340, 232, 48, 42, 0, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        if (side === 1 && mark === 'zoro_scar') {
          ctx.strokeStyle = '#0B0F19';
          ctx.lineWidth = 8.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - 38, cy + 4);
          ctx.quadraticCurveTo(cx, cy + 16, cx + 40, cy - 2);
          ctx.stroke();
          ctx.strokeStyle = browColor;
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(cx - 34, cy - 42);
          ctx.quadraticCurveTo(cx + 2, cy - 56, cx + 36, cy - 60);
          ctx.stroke();
          ctx.strokeStyle = '#7F1D1D';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(cx - 10, 176);
          ctx.lineTo(cx + 8, 322);
          ctx.stroke();
          continue;
        }

        if (mark === 'skull_face') {
          ctx.fillStyle = '#090D16';
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 42, 46, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          continue;
        }

        if (isDeadpan) {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 7.5;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 4, 40, 30, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(cx - side * 2, cy + 4, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(cx - 28, cy - 38);
          ctx.quadraticCurveTo(cx, cy - 44, cx + 28, cy - 38);
          ctx.stroke();
          continue;
        }

        const rx = isWide ? 47 : 46;
        const ry = isWide ? 53 : isCool ? 42 : isFierce ? 47 : 50;

        const isGhoulLeftEye = profile.charId === 'kaneki' && side === 1;
        const useDarkSclera = mark === 'cyborg_eyes' || mark === 'majin_eyes' || isGhoulLeftEye;
        const isBlindWhite = mark === 'blind_tears';

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = useDarkSclera
          ? '#090D16'
          : mark === 'allmight_eyes'
          ? '#05070D'
          : mark === 'six_eyes'
          ? '#E0F2FE'
          : mark === 'byakugan'
          ? '#FAF5FF'
          : '#FFFFFF';
        ctx.fill();
        ctx.clip();

        if (!isBlindWhite) {
          const lidGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + 12);
          lidGrad.addColorStop(0, isCool ? 'rgba(15, 23, 42, 0.38)' : 'rgba(15, 23, 42, 0.24)');
          lidGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = lidGrad;
          ctx.fillRect(cx - rx - 4, cy - ry - 4, rx * 2 + 8, ry + 18);

          let eyeBaseHex = vividEye;
          let eyeSpecial:
            | 'normal'
            | 'rinnegan'
            | 'sharingan'
            | 'six_eyes'
            | 'byakugan'
            | 'allmight'
            | 'power' = 'normal';

          if (mark === 'sasuke_rinnegan') {
            if (side === 1) {
              eyeBaseHex = '#A855F7';
              eyeSpecial = 'rinnegan';
            } else {
              eyeBaseHex = '#EF4444';
              eyeSpecial = 'sharingan';
            }
          } else if (mark === 'kakashi_scar') {
            if (side === 1) {
              eyeBaseHex = '#EF4444';
              eyeSpecial = 'sharingan';
            } else {
              eyeBaseHex = '#1E293B';
            }
          } else if (mark === 'heterochromia') {
            eyeBaseHex = side === -1 ? '#0EA5E9' : '#64748B';
          } else if (isGhoulLeftEye || mark === 'majin_eyes') {
            eyeBaseHex = '#EF4444';
          } else if (mark === 'rinnegan') {
            eyeBaseHex = '#C084FC';
            eyeSpecial = 'rinnegan';
          } else if (mark === 'sharingan' || mark === 'sharingan_tears') {
            eyeBaseHex = '#EF4444';
            eyeSpecial = 'sharingan';
          } else if (mark === 'six_eyes') {
            eyeBaseHex = '#00D4FF';
            eyeSpecial = 'six_eyes';
          } else if (mark === 'byakugan') {
            eyeBaseHex = '#E9D5FF';
            eyeSpecial = 'byakugan';
          } else if (mark === 'allmight_eyes') {
            eyeBaseHex = '#38BDF8';
            eyeSpecial = 'allmight';
          } else if (mark === 'power_eyes') {
            eyeBaseHex = '#FACC15';
            eyeSpecial = 'power';
          }

          const irisDark = shiftHex(eyeBaseHex, -48);
          const irisLight = shiftHex(eyeBaseHex, 64);

          const ix = cx - side * 4;
          const iy = cy + (isCool ? 3 : 1);
          const irisRx = eyeSpecial === 'allmight' ? 24 : 31;
          const irisRy = eyeSpecial === 'allmight' ? 26 : isCool ? 31 : 36;

          const irisGrad = ctx.createLinearGradient(ix, iy - irisRy, ix, iy + irisRy);
          if (eyeSpecial === 'rinnegan') {
            irisGrad.addColorStop(0, '#9333EA');
            irisGrad.addColorStop(0.5, '#C084FC');
            irisGrad.addColorStop(1, '#F3E8FF');
          } else if (eyeSpecial === 'six_eyes') {
            irisGrad.addColorStop(0, '#0284C7');
            irisGrad.addColorStop(0.5, '#22D3EE');
            irisGrad.addColorStop(1, '#ECFEFF');
          } else if (eyeSpecial === 'power') {
            irisGrad.addColorStop(0, '#EF4444');
            irisGrad.addColorStop(0.55, '#FACC15');
            irisGrad.addColorStop(1, '#FEF08A');
          } else if (mark === 'rengoku_brows') {
            irisGrad.addColorStop(0, '#DC2626');
            irisGrad.addColorStop(0.55, '#F97316');
            irisGrad.addColorStop(1, '#FACC15');
          } else {
            irisGrad.addColorStop(0, irisDark);
            irisGrad.addColorStop(0.5, eyeBaseHex);
            irisGrad.addColorStop(1, irisLight);
          }
          ctx.fillStyle = irisGrad;
          ctx.beginPath();
          ctx.ellipse(ix, iy, irisRx, irisRy, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = eyeSpecial === 'byakugan' ? '#C084FC' : '#090D16';
          ctx.lineWidth = eyeSpecial === 'byakugan' ? 2.5 : 3;
          ctx.stroke();

          if (eyeSpecial === 'rinnegan') {
            ctx.strokeStyle = '#3B0764';
            ctx.lineWidth = 3.2;
            for (const rad of [24, 16, 9]) {
              ctx.beginPath();
              ctx.ellipse(ix, iy, rad, rad * 1.15, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (eyeSpecial === 'sharingan') {
            ctx.strokeStyle = '#7F1D1D';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(ix, iy, 19, 22, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#05070D';
            for (let t = 0; t < 3; t += 1) {
              const ang = (t * Math.PI * 2) / 3 - Math.PI / 2;
              ctx.beginPath();
              ctx.arc(ix + Math.cos(ang) * 18, iy + Math.sin(ang) * 20, 4.8, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (eyeSpecial === 'six_eyes') {
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3.8;
            ctx.beginPath();
            ctx.ellipse(ix, iy, 21, 25, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (eyeSpecial === 'power') {
            ctx.strokeStyle = '#7F1D1D';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(ix - 17, iy);
            ctx.lineTo(ix + 17, iy);
            ctx.moveTo(ix, iy - 19);
            ctx.lineTo(ix, iy + 19);
            ctx.stroke();
          } else if (eyeSpecial !== 'byakugan') {
            ctx.fillStyle = 'rgba(255,255,255,0.44)';
            ctx.beginPath();
            ctx.ellipse(ix, iy + 17, 18, 10, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          if (eyeSpecial !== 'byakugan' && eyeSpecial !== 'power') {
            ctx.fillStyle = eyeSpecial === 'allmight' ? '#FFFFFF' : '#05070D';
            if (mark === 'sage_eyes') {
              ctx.fillRect(ix - 17, iy - 5, 34, 10);
            } else if (mark === 'kurama_whiskers' || isDemon) {
              ctx.beginPath();
              ctx.ellipse(ix, iy, 6, 25, 0, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.ellipse(
                ix,
                iy - 1,
                eyeSpecial === 'allmight' ? 9 : 12.5,
                eyeSpecial === 'allmight' ? 10 : 15.5,
                0,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
          }

          if (eyeSpecial !== 'byakugan') {
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(ix - 11, iy - 14, 9.5, 10.5, -0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ix + 11, iy + 13, 4.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Shaped Upper Eyelash + Wing + Outer Eye Rim by eyeShape
        ctx.strokeStyle = '#070A12';
        ctx.lineWidth = isFierce || isDemon ? 11.5 : 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isCool) {
          ctx.moveTo(cx - side * 44, cy - 11);
          ctx.quadraticCurveTo(cx, cy - 32, cx + side * 47, cy - 15);
        } else if (isFierce || isDemon) {
          ctx.moveTo(cx - side * 43, cy - 6);
          ctx.quadraticCurveTo(cx, cy - 44, cx + side * 48, cy - 22);
        } else {
          ctx.moveTo(cx - side * 44, cy - 12);
          ctx.quadraticCurveTo(cx, cy - 56, cx + side * 48, cy - 17);
        }
        ctx.stroke();

        // Delicate anime double-eyelid crease line above upper lash (skin-harmonized)
        if (mark !== 'allmight_eyes') {
          ctx.strokeStyle = hexToRgba(shiftHex(richSkin, -66), 0.56);
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(cx - side * 30, cy - (isCool ? 28 : 44));
          ctx.quadraticCurveTo(cx, cy - (isCool ? 40 : 60), cx + side * 32, cy - (isCool ? 32 : 46));
          ctx.stroke();
        }

        // Crisp lower outer corner & lower lash rim (plus Levi / Hawks / Mitsuri outer accents)
        ctx.strokeStyle = '#070A12';
        ctx.lineWidth = isDemon ? 5 : 4;
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 41, 0.22 * Math.PI, 0.78 * Math.PI);
        ctx.stroke();

        if (mark === 'hawks_mark') {
          ctx.fillStyle = '#090D16';
          ctx.beginPath();
          ctx.moveTo(cx + side * 34, cy + 16);
          ctx.lineTo(cx + side * 56, cy + 12);
          ctx.lineTo(cx + side * 42, cy + 36);
          ctx.closePath();
          ctx.fill();
        } else if (mark === 'levi_eyes') {
          ctx.strokeStyle = 'rgba(51, 65, 85, 0.65)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(cx, cy + 14, 34, 0.3 * Math.PI, 0.7 * Math.PI);
          ctx.stroke();
        } else if (mark === 'mitsuri_moles') {
          ctx.fillStyle = '#3F1D1D';
          ctx.beginPath();
          ctx.arc(cx + side * 12, cy + 52, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Expressive Eyebrow (Sanji spiral, Rengoku forked flame, Rock Lee thick, or standard shaped)
        if (mark === 'sanji_brow') {
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - side * 30, cy - 52);
          ctx.quadraticCurveTo(cx, cy - 68, cx + side * 28, cy - 58);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx + side * 22, cy - 50, 10, 0, Math.PI * 1.75);
          ctx.stroke();
        } else if (mark === 'rengoku_brows') {
          ctx.strokeStyle = '#991B1B';
          ctx.lineWidth = 13;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - side * 38, cy - 42);
          ctx.quadraticCurveTo(cx, cy - 64, cx + side * 38, cy - 76);
          ctx.stroke();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(cx - side * 34, cy - 42);
          ctx.quadraticCurveTo(cx, cy - 64, cx + side * 34, cy - 74);
          ctx.stroke();
        } else if (mark !== 'no_brow_ssj3') {
          ctx.strokeStyle = browColor;
          ctx.lineWidth = mark === 'bushy_brows' ? 17 : isFierce || isDemon ? 10 : 7.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          if (isFierce || isDemon) {
            ctx.moveTo(cx - side * 38, cy - 44);
            ctx.quadraticCurveTo(cx - side * 2, cy - 64, cx + side * 37, cy - 72);
          } else if (isWide) {
            ctx.moveTo(cx - side * 34, cy - 62);
            ctx.quadraticCurveTo(cx, cy - 78, cx + side * 34, cy - 68);
          } else {
            ctx.moveTo(cx - side * 36, cy - 54);
            ctx.quadraticCurveTo(cx, cy - 72, cx + side * 36, cy - 66);
          }
          ctx.stroke();
        }

        // Character-specific per-eye scars / veins / Sukuna extra eyes
        if (side === 1 && mark === 'shanks_scar') {
          ctx.strokeStyle = '#7F1D1D';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          for (const dx of [-13, 0, 13]) {
            ctx.beginPath();
            ctx.moveTo(cx + dx - 6, cy - 52);
            ctx.lineTo(cx + dx + 6, cy + 56);
            ctx.stroke();
          }
        } else if (side === 1 && mark === 'kakashi_scar') {
          ctx.strokeStyle = '#7F1D1D';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy - 56);
          ctx.lineTo(cx + 8, cy + 56);
          ctx.stroke();
        } else if (mark === 'sharingan_tears') {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - side * 24, cy + 20);
          ctx.lineTo(cx - side * 6, cy + 68);
          ctx.stroke();
        } else if (mark === 'byakugan') {
          ctx.strokeStyle = '#6B21A8';
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + side * 44, cy - 10);
          ctx.lineTo(cx + side * 62, cy - 22);
          ctx.moveTo(cx + side * 46, cy + 6);
          ctx.lineTo(cx + side * 66, cy + 4);
          ctx.moveTo(cx + side * 44, cy + 20);
          ctx.lineTo(cx + side * 60, cy + 32);
          ctx.stroke();
        }

        if (mark === 'sukuna') {
          ctx.fillStyle = '#991B1B';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(cx + side * 4, cy + 54, 24, 11, side * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(cx + side * 4, cy + 54, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Crisp Anime Cel-Shaded Nose Bridge & Tip Shadow
    if (profile.charId !== 'krilin' && mark !== 'skull_face' && mark !== 'chopper_nose') {
      ctx.fillStyle = shiftHex(richSkin, -52);
      ctx.beginPath();
      ctx.moveTo(255, 294);
      ctx.lineTo(262, 310);
      ctx.lineTo(249, 311);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hexToRgba(skinHighlight, 0.42);
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(255, 272);
      ctx.lineTo(255, 290);
      ctx.stroke();
    } else if (mark === 'skull_face') {
      ctx.fillStyle = '#090D16';
      ctx.beginPath();
      ctx.moveTo(256, 290);
      ctx.lineTo(270, 318);
      ctx.lineTo(242, 318);
      ctx.closePath();
      ctx.fill();
    } else if (mark === 'chopper_nose') {
      ctx.fillStyle = '#FDE6C4';
      ctx.beginPath();
      ctx.ellipse(256, 332, 48, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284C7';
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(256, 308, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Expressive Character-Matched Anime Mouth + Goatee
    if (mark === 'bamboo') {
      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(206, 330);
      ctx.lineTo(306, 330);
      ctx.quadraticCurveTo(318, 330, 318, 342);
      ctx.lineTo(318, 350);
      ctx.quadraticCurveTo(318, 362, 306, 362);
      ctx.lineTo(206, 362);
      ctx.quadraticCurveTo(194, 362, 194, 350);
      ctx.lineTo(194, 342);
      ctx.quadraticCurveTo(194, 330, 206, 330);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(150, 346);
      ctx.lineTo(194, 346);
      ctx.moveTo(318, 346);
      ctx.lineTo(362, 346);
      ctx.stroke();
    } else if (mark === 'visor' || mark === 'high_collar' || mark === 'kakashi_scar') {
      ctx.fillStyle =
        profile.charId === 'mikasa'
          ? '#DC2626'
          : mark === 'kakashi_scar'
          ? '#1E293B'
          : profile.secondaryColor || '#1E293B';
      ctx.fillRect(64, 304, 384, 154);
    } else if (mark === 'skull_face') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(212, 334);
      ctx.lineTo(300, 334);
      ctx.quadraticCurveTo(314, 334, 314, 348);
      ctx.lineTo(314, 354);
      ctx.quadraticCurveTo(314, 368, 300, 368);
      ctx.lineTo(212, 368);
      ctx.quadraticCurveTo(198, 368, 198, 354);
      ctx.lineTo(198, 348);
      ctx.quadraticCurveTo(198, 334, 212, 334);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(198, 351);
      ctx.lineTo(314, 351);
      for (let tx = 216; tx <= 296; tx += 20) {
        ctx.moveTo(tx, 334);
        ctx.lineTo(tx, 368);
      }
      ctx.stroke();
    } else if (mark === 'allmight_eyes') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#05070D';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(202, 336);
      ctx.quadraticCurveTo(256, 376, 310, 336);
      ctx.quadraticCurveTo(256, 350, 202, 336);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (mark === 'shark_grin' || mark === 'power_eyes') {
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.arc(256, 338, 34, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      for (let t = -2; t <= 2; t += 1) {
        const tx = 256 + t * 11.5;
        ctx.beginPath();
        ctx.moveTo(tx - 5.5, 338);
        ctx.lineTo(tx, 352);
        ctx.lineTo(tx + 5.5, 338);
        ctx.closePath();
        ctx.fill();
      }
    } else if (mark === 'chopper_nose') {
      ctx.strokeStyle = '#3F1D1D';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(243, 338, 13, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(269, 338, 13, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (mark === 'saitama_deadpan' || eyeShape === 'deadpan') {
      ctx.strokeStyle = isNonHumanSkin ? '#1E293B' : '#3B1A1A';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(238, 346);
      ctx.lineTo(274, 346);
      ctx.stroke();
    } else if (eyeShape === 'wide' && (profile.charId === 'luffy' || profile.charId === 'gon' || profile.charId === 'naruto')) {
      // Bright beaming shonen smile
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#3B1A1A';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(222, 336);
      ctx.quadraticCurveTo(256, 366, 290, 336);
      ctx.quadraticCurveTo(256, 342, 222, 336);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (eyeShape === 'cool') {
      // Stoic composed straight anime mouth
      ctx.strokeStyle = isNonHumanSkin ? '#1E293B' : '#3B1A1A';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(236, 344);
      ctx.quadraticCurveTo(256, 348, 276, 342);
      ctx.stroke();
    } else {
      // Fierce / heroic confident smirk
      ctx.strokeStyle = isNonHumanSkin ? '#1E293B' : '#3B1A1A';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(230, 344);
      ctx.quadraticCurveTo(258, 355, 284, 336);
      ctx.stroke();
      ctx.strokeStyle = shiftHex(richSkin, -48);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(248, 363);
      ctx.lineTo(264, 363);
      ctx.stroke();
    }

    // Law's signature dark goatee + thin mustache + sideburns
    if (mark === 'mustache_beard') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(236, 356);
      ctx.lineTo(276, 356);
      ctx.lineTo(256, 396);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(148, 240);
      ctx.lineTo(156, 326);
      ctx.moveTo(364, 240);
      ctx.lineTo(356, 326);
      ctx.stroke();
    }

    // Remaining high-contrast painted forehead & cheek marks
    if (mark === 'whiskers' || mark === 'kurama_whiskers') {
      ctx.strokeStyle = mark === 'kurama_whiskers' ? '#7C2D12' : '#1E293B';
      ctx.lineWidth = mark === 'kurama_whiskers' ? 7.5 : 5.5;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (let k = -1; k <= 1; k += 1) {
          ctx.beginPath();
          ctx.moveTo(256 + side * 102, 290 + k * 14);
          ctx.quadraticCurveTo(256 + side * 128, 288 + k * 16, 256 + side * 152, 292 + k * 19);
          ctx.stroke();
        }
      }
    } else if (mark === 'luffy_scar') {
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(144, 300);
      ctx.quadraticCurveTo(176, 314, 206, 304);
      ctx.moveTo(164, 292);
      ctx.lineTo(162, 315);
      ctx.moveTo(186, 294);
      ctx.lineTo(184, 317);
      ctx.stroke();
    } else if (mark === 'tanjiro_mark') {
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.moveTo(146, 132);
      ctx.quadraticCurveTo(182, 108, 214, 138);
      ctx.quadraticCurveTo(194, 166, 158, 158);
      ctx.closePath();
      ctx.fill();
    } else if (mark === 'gaara_kanji') {
      ctx.font = '900 46px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 4;
      ctx.strokeText('愛', 186, 136);
      ctx.fillStyle = '#EF4444';
      ctx.fillText('愛', 186, 136);
    } else if (mark === 'byakugo_diamond') {
      ctx.fillStyle = '#7C3AED';
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(256, 126);
      ctx.lineTo(270, 146);
      ctx.lineTo(256, 166);
      ctx.lineTo(242, 146);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (mark === 'sukuna') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(210, 132);
      ctx.lineTo(302, 132);
      ctx.moveTo(234, 274);
      ctx.lineTo(278, 274);
      ctx.moveTo(158, 300);
      ctx.lineTo(202, 308);
      ctx.moveTo(354, 300);
      ctx.lineTo(310, 308);
      ctx.stroke();
    } else if (mark === 'third_eye') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(256, 138, 16, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(256, 138, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (mark === 'shaolin_dots') {
      ctx.fillStyle = '#78350F';
      for (let c = -1; c <= 1; c += 1) {
        ctx.beginPath();
        ctx.arc(256 + c * 24, 140, 6.5, 0, Math.PI * 2);
        ctx.arc(256 + c * 24, 164, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mark === 'sanemi_scars') {
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(156, 212);
      ctx.lineTo(212, 314);
      ctx.moveTo(210, 294);
      ctx.lineTo(314, 308);
      ctx.stroke();
    } else if (mark === 'scar' || mark === 'eye_scar') {
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(158, 196);
      ctx.lineTo(192, 300);
      ctx.stroke();
    } else if (mark === 'freckles') {
      ctx.fillStyle = '#9A3412';
      for (const side of [-1, 1]) {
        for (const [dx, dy] of [[-12, 0], [0, -7], [12, 2], [-5, 9]]) {
          ctx.beginPath();
          ctx.arc(256 + side * 98 + dx, 298 + dy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (mark === 'tear_lines') {
      ctx.strokeStyle = profile.charId === 'jiraiya' ? '#DC2626' : '#475569';
      ctx.lineWidth = profile.charId === 'jiraiya' ? 9.5 : 5.5;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256 + side * 68, 286);
        ctx.lineTo(256 + side * 66, 344);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  FACE_TEXTURE_CACHE.set(key, tex);
  return tex;
}

/**
 * Hair strand gradient texture with vibrant anime color & luminous angel-ring sheen.
 */
function getHairSheenTexture(hairHex: string, secHex?: string): THREE.CanvasTexture {
  const cCheck = new THREE.Color(hairHex || '#0B0F1A');
  const hslCheck = { h: 0, s: 0, l: 0 };
  cCheck.getHSL(hslCheck);
  const isDarkHair = hslCheck.l < 0.16;
  // Give black anime hair rich obsidian ink + crisp cool indigo cel sheen so spikes read from top-down
  const vividHair = isDarkHair
    ? '#111827'
    : boostAnimeHex(hairHex, { minSat: 0.92, minLight: 0.34, maxLight: 0.72 });
  const vividSec = secHex
    ? boostAnimeHex(secHex, { minSat: 0.92, minLight: 0.34, maxLight: 0.72 })
    : isDarkHair
    ? '#263452'
    : shiftHex(vividHair, 32);
  const key = `v10:${isDarkHair ? 'blk' : vividHair}:${vividSec}`;
  const cached = HAIR_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, isDarkHair ? '#090E18' : shiftHex(vividHair, -30));
    grad.addColorStop(0.28, vividHair);
    grad.addColorStop(0.46, isDarkHair ? '#2E4166' : shiftHex(vividHair, 44));
    grad.addColorStop(0.64, vividHair);
    grad.addColorStop(1, vividSec);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 6; x < 256; x += 12) {
      ctx.fillStyle = isDarkHair ? 'rgba(191,219,254,0.16)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect(x, 0, 2.5, 256);
      ctx.fillStyle = isDarkHair ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 6, 0, 2, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  HAIR_TEXTURE_CACHE.set(key, tex);
  return tex;
}

function getGarmentTexture(
  profile: ChibiVisualProfile,
  skinHex = '#F3BC8C',
  stageIndex = 0
): THREE.CanvasTexture {
  const { primaryColor: primaryHex, secondaryColor: secondaryHex, outfitStyle, charId } = profile;
  const vividPrimary = boostAnimeHex(primaryHex, { minSat: 0.9, minLight: 0.3, maxLight: 0.64 });
  const vividSecondary = boostAnimeHex(secondaryHex, { minSat: 0.92, minLight: 0.34, maxLight: 0.68 });
  const key = `v10:${charId}:${stageIndex}:${outfitStyle}:${vividPrimary}:${vividSecondary}:${skinHex}`;
  const cached = GARMENT_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, shiftHex(vividPrimary, 22));
    grad.addColorStop(0.5, vividPrimary);
    grad.addColorStop(1, shiftHex(vividPrimary, -24));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    if (outfitStyle === 'haori_checker') {
      if (charId === 'nezuko') {
        // Nezuko pink Asanoha geometric star kimono + red/white checkered obi + green cord
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#FCE7F3';
        ctx.lineWidth = 2.5;
        for (let y = 16; y < 256; y += 36) {
          for (let x = 16; x < 256; x += 36) {
            ctx.beginPath();
            ctx.moveTo(x, y - 14);
            ctx.lineTo(x + 12, y + 6);
            ctx.lineTo(x - 12, y + 6);
            ctx.closePath();
            ctx.stroke();
          }
        }
        // Dark brown haori outer panels
        ctx.fillStyle = '#1E1B18';
        ctx.fillRect(0, 0, 56, 256);
        ctx.fillRect(200, 0, 56, 256);
        // Red & white checkered obi belt
        for (let x = 40; x < 216; x += 16) {
          ctx.fillStyle = ((x / 16) % 2 === 0) ? '#DC2626' : '#F8FAFC';
          ctx.fillRect(x, 168, 16, 18);
          ctx.fillStyle = ((x / 16) % 2 === 1) ? '#DC2626' : '#F8FAFC';
          ctx.fillRect(x, 186, 16, 18);
        }
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(56, 164, 144, 7);
      } else {
        ctx.fillStyle = '#0F172A';
        for (let y = 0; y < 256; y += 32) {
          for (let x = 0; x < 256; x += 32) {
            if (((x + y) / 32) % 2 === 0) ctx.fillRect(x, y, 32, 32);
          }
        }
        ctx.fillStyle = '#0B0F19';
        ctx.fillRect(102, 0, 52, 256);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(96, 174, 64, 22);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(121, 36, 14, 14);
        ctx.fillRect(121, 82, 14, 14);
      }
    } else if (outfitStyle === 'haori_triangle') {
      const zGrad = ctx.createLinearGradient(0, 0, 0, 256);
      zGrad.addColorStop(0, '#FEF08A');
      zGrad.addColorStop(0.65, '#FACC15');
      zGrad.addColorStop(1, '#EA580C');
      ctx.fillStyle = zGrad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#FFFBEB';
      for (let y = 14; y < 256; y += 44) {
        for (let x = 10; x < 256; x += 44) {
          ctx.beginPath();
          ctx.moveTo(x + 15, y);
          ctx.lineTo(x + 30, y + 26);
          ctx.lineTo(x, y + 26);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(106, 0, 44, 160);
    } else if (outfitStyle === 'haori_flame') {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(104, 0, 48, 256);
      ctx.fillStyle = vividSecondary;
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 256);
        ctx.lineTo(x + 16, 145);
        ctx.lineTo(x + 32, 256);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 0, 256, 28);
    } else if (outfitStyle === 'haori_split') {
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(128, 0, 128, 256);
      ctx.fillStyle = '#FACC15';
      for (let y = 16; y < 256; y += 48) {
        for (let x = 140; x < 256; x += 48) {
          ctx.fillRect(x, y, 22, 22);
        }
      }
      ctx.fillStyle = '#F97316';
      for (let y = 40; y < 256; y += 48) {
        for (let x = 162; x < 256; x += 48) {
          ctx.fillRect(x, y, 16, 16);
        }
      }
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(112, 0, 32, 256);
    } else if (outfitStyle === 'akatsuki_cloak') {
      ctx.fillStyle = '#0E1424';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(118, 0, 20, 256);
      ctx.fillRect(0, 0, 256, 28);
      const drawCloud = (cx: number, cy: number, s: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.arc(-11, 4, 13, 0, Math.PI * 2);
        ctx.arc(8, -2, 16, 0, Math.PI * 2);
        ctx.arc(21, 6, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawCloud(56, 52, 1.15);
      drawCloud(196, 98, 1.15);
      drawCloud(66, 162, 1.05);
      drawCloud(190, 206, 1.0);
    } else if (outfitStyle === 'gi_orange') {
      ctx.fillStyle = vividSecondary;
      ctx.beginPath();
      ctx.moveTo(70, 0);
      ctx.lineTo(128, 102);
      ctx.lineTo(186, 0);
      ctx.closePath();
      ctx.fill();
      if (charId === 'goku' || charId === 'krilin' || charId === 'yamcha' || charId === 'roshi') {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(154, 72, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(143, 64);
        ctx.lineTo(165, 64);
        ctx.moveTo(145, 74);
        ctx.lineTo(163, 74);
        ctx.moveTo(154, 57);
        ctx.lineTo(154, 85);
        ctx.stroke();
      }
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 174, 256, 34);
    } else if (outfitStyle === 'gi_purple') {
      ctx.fillStyle = shiftHex(vividPrimary, -28);
      ctx.beginPath();
      ctx.moveTo(74, 0);
      ctx.lineTo(128, 92);
      ctx.lineTo(182, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 174, 256, 32);
    } else if (outfitStyle === 'saiyan_armor' || outfitStyle === 'saint_cloth') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(34, 18, 188, 152);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 11;
      ctx.strokeRect(38, 22, 180, 144);
      ctx.strokeStyle = 'rgba(15,23,42,0.34)';
      ctx.lineWidth = 4;
      for (const yRib of [74, 108, 140]) {
        ctx.beginPath();
        ctx.moveTo(46, yRib);
        ctx.lineTo(210, yRib);
        ctx.stroke();
      }
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(56, 0, 24, 72);
      ctx.fillRect(176, 0, 24, 72);
    } else if (outfitStyle === 'bio_carapace') {
      if (charId === 'freezer') {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#7E22CE';
        ctx.beginPath();
        ctx.ellipse(128, 86, 46, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(64, 144);
        ctx.lineTo(192, 144);
        ctx.moveTo(76, 172);
        ctx.lineTo(180, 172);
        ctx.stroke();
      } else if (charId === 'cell') {
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#064E3B';
        for (const [cx, cy, r] of [[52, 54, 12], [198, 62, 11], [62, 154, 10], [194, 158, 12]]) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(88, 28, 80, 116);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(102, 178, 52, 24);
      } else if (charId === 'buu') {
        ctx.fillStyle = skinHex;
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 0, 74, 178);
        ctx.fillRect(182, 0, 74, 178);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(0, 0, 74, 18);
        ctx.fillRect(182, 0, 74, 18);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 176, 256, 28);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(128, 190, 22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = vividPrimary;
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = vividSecondary;
        ctx.fillRect(68, 28, 120, 124);
        ctx.fillRect(0, 176, 256, 26);
      }
    } else if (outfitStyle === 'naruto_track') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 256, 60);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(121, 0, 14, 256);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(166, 98, 17, 0, Math.PI * 1.75);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 180, 256, 24);
    } else if (outfitStyle === 'konoha_vest') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, 256, 40);
      ctx.fillStyle = shiftHex(vividPrimary, -22);
      ctx.fillRect(46, 70, 52, 60);
      ctx.fillRect(158, 70, 52, 60);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(122, 34, 12, 222);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, 128, 17, 0, Math.PI * 1.8);
      ctx.stroke();
    } else if (outfitStyle === 'pirate_vest') {
      if (charId === 'ace') {
        ctx.fillStyle = skinHex;
        ctx.fillRect(0, 0, 256, 184);
        ctx.fillStyle = '#DC2626';
        for (let a = -3; a <= 3; a += 1) {
          ctx.beginPath();
          ctx.arc(128 + a * 18, 26 + Math.abs(a) * 3, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F97316';
        ctx.fillRect(0, 178, 256, 36);
      } else if (charId === 'inosuke') {
        ctx.fillStyle = skinHex;
        ctx.fillRect(0, 0, 256, 176);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(0, 168, 256, 46);
      } else if (charId === 'chopper') {
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(0, 0, 256, 36);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(114, 56, 28, 66);
        ctx.fillRect(95, 75, 66, 28);
      } else if (charId === 'franky') {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(128, 66, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(92, 174, 72, 34);
      } else {
        ctx.fillStyle = skinHex;
        ctx.fillRect(84, 0, 88, 186);
        if (charId === 'luffy') {
          ctx.strokeStyle = '#B91C1C';
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.moveTo(106, 44);
          ctx.lineTo(150, 94);
          ctx.moveTo(150, 44);
          ctx.lineTo(106, 94);
          ctx.stroke();
        }
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(78, 54, 7, 0, Math.PI * 2);
        ctx.arc(78, 108, 7, 0, Math.PI * 2);
        ctx.arc(178, 54, 7, 0, Math.PI * 2);
        ctx.arc(178, 108, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = vividSecondary;
        ctx.fillRect(0, 182, 256, 30);
      }
    } else if (outfitStyle === 'shihakusho') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(68, 0);
      ctx.lineTo(128, 104);
      ctx.lineTo(188, 0);
      ctx.stroke();
      ctx.strokeStyle = vividSecondary;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(220, 194);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 176, 256, 26);
    } else if (outfitStyle === 'captain_haori') {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(102, 0, 52, 256);
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 0, 256, 24);
      for (let x = 16; x < 256; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 222);
        ctx.lineTo(x + 14, 194);
        ctx.lineTo(x + 28, 222);
        ctx.lineTo(x + 14, 248);
        ctx.closePath();
        ctx.fill();
      }
    } else if (outfitStyle === 'jujutsu_uniform') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      const trimCol = profile.facialMark === 'hoodie_red' ? '#EF4444' : vividSecondary;
      ctx.fillStyle = trimCol;
      ctx.fillRect(0, 0, 256, 42);
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(86, 0);
      ctx.lineTo(128, 118);
      ctx.lineTo(170, 0);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(148, 66, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 182, 256, 22);
    } else if (outfitStyle === 'suit_dark') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(76, 0);
      ctx.lineTo(128, 112);
      ctx.lineTo(180, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(118, 0, 20, 118);
      ctx.fillRect(0, 178, 256, 26);
      ctx.fillStyle = '#FACC15';
      for (const [bx, by] of [[104, 134], [152, 134], [104, 160], [152, 160]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (outfitStyle === 'hero_suit') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      if (charId === 'saitama') {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(122, 0, 12, 168);
        ctx.beginPath();
        ctx.arc(62, 34, 14, 0, Math.PI * 2);
        ctx.arc(194, 34, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 176, 256, 26);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(108, 170, 40, 38);
      } else if (charId === 'allmight') {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(46, 0);
        ctx.lineTo(128, 112);
        ctx.lineTo(210, 0);
        ctx.lineTo(184, 0);
        ctx.lineTo(128, 76);
        ctx.lineTo(72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(0, 134, 256, 40);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(104, 170, 48, 38);
      } else {
        ctx.strokeStyle = vividSecondary;
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(44, 0);
        ctx.lineTo(128, 120);
        ctx.lineTo(212, 0);
        ctx.stroke();
        ctx.fillStyle = charId === 'deku' ? '#94A3B8' : '#F8FAFC';
        ctx.fillRect(82, 4, 92, 30);
        ctx.fillStyle = vividSecondary;
        ctx.fillRect(0, 176, 256, 30);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(108, 170, 40, 40);
      }
    } else if (outfitStyle === 'survey_corps') {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(0, 0, 256, 176);
      ctx.fillStyle = '#15803D';
      ctx.fillRect(0, 0, 256, 46);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(92, 24, 72, 152);
      ctx.fillStyle = '#451A03';
      ctx.fillRect(74, 0, 16, 256);
      ctx.fillRect(166, 0, 16, 256);
      ctx.fillRect(0, 118, 256, 16);
      ctx.fillRect(0, 176, 256, 24);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(178, 72, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfitStyle === 'shadow_coat' || outfitStyle === 'alchemist_coat') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(98, 0, 60, 256);
      ctx.strokeStyle = vividSecondary;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(68, 0);
      ctx.lineTo(114, 134);
      ctx.moveTo(188, 0);
      ctx.lineTo(142, 134);
      ctx.stroke();
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 178, 256, 26);
    } else if (outfitStyle === 'sage_robe') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      if (charId === 'sasuke') {
        ctx.fillStyle = skinHex;
        ctx.beginPath();
        ctx.moveTo(86, 0);
        ctx.lineTo(128, 92);
        ctx.lineTo(170, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7C3AED';
        ctx.fillRect(0, 166, 256, 42);
      } else if (charId === 'zoro') {
        ctx.fillStyle = '#14532D';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(0, 152, 256, 56);
        ctx.fillStyle = '#991B1B';
        ctx.fillRect(0, 172, 256, 18);
      } else {
        ctx.strokeStyle = vividSecondary;
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(60, 0);
        ctx.lineTo(128, 124);
        ctx.lineTo(196, 0);
        ctx.stroke();
        ctx.fillStyle = vividSecondary;
        for (let x = 0; x < 256; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 256);
          ctx.lineTo(x + 16, 192);
          ctx.lineTo(x + 32, 256);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (outfitStyle === 'green_spandex') {
      ctx.fillStyle = vividPrimary;
      ctx.fillRect(0, 0, 256, 256);
      // High collar & central jumpsuit zipper/seam shading
      ctx.fillStyle = shiftHex(vividPrimary, -22);
      ctx.fillRect(0, 0, 256, 26);
      ctx.fillStyle = 'rgba(15,23,42,0.45)';
      ctx.fillRect(124, 24, 8, 152);
      if (charId === 'rocklee' || charId === 'guy') {
        // Red Konoha headband-belt wrapped snugly at waist
        ctx.fillStyle = vividSecondary;
        ctx.fillRect(0, 168, 256, 36);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(98, 173, 60, 26);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(100, 175, 56, 22);
      } else {
        ctx.fillStyle = vividSecondary;
        ctx.fillRect(0, 172, 256, 30);
      }
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 3;
      for (let y = 24; y < 256; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.fillStyle = vividSecondary;
      ctx.fillRect(0, 176, 256, 28);
      ctx.strokeStyle = vividSecondary;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(72, 0);
      ctx.lineTo(128, 114);
      ctx.lineTo(184, 0);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  GARMENT_TEXTURE_CACHE.set(key, tex);
  return tex;
}

export function getSoftShadowTexture(): THREE.CanvasTexture {
  if (SHADOW_TEXTURE) return SHADOW_TEXTURE;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.96)');
    grad.addColorStop(0.42, 'rgba(2, 6, 23, 0.66)');
    grad.addColorStop(0.74, 'rgba(2, 6, 23, 0.2)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  SHADOW_TEXTURE = tex;
  return tex;
}

export function getAuraRingTexture(): THREE.CanvasTexture {
  if (AURA_RING_TEXTURE) return AURA_RING_TEXTURE;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.58, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(64, 64, 50, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  AURA_RING_TEXTURE = tex;
  return tex;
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
    ? 0.12
    : stageIndex > 0
    ? 0.08 + Math.min(0.06, stageIndex * 0.015)
    : 0.04;
  const hairTex = getHairSheenTexture(profile.hairColor, profile.hairSecondaryColor);
  const hairBump = getHairBumpTexture();
  const hairMat = makeMat('#FFFFFF', {
    map: hairTex,
    bumpMap: hairBump,
    bumpScale: 0.022,
    roughness: isDarkHair ? 0.34 : 0.28,
    metalness: 0.06,
    clearcoat: isDarkHair ? 0.3 : 0.32,
    clearcoatRoughness: 0.22,
    envMapIntensity: isDarkHair ? 0.44 : 0.44,
    emissive: isDarkHair ? '#1E293B' : vividHair,
    emissiveIntensity: glowBoost,
  });
  const secTex = profile.hairSecondaryColor
    ? getHairSheenTexture(profile.hairSecondaryColor, profile.hairColor)
    : hairTex;
  const secHairMat = profile.hairSecondaryColor
    ? makeMat('#FFFFFF', {
        map: secTex,
        bumpMap: hairBump,
        bumpScale: 0.022,
        roughness: 0.32,
        metalness: 0.06,
        clearcoat: 0.28,
        clearcoatRoughness: 0.24,
        envMapIntensity: 0.36,
        emissive: vividSecHair,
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
    // Base Goku's unmistakable asymmetric 4-left / 3-right outward curved Dragon Ball wing spikes + tall rear crest + forehead bangs
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [-0.15, 0.27, -0.02], [-1.02, 1.06, 0.98], [-0.14, 0.06, 0.42], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [-0.24, 0.17, -0.04], [-1.18, 1.16, 1.04], [-0.08, 0.08, 0.08], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [-0.26, 0.06, -0.05], [-1.1, 1.08, 1.0], [-0.04, 0.1, -0.22], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, secHairMat, [-0.25, -0.05, -0.09], [-0.94, 0.94, 0.94], [-0.08, 0.14, -0.48], true, 0);

    addPart(hairGroup, GEO.lockGokuWing, hairMat, [0.16, 0.26, -0.02], [1.04, 1.08, 1.0], [-0.14, -0.06, -0.4], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, hairMat, [0.25, 0.13, -0.04], [1.18, 1.16, 1.04], [-0.06, -0.1, 0.04], true, 0);
    addPart(hairGroup, GEO.lockGokuWing, secHairMat, [0.24, 0.0, -0.08], [1.0, 0.98, 0.96], [-0.08, -0.12, 0.34], true, 0);

    // Tall back crown spines
    addPart(hairGroup, GEO.lockSaiyanFlame, hairMat, [0.0, 0.24, -0.08], [1.02, 1.0, 1.0], [-0.42, 0, 0.04], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [-0.16, 0.14, -0.26], [-1.02, 0.96, 0.98], [-0.72, -0.2, 0.42], true, 0);
    addPart(hairGroup, GEO.lockSaiyanBroad, secHairMat, [0.16, 0.14, -0.26], [1.02, 0.96, 0.98], [-0.72, 0.2, -0.42], true, 0);
    addPart(hairGroup, GEO.lockBackLayer, hairMat, [0, 0.08, -0.28], [1.1, 0.84, 0.98], [-0.36, 0, 0], true, 0);

    // Curved Goku forehead bangs + cheek sideburns
    addPart(hairGroup, GEO.lockBangArch, hairMat, [-0.16, 0.19, 0.22], [1.02, 1.04, 1.0], [0.04, 0.12, 0.2], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.0, 0.21, 0.24], [1.04, 1.08, 1.0], [0.06, -0.02, -0.04], true, 0);
    addPart(hairGroup, GEO.lockBangArch, hairMat, [0.15, 0.19, 0.22], [-1.0, 1.02, 1.0], [0.04, -0.12, -0.18], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [-0.34, 0.04, 0.08], [-0.9, 0.86, 0.9], [0.04, 0, 0.08], true, 0);
    addPart(hairGroup, GEO.lockSideCurl, hairMat, [0.34, 0.04, 0.08], [0.9, 0.86, 0.9], [0.04, 0, -0.08], true, 0);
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
      bumpMap: getHairBumpTexture(),
      bumpScale: 0.008,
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

function getTobiMaskTexture(): THREE.CanvasTexture {
  const key = 'tobi_mask_swirl_v1';
  const cached = GARMENT_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F97316';
    ctx.fillRect(0, 0, 256, 256);

    // Concentric vortex ridges radiating around right eye hole
    const ex = 156;
    const ey = 114;
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 4;
    for (let r = 18; r <= 125; r += 16) {
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 8; a += 1) {
      const ang = (a * Math.PI * 2) / 8;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(ang) * 14, ey + Math.sin(ang) * 14);
      ctx.quadraticCurveTo(
        ex + Math.cos(ang + 0.45) * 65,
        ey + Math.sin(ang + 0.45) * 65,
        ex + Math.cos(ang + 0.85) * 125,
        ey + Math.sin(ang + 0.85) * 125
      );
      ctx.stroke();
    }
    // Eye peephole with glowing crimson Sharingan
    ctx.fillStyle = '#05070D';
    ctx.beginPath();
    ctx.arc(ex, ey, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(ex, ey, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  GARMENT_TEXTURE_CACHE.set(key, tex);
  return tex;
}

function getHeadbandPlateTexture(isRogue: boolean): THREE.CanvasTexture {
  const key = `headband_plate_v1:${isRogue ? 'rogue' : 'leaf'}`;
  const cached = GARMENT_TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 120, 56);
    // Konoha-inspired spiral mark
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 34, 13, 0, Math.PI * 1.75);
    ctx.lineTo(78, 18);
    ctx.stroke();
    if (isRogue) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(14, 32);
      ctx.lineTo(114, 32);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  GARMENT_TEXTURE_CACHE.set(key, tex);
  return tex;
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
    const plateMat = makeMat('#FFFFFF', {
      map: getHeadbandPlateTexture(isRogue),
      roughness: 0.2,
      metalness: 0.85,
    });
    addPart(headGroup, GEO.torus, bandMat, [0, 0.21, -0.02], [0.405, 0.405, 0.24], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.lapel, plateMat, [0, 0.21, 0.372], [1.85, 0.28, 0.85], [0, 0, Math.PI / 2]);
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
    const tobiMat = makeMat('#FFFFFF', {
      map: getTobiMaskTexture(),
      roughness: 0.32,
      clearcoat: 0.45,
    });
    addPart(headGroup, GEO.head, tobiMat, [0, 0, 0.03], [1.05, 1.02, 0.98]);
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
  const handY = -0.25;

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

  // 5. Sculpted Stylized Archero 2-Head Mini-3D Anime Body & Head
  const proceduralGroup = new THREE.Group();
  bodyPivot.add(proceduralGroup);

  const richSkinHex = boostSkinToneHex(profile.skinColor);
  const vividPrimary = boostAnimeHex(profile.primaryColor, { minSat: 0.9, minLight: 0.3, maxLight: 0.64 });
  const vividSecondary = boostAnimeHex(profile.secondaryColor, { minSat: 0.92, minLight: 0.34, maxLight: 0.68 });

  const garmentTex = getGarmentTexture(profile, richSkinHex, stageIndex);
  const faceTex = getChibiFaceTexture(profile, stageIndex);

  const headSkinMat = makeMat('#FFFFFF', {
    map: faceTex,
    roughness: 0.68,
    metalness: 0.0,
    clearcoat: 0.0,
    envMapIntensity: 0.14,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
  headSkinMat.userData.isFaceSkin = true;
  const skinMat = makeMat(richSkinHex, {
    roughness: 0.68,
    metalness: 0.0,
    clearcoat: 0.0,
    envMapIntensity: 0.14,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
  const neckShadowSkinMat = makeMat(shiftHex(richSkinHex, -28), {
    roughness: 0.72,
    metalness: 0.0,
    envMapIntensity: 0.1,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
  const primaryMat = makeMat('#FFFFFF', {
    map: garmentTex,
    roughness: 0.56,
    metalness: 0.06,
    envMapIntensity: 0.34,
    emissive: vividPrimary,
    emissiveIntensity: 0.07,
  });
  const secondaryMat = makeMat(vividSecondary, {
    roughness: 0.38,
    metalness: 0.2,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.4,
    emissive: vividSecondary,
    emissiveIntensity: 0.08,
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
  const soleMat = makeMat('#111827', {
    roughness: 0.7,
    metalness: 0.08,
    envMapIntensity: 0.24,
  });

  // Per-character anime limb material separation (never slap torso V-neck/belt texture onto arms/legs)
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
  const shortSleeveCapMat = makeMat(vividPrimary, { roughness: 0.5, metalness: 0.06, envMapIntensity: 0.36 });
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
    cid === 'saitama'
      ? '#DC2626'
      : cid === 'luffy'
      ? '#B45309'
      : cid === 'rocklee' || cid === 'naruto' || cid === 'sasuke' || isHaoriStyle
      ? '#0F172A'
      : null;
  const finalBootMat = bootOverrideHex
    ? makeMat(bootOverrideHex, { roughness: 0.38, metalness: 0.14, clearcoat: 0.18 })
    : bootMat;

  // Anatomical build multipliers for torso, shoulders, neck, limbs & true 3D chibi ~42-48% head height ratio
  const isMuscular = build === 'muscular' || Boolean(profile.bulky);
  const isSlender = build === 'slender';
  const isTall = build === 'heroic_tall';
  const torsoScaleX = isMuscular ? 1.08 : isSlender ? 0.86 : isTall ? 0.96 : 1.0;
  const torsoScaleY = isTall ? 0.94 : isMuscular ? 0.9 : 0.86;
  const legScaleX = isMuscular ? 1.06 : isSlender ? 0.88 : 1.0;
  const legScaleY = isTall ? 0.94 : isMuscular ? 0.88 : 0.86;
  const legHipX = isSlender ? 0.125 : isMuscular ? 0.158 : 0.142;
  const torsoYPos = isTall ? 0.65 : isMuscular ? 0.63 : 0.61;
  const shoulderYPos = isTall ? 0.84 : isMuscular ? 0.81 : 0.79;
  const headYPos = isTall ? 1.48 : isMuscular ? 1.43 : 1.39;

  // Compact Chibi Legs + Anime Footwear + Leg Warmers / Shin Wraps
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

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-legHipX, isTall ? 0.4 : 0.37, 0);
  addPart(leftLeg, legGeo, pantsMat, [0, 0, 0], [legScaleX, legScaleY, legScaleX]);
  if (legWarmerMat) {
    addPart(leftLeg, GEO.bracer, legWarmerMat, [0, -0.185, 0], [1.08, 1.42, 1.08]);
  }
  addPart(leftLeg, GEO.boot, finalBootMat, [0, -0.285, 0.045], [legScaleX * 1.02, 0.96, 1.1]);
  addPart(leftLeg, GEO.bootSole, soleMat, [0, -0.34, 0.048], [legScaleX * 1.02, 0.96, 1.12]);
  addPart(leftLeg, GEO.torus, trimGlowMat, [0, -0.22, 0.0], [0.118, 0.118, 0.092], [Math.PI / 2, 0, 0]);
  proceduralGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(legHipX, isTall ? 0.4 : 0.37, 0);
  addPart(rightLeg, legGeo, pantsMat, [0, 0, 0], [legScaleX, legScaleY, legScaleX]);
  if (legWarmerMat) {
    addPart(rightLeg, GEO.bracer, legWarmerMat, [0, -0.185, 0], [1.08, 1.42, 1.08]);
  }
  addPart(rightLeg, GEO.boot, finalBootMat, [0, -0.285, 0.045], [legScaleX * 1.02, 0.96, 1.1]);
  addPart(rightLeg, GEO.bootSole, soleMat, [0, -0.34, 0.048], [legScaleX * 1.02, 0.96, 1.12]);
  addPart(rightLeg, GEO.torus, trimGlowMat, [0, -0.22, 0.0], [0.118, 0.118, 0.092], [Math.PI / 2, 0, 0]);
  proceduralGroup.add(rightLeg);

  // Contoured Anime Torso + Sculpted Belt Buckle + Clothes Layers
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, torsoYPos, 0);
  const torsoGeo = isMuscular ? GEO.torsoBulky : GEO.torso;
  const torsoW = isMuscular ? 0.35 : isSlender ? 0.24 : 0.28;
  addPart(torsoGroup, torsoGeo, primaryMat, [0, 0, 0], [torsoScaleX, torsoScaleY, isSlender ? 0.88 : 0.98]);
  addPart(torsoGroup, GEO.torus, secondaryMat, [0, -0.1, 0], [torsoW * 0.94, torsoW * 0.8, 0.22], [Math.PI / 2, 0, 0]);
  addPart(torsoGroup, GEO.beltBuckle, trimGlowMat, [0, -0.1, 0.235 * (isSlender ? 0.9 : 1.0)], [1.0, 1.0, 1.0]);
  addPart(torsoGroup, GEO.octa, trimGlowMat, [0, -0.1, 0.26 * (isSlender ? 0.9 : 1.0)], [0.038, 0.038, 0.025], undefined, false);
  addPart(torsoGroup, GEO.torus, secondaryMat, [0, 0.23, 0.01], [0.165, 0.165, 0.115], [Math.PI / 2, 0, 0]);

  // Differentiated short 3D chibi neck bridging torso collar to jaw + soft under-chin contact occlusion band
  const neckW = isMuscular ? 1.08 : isSlender ? 0.86 : 0.96;
  const neckY = 0.295 * (torsoScaleY / 0.86);
  addPart(torsoGroup, GEO.neck, skinMat, [0, neckY, 0.01], [neckW, 1.06, neckW], undefined, true, 0.008);
  addPart(torsoGroup, GEO.torus, neckShadowSkinMat, [0, neckY + 0.09, 0.018], [0.095 * neckW, 0.095 * neckW, 0.042], [Math.PI / 2, 0, 0], false);

  if (cid === 'rocklee' || cid === 'guy') {
    const konohaPlateMat = makeMat('#CBD5E1', { roughness: 0.2, metalness: 0.82 });
    addPart(torsoGroup, GEO.beltBuckle, konohaPlateMat, [0, -0.095, 0.248], [1.22, 0.92, 0.9]);
  }

  if (
    profile.outfitStyle === 'saiyan_armor' ||
    profile.outfitStyle === 'saint_cloth' ||
    profile.outfitStyle === 'bio_carapace'
  ) {
    addPart(torsoGroup, GEO.pauldron, secondaryMat, [-torsoW * 0.9, 0.19, 0], [1.1, 0.9, 1.0], [0, 0, 0.2]);
    addPart(torsoGroup, GEO.pauldron, secondaryMat, [torsoW * 0.9, 0.19, 0], [-1.1, 0.9, 1.0], [0, 0, -0.2]);
    addPart(torsoGroup, GEO.collar, secondaryMat, [0, 0.1, 0.02], [1.15, 0.85, 1.0]);
  } else if (
    profile.outfitStyle === 'akatsuki_cloak' ||
    profile.outfitStyle === 'captain_haori' ||
    profile.outfitStyle === 'shadow_coat' ||
    profile.outfitStyle === 'alchemist_coat' ||
    profile.outfitStyle === 'sage_robe'
  ) {
    const skirtGeo = profile.bulky ? GEO.coatSkirtBulky : GEO.coatSkirt;
    addPart(torsoGroup, skirtGeo, primaryMat, [0, -0.1, -0.02], [1.0, 0.78, 1.0]);
    const collarMat =
      profile.outfitStyle === 'akatsuki_cloak' ? secondaryMat : primaryMat;
    addPart(torsoGroup, GEO.collar, collarMat, [0, 0.2, -0.02], [1.02, 0.92, 1.02]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [-torsoW * 0.56, 0.0, 0.2], [1.0, 0.82, 1.0], [0.06, 0.24, 0.06]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [torsoW * 0.56, 0.0, 0.2], [-1.0, 0.82, 1.0], [0.06, -0.24, -0.06]);
  } else if (
    profile.outfitStyle === 'haori_checker' ||
    profile.outfitStyle === 'haori_triangle' ||
    profile.outfitStyle === 'haori_flame' ||
    profile.outfitStyle === 'haori_split' ||
    profile.outfitStyle === 'pirate_vest'
  ) {
    const skirtGeo = profile.bulky ? GEO.coatSkirtBulky : GEO.coatSkirt;
    addPart(torsoGroup, skirtGeo, primaryMat, [0, -0.09, -0.02], [0.96, 0.72, 0.96]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [-torsoW * 0.58, 0.02, 0.19], [1.05, 0.8, 1.05], [0.04, 0.22, 0.06]);
    addPart(torsoGroup, GEO.lapel, primaryMat, [torsoW * 0.58, 0.02, 0.19], [-1.05, 0.8, 1.05], [0.04, -0.22, -0.06]);
  } else if (
    profile.outfitStyle === 'gi_orange' ||
    profile.outfitStyle === 'gi_purple'
  ) {
    addPart(torsoGroup, GEO.lapel, secondaryMat, [0.1, -0.17, 0.23], [0.85, 0.45, 0.7], [-0.12, 0, -0.22]);
    addPart(torsoGroup, GEO.lapel, secondaryMat, [-0.04, -0.18, 0.23], [0.85, 0.42, 0.7], [-0.1, 0, 0.24]);
  } else if (profile.outfitStyle === 'jujutsu_uniform') {
    addPart(torsoGroup, GEO.collar, secondaryMat, [0, 0.19, -0.01], [0.98, 0.88, 0.98]);
  }
  buildBackGear3D(torsoGroup, profile);

  // Iconic 3D neck scarf / high collar (Mikasa crimson scarf, Byakuya scarf, Inumaki collar, Yuji red hoodie)
  if (profile.facialMark === 'high_collar') {
    const scarfColor =
      profile.charId === 'mikasa'
        ? '#DC2626'
        : profile.charId === 'byakuya'
        ? '#E2E8F0'
        : profile.secondaryColor || '#1E293B';
    const scarfMat = makeMat(scarfColor, { roughness: 0.58 });
    addPart(torsoGroup, GEO.torus, scarfMat, [0, 0.25, 0.02], [0.22, 0.22, 0.24], [Math.PI / 2, 0, 0]);
    if (profile.charId === 'mikasa' || profile.charId === 'byakuya') {
      addPart(torsoGroup, GEO.lapel, scarfMat, [0.12, 0.06, -0.24], [1.1, 0.72, 1.0], [0.35, 0, -0.22]);
    }
  } else if (profile.facialMark === 'hoodie_red') {
    const hoodieMat = makeMat('#EF4444', { roughness: 0.48, emissive: '#DC2626', emissiveIntensity: 0.16 });
    addPart(torsoGroup, GEO.torus, hoodieMat, [0, 0.23, -0.02], [0.22, 0.22, 0.16], [Math.PI / 2 - 0.18, 0, 0]);
    addPart(torsoGroup, GEO.collar, hoodieMat, [0, 0.2, -0.06], [1.04, 0.78, 1.04]);
  }

  // Canonical Piccolo weighted white shoulder pauldrons & Freezer purple bio-domes
  if (profile.charId === 'piccolo') {
    const pPadMat = makeMat('#F8FAFC', { roughness: 0.24, metalness: 0.18, clearcoat: 0.3 });
    addPart(torsoGroup, GEO.pauldron, pPadMat, [-torsoW * 0.96, 0.2, 0], [1.22, 0.95, 1.08], [0, 0, 0.18]);
    addPart(torsoGroup, GEO.pauldron, pPadMat, [torsoW * 0.96, 0.2, 0], [-1.22, 0.95, 1.08], [0, 0, -0.18]);
  } else if (profile.charId === 'freezer') {
    const bioDomeMat = makeMat('#7E22CE', { roughness: 0.16, metalness: 0.35, clearcoat: 0.72 });
    addPart(torsoGroup, GEO.bevelDisc, bioDomeMat, [-torsoW * 0.88, 0.17, 0.02], [0.1, 0.11, 0.1]);
    addPart(torsoGroup, GEO.bevelDisc, bioDomeMat, [torsoW * 0.88, 0.17, 0.02], [0.1, 0.11, 0.1]);
  }

  // Keep authentic character shoulders intact; mark bosses & casters cleanly without overriding outfits
  if (!isPlayer) {
    if (isBoss) {
      const bossHornMat = makeMat('#FACC15', {
        roughness: 0.2,
        metalness: 0.78,
        clearcoat: 0.55,
        emissive: '#EF4444',
        emissiveIntensity: 0.34,
      });
      addPart(torsoGroup, GEO.lockSpikeOut, bossHornMat, [-0.36, 0.24, -0.06], [-0.74, 0.82, 0.74], [0, 0, 0.42]);
      addPart(torsoGroup, GEO.lockSpikeOut, bossHornMat, [0.36, 0.24, -0.06], [0.74, 0.82, 0.74], [0, 0, -0.42]);
    } else if (enemyRole === 'dasher') {
      const speedTrailMat = makeMat('#F59E0B', {
        roughness: 0.24,
        emissive: '#F59E0B',
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.8,
      });
      addPart(torsoGroup, GEO.torus, speedTrailMat, [0, -0.18, -0.02], [0.34, 0.34, 0.07], [Math.PI / 2, 0, 0], false);
      addPart(torsoGroup, GEO.lapel, speedTrailMat, [-0.28, 0.16, -0.18], [-0.7, 0.65, 0.7], [-0.45, 0, 0.45], false);
      addPart(torsoGroup, GEO.lapel, speedTrailMat, [0.28, 0.16, -0.18], [0.7, 0.65, 0.7], [-0.45, 0, -0.45], false);
    }
  }

  proceduralGroup.add(torsoGroup);

  // Articulated Anime Arms + Short Sleeve Caps / Forearm Bandages & Bracers + Fists
  const shoulderX = isMuscular ? 0.385 : isSlender ? 0.255 : isTall ? 0.315 : 0.305;
  const armGeo = isMuscular ? GEO.armBulky : GEO.arm;
  const armWScale = isMuscular ? 1.12 : isSlender ? 0.84 : 1.02;
  const armHScale = isTall ? 0.88 : 0.8;
  const bracerScale = isMuscular ? 1.18 : isSlender ? 0.84 : 1.0;

  const leftArm = new THREE.Group();
  leftArm.position.set(-shoulderX, shoulderYPos, 0);
  addPart(leftArm, armGeo, sleeveMat, [0, 0, 0], [armWScale, armHScale, armWScale]);
  if (isShortSleeveGi && !isBareTorsoArm) {
    addPart(leftArm, GEO.armSleeveCap, shortSleeveCapMat, [0, 0.015, 0], [armWScale, 0.96, armWScale]);
  }
  addPart(leftArm, GEO.bracer, armBracerMat, [0, -0.145, 0], [bracerScale, cid === 'rocklee' ? 1.24 : 0.92, bracerScale]);
  addPart(leftArm, GEO.torus, trimGlowMat, [0, -0.195, 0], [0.1, 0.1, 0.08], [Math.PI / 2, 0, 0]);
  addPart(leftArm, GEO.fist, fistMat, [0, -0.245, 0.01], [armWScale, armWScale, armWScale]);
  proceduralGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderX, shoulderYPos, 0);
  addPart(rightArm, armGeo, sleeveMat, [0, 0, 0], [armWScale, armHScale, armWScale]);
  if (isShortSleeveGi && !isBareTorsoArm) {
    addPart(rightArm, GEO.armSleeveCap, shortSleeveCapMat, [0, 0.015, 0], [armWScale, 0.96, armWScale]);
  }
  addPart(rightArm, GEO.bracer, armBracerMat, [0, -0.145, 0], [bracerScale, cid === 'rocklee' ? 1.24 : 0.92, bracerScale]);
  addPart(rightArm, GEO.torus, trimGlowMat, [0, -0.195, 0], [0.1, 0.1, 0.08], [Math.PI / 2, 0, 0]);
  addPart(rightArm, GEO.fist, fistMat, [0, -0.245, 0.01], [armWScale, armWScale, armWScale]);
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
    addPart(rightArm, GEO.octa, casterOrbMat, [0.16, -0.18, 0.16], [0.11, 0.14, 0.11], undefined, false);
    addPart(rightArm, GEO.torus, casterOrbMat, [0.16, -0.18, 0.16], [0.14, 0.14, 0.05], [Math.PI / 2, 0.3, 0], false);
  }
  proceduralGroup.add(rightArm);

  // Anatomical Anime Chibi Head (4 non-round sculpted jaw/cheekbone variants, outward normals, ~42-48% chibi head ratio)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, headYPos, 0);
  const headScaleFactor = isMuscular ? 0.92 : isTall ? 0.945 : isSlender ? 0.95 : 0.94;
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

  // Sculpted 3D Anime Nose Wedge & Expressive 3D Eyebrow Relief (reads crisply from 51.5 deg overhead camera)
  if (profile.facialMark === 'long_nose') {
    addPart(headGroup, GEO.lockHornCurved, skinMat, [0, -0.06, 0.35], [0.55, 0.75, 0.55], [Math.PI * 0.45, 0, 0]);
  } else if (profile.facialMark === 'chopper_nose') {
    const blueNoseMat = makeMat('#0284C7', { roughness: 0.34, emissive: '#0284C7', emissiveIntensity: 0.18 });
    addPart(headGroup, GEO.bevelDisc, blueNoseMat, [0, -0.075, 0.355], [0.052, 0.06, 0.045], [Math.PI / 2, 0, 0], false);
  } else if (profile.charId !== 'krilin' && profile.facialMark !== 'skull_face' && profile.headgear !== 'tobi_mask' && profile.headgear !== 'boar_mask') {
    addPart(headGroup, GEO.noseWedge, skinMat, [0, -0.072, 0.348], [1.0, 1.0, 1.0], [-0.14, 0, 0], false);
  }

  if (
    profile.facialMark !== 'no_brow_ssj3' &&
    profile.facialMark !== 'saitama_deadpan' &&
    profile.facialMark !== 'skull_face' &&
    profile.headgear !== 'blindfold' &&
    profile.headgear !== 'tobi_mask' &&
    profile.headgear !== 'boar_mask'
  ) {
    const browColorHex =
      profile.facialMark === 'rengoku_brows'
        ? '#DC2626'
        : profile.facialMark === 'bushy_brows' ||
          new THREE.Color(profile.hairColor || '#1E293B').getHSL({ h: 0, s: 0, l: 0 }).l < 0.18
        ? '#070A12'
        : shiftHex(boostAnimeHex(profile.hairColor), -18);
    const browMat3D = makeMat(browColorHex, { roughness: 0.38 });
    const eyeShape = profile.eyeShape || 'heroic';
    const browTilt =
      eyeShape === 'fierce' || eyeShape === 'demon'
        ? 0.24
        : eyeShape === 'cool'
        ? 0.1
        : eyeShape === 'wide'
        ? -0.14
        : 0.14;
    const browThickY = profile.facialMark === 'bushy_brows' ? 1.85 : profile.facialMark === 'rengoku_brows' ? 1.55 : 1.05;
    addPart(headGroup, GEO.browStrip, browMat3D, [-0.125, 0.122, 0.334], [1.02, browThickY, 1.0], [-0.08, -0.18, -browTilt], false);
    addPart(headGroup, GEO.browStrip, browMat3D, [0.125, 0.122, 0.334], [-1.02, browThickY, 1.0], [-0.08, 0.18, browTilt], false);
  }

  if (profile.facialMark === 'tanjiro_mark') {
    const hanaMat = makeMat('#F8FAFC', {});
    const sunMat = makeMat('#EF4444', { emissive: '#EF4444', emissiveIntensity: 0.4 });
    for (const side of [-1, 1]) {
      addPart(headGroup, GEO.lapel, hanaMat, [side * 0.42, -0.18, 0.02], [0.35, 0.22, 0.7], [0, Math.PI / 2, 0], false);
      addPart(headGroup, GEO.octa, sunMat, [side * 0.435, -0.16, 0.02], [0.02, 0.028, 0.02], undefined, false);
    }
  } else if (profile.facialMark === 'beard_white' || profile.facialMark === 'beard_flame') {
    const beardMat = makeMat(profile.facialMark === 'beard_flame' ? '#FF7A00' : '#F8FAFC', {
      emissive: profile.facialMark === 'beard_flame' ? '#FF6B00' : '#E2E8F0',
      emissiveIntensity: profile.facialMark === 'beard_flame' ? 0.52 : 0.16,
    });
    addPart(headGroup, GEO.lockBangForehead, beardMat, [0, -0.16, 0.24], [1.65, 1.0, 1.2], [0.22, 0, 0]);
  }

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
    ...GARMENT_TEXTURE_CACHE.values(),
    ...FACE_TEXTURE_CACHE.values(),
    ...HAIR_TEXTURE_CACHE.values(),
    ...(HAIR_BUMP_TEXTURE ? [HAIR_BUMP_TEXTURE] : []),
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
