// Morphing needs every shape to have the SAME points, so a point can slide
// from its place on one shape to its place on the next.
// We use one sphere grid for all of them: each grid point has an angle around
// (theta, 0..2π) and a height angle (phi, -π/2 at the bottom .. π/2 at the top).
// For every shape we work out where that grid point sits on the shape's surface.
import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  Vector3,
} from "three";

// Convex shapes: from the centre, go out in the grid point's direction until
// you hit the surface. Those are made from three.js's own geometries.
const CONVEX: Record<string, () => BufferGeometry> = {
  box: () => new BoxGeometry(2, 2, 2),
  cone: () => new ConeGeometry(1.2, 2.4, 32),
  cylinder: () => new CylinderGeometry(1, 1, 2.2, 32),
  octahedron: () => new OctahedronGeometry(1.5),
  dodecahedron: () => new DodecahedronGeometry(1.4),
  icosahedron: () => new IcosahedronGeometry(1.4),
};

type Plane = { normal: Vector3; distance: number };

// Every triangle of a convex geometry lies on a flat plane: its direction (normal)
// and its distance from the centre.
function planesOf(geometry: BufferGeometry): Plane[] {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = flat.getAttribute("position");
  const planes: Plane[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const a = new Vector3().fromBufferAttribute(p, i);
    const b = new Vector3().fromBufferAttribute(p, i + 1);
    const c = new Vector3().fromBufferAttribute(p, i + 2);
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    if (normal.length() < 1e-9) continue; // a squashed triangle (cone tip): skip
    normal.normalize();
    planes.push({ normal, distance: normal.dot(a) });
  }
  return planes;
}

// How far from the centre, in direction dir, the convex surface is:
// the nearest plane that the direction runs into.
function distanceToSurface(planes: Plane[], dir: Vector3) {
  let nearest = Infinity;
  for (const plane of planes) {
    const facing = plane.normal.dot(dir);
    if (facing > 1e-6) nearest = Math.min(nearest, plane.distance / facing);
  }
  return nearest;
}

// The centre line of the torus knot (same formula as three.js's TorusKnotGeometry, p = 2, q = 3).
function knotCurve(t: number) {
  const cs = Math.cos(1.5 * t);
  return new Vector3(
    0.9 * (2 + cs) * 0.5 * Math.cos(t),
    0.9 * (2 + cs) * 0.5 * Math.sin(t),
    0.9 * Math.sin(1.5 * t) * 0.5
  );
}

// Where one grid point (theta, phi) sits on the chosen shape.
function pointOn(shape: string, theta: number, phi: number, planes: Plane[] | null) {
  const dir = new Vector3(Math.cos(phi) * Math.cos(theta), Math.sin(phi), Math.cos(phi) * Math.sin(theta));

  if (shape === "sphere") return dir.multiplyScalar(1.3);

  if (shape === "torus") {
    // Around the ring = theta. Around the tube = phi stretched to a full circle:
    // the sphere's equator becomes the outside of the donut, both poles the inside.
    const ring = 1.1;
    const tube = 0.45;
    const a = phi * 2;
    const r = ring + tube * Math.cos(a);
    return new Vector3(r * Math.cos(theta), tube * Math.sin(a), r * Math.sin(theta));
  }

  if (shape === "torusKnot") {
    // Along the knot = theta, around the tube = phi stretched to a full circle.
    const t = theta * 2;
    const here = knotCurve(t);
    const ahead = knotCurve(t + 0.01);
    const forward = ahead.clone().sub(here);
    const side = forward.clone().cross(ahead.clone().add(here)).normalize();
    const up = side.clone().cross(forward).normalize();
    const a = phi * 2;
    return here.add(up.multiplyScalar(0.3 * Math.cos(a))).add(side.multiplyScalar(0.3 * Math.sin(a)));
  }

  // Convex shapes.
  return dir.multiplyScalar(distanceToSurface(planes!, dir));
}

// All grid points of the base sphere placed on the chosen shape, as [x, y, z, x, y, z, ...].
// uv comes from the base sphere: u = around (0..1), v = up (0 at the bottom, 1 at the top).
export function positionsFor(shape: string, uv: ArrayLike<number>) {
  const planes = CONVEX[shape] ? planesOf(CONVEX[shape]()) : null;
  const count = uv.length / 2;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = uv[i * 2] * Math.PI * 2;
    const phi = (uv[i * 2 + 1] - 0.5) * Math.PI;
    const p = pointOn(shape, theta, phi, planes);
    positions.set([p.x, p.y, p.z], i * 3);
  }
  return positions;
}
