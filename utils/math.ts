import { QubitState, Complex, GateType } from '../types';

// ==========================================
// Complex Number Helpers
// ==========================================

export const addComplex = (a: Complex, b: Complex): Complex => ({
  re: a.re + b.re,
  im: a.im + b.im
});

export const multiplyComplex = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re
});

// Calculate magnitude squared |c|^2
export const magSq = (c: Complex): number => c.re * c.re + c.im * c.im;

export const formatComplex = (c: Complex, precision = 2): string => {
  const re = c.re;
  const im = c.im;

  const formatNum = (n: number) => {
    if (Math.abs(n) < 1e-5) return "0";
    // Remove trailing zeros
    return parseFloat(n.toFixed(precision)).toString();
  }

  const rStr = formatNum(re);
  const iStr = formatNum(Math.abs(im));

  // Determine the imaginary part string (handle "1i" -> "i")
  const iPart = iStr === "1" ? "i" : `${iStr}i`;

  if (Math.abs(im) < 1e-5) return rStr;
  if (Math.abs(re) < 1e-5) return `${im < 0 ? '-' : ''}${iPart}`;

  return `${rStr}${im >= 0 ? '+' : '-'}${iPart}`;
};

// ==========================================
// Bloch Sphere Conversions
// ==========================================

/**
 * Converts a quantum state (alpha, beta) directly to a Bloch vector (x, y, z).
 * x = 2Re(alpha* beta)
 * y = 2Im(alpha* beta)
 * z = |alpha|^2 - |beta|^2
 */
export const stateToBlochVector = (alpha: Complex, beta: Complex) => {
  // Conjugate of alpha
  const alphaConj = { re: alpha.re, im: -alpha.im };

  // term = alpha* beta
  const term = multiplyComplex(alphaConj, beta);

  const x = 2 * term.re;
  const y = 2 * term.im;
  const z = magSq(alpha) - magSq(beta);

  return { x, y, z };
};

/**
 * Converts Bloch angles (Theta/Phi) into Quantum State amplitudes (alpha/beta)
 * Alpha = cos(theta/2)
 * Beta = e^(i*phi) * sin(theta/2)
 */
export const sphericalToState = (theta: number, phi: number): QubitState => {
  const alphaVal = Math.cos(theta / 2);
  const sinHalfTheta = Math.sin(theta / 2);

  // Euler's formula: e^(ix) = cos(x) + i*sin(x)
  const betaRe = sinHalfTheta * Math.cos(phi);
  const betaIm = sinHalfTheta * Math.sin(phi);

  return {
    alpha: { re: alphaVal, im: 0 },
    beta: { re: betaRe, im: betaIm },
    theta,
    phi
  };
};

/**
 * Converts Bloch angles to 3D Cartesian (Unit Sphere)
 */
export const sphericalToCartesian = (theta: number, phi: number) => {
  return {
    x: Math.sin(theta) * Math.cos(phi),
    y: Math.sin(theta) * Math.sin(phi),
    z: Math.cos(theta)
  };
};

/**
 * Converts Cartesian (x, y, z) back to Theta/Phi for display
 */
export const cartesianToSpherical = (x: number, y: number, z: number) => {
  const r = Math.sqrt(x * x + y * y + z * z);
  const clampedZ = Math.max(-1, Math.min(1, z / (r || 1))); // Avoid NaN

  const theta = Math.acos(clampedZ);
  let phi = Math.atan2(y, x);

  if (phi < 0) phi += 2 * Math.PI;

  return { theta, phi };
};

// ==========================================
// 3D Geometry & Projection
// ==========================================

// Global view constants so projection and unprojection match
export const VIEW_AZ = -Math.PI / 4; // Azimuth: -45 deg (Rotate around Z)
export const VIEW_EL = 0.25;         // Elevation: ~15 deg (Tilt X axis)

/**
 * Rotates a vector (px, py, pz) around an axis (ax, ay, az) by angle.
 * Uses Rodrigues' rotation formula.
 */
export const rotateVector = (
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  angle: number
) => {
  const alen = Math.sqrt(ax * ax + ay * ay + az * az);
  if (alen < 0.0001) return { x: px, y: py, z: pz };
  const u = { x: ax / alen, y: ay / alen, z: az / alen };

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const dot = px * u.x + py * u.y + pz * u.z;

  // Cross product (k x V)
  const crossX = u.y * pz - u.z * py;
  const crossY = u.z * px - u.x * pz;
  const crossZ = u.x * py - u.y * px;

  return {
    x: px * cosA + crossX * sinA + u.x * dot * (1 - cosA),
    y: py * cosA + crossY * sinA + u.y * dot * (1 - cosA),
    z: pz * cosA + crossZ * sinA + u.z * dot * (1 - cosA)
  };
};

/**
 * Projects 3D point to 2D SVG canvas using Rigid Body Rotation + Orthographic Projection.
 */
export const project3DTo2D = (x: number, y: number, z: number, radius: number, cx: number, cy: number) => {
  // 1. Azimuth Rotation (around Z axis)
  const cosAz = Math.cos(VIEW_AZ);
  const sinAz = Math.sin(VIEW_AZ);
  const x1 = x * cosAz - y * sinAz;
  const y1 = x * sinAz + y * cosAz;
  const z1 = z;

  // 2. Elevation Rotation (around Screen X axis)
  const cosEl = Math.cos(VIEW_EL);
  const sinEl = Math.sin(VIEW_EL);

  const x2 = x1;
  const y2 = y1 * cosEl - z1 * sinEl; // Depth
  const z2 = y1 * sinEl + z1 * cosEl; // Screen Y (Z points Up)

  // SVG Coordinates: X increases right, Y increases down.
  return {
    x: cx + x2 * radius,
    y: cy - z2 * radius,
    depth: y2
  };
};

/**
 * Unprojects a 2D SVG point back to a 3D point on the Unit Sphere.
 * Inverts the logic of project3DTo2D.
 */
export const unproject2DTo3D = (svgX: number, svgY: number, radius: number, cx: number, cy: number) => {
  // 1. Normalize SVG coordinates to centered cartesian (-1 to 1)
  const x2 = (svgX - cx) / radius;
  const z2 = -(svgY - cy) / radius; // Invert Y because SVG Y is down

  // 2. Recover y2 (Depth) assuming point is on unit sphere (x^2 + y^2 + z^2 = 1)
  const rSq = x2 * x2 + z2 * z2;

  // If clicked outside sphere, clamp to edge
  let clampedX2 = x2;
  let clampedZ2 = z2;
  let y2 = 0;

  if (rSq > 1) {
    const scale = 1 / Math.sqrt(rSq);
    clampedX2 = x2 * scale;
    clampedZ2 = z2 * scale;
    y2 = 0;
  } else {
    // We assume user is clicking the FRONT of the sphere, so y2 should be negative
    // (In our projection, 'segmentsFront' corresponds to avgDepth < 0)
    y2 = -Math.sqrt(1 - rSq);
  }

  // 3. Inverse Elevation Rotation
  // [ x1 ]   [ 1     0      0   ] [ x2 ]
  // [ y1 ] = [ 0   cosEl  sinEl ] [ y2 ]
  // [ z1 ]   [ 0  -sinEl  cosEl ] [ z2 ]
  const cosEl = Math.cos(VIEW_EL);
  const sinEl = Math.sin(VIEW_EL);

  const x1 = clampedX2;
  const y1 = y2 * cosEl + clampedZ2 * sinEl;
  const z1 = -y2 * sinEl + clampedZ2 * cosEl;

  // 4. Inverse Azimuth Rotation
  // [ x ]   [  cosAz  sinAz  0 ] [ x1 ]
  // [ y ] = [ -sinAz  cosAz  0 ] [ y1 ]
  // [ z ]   [    0      0    1 ] [ z1 ]
  const cosAz = Math.cos(VIEW_AZ);
  const sinAz = Math.sin(VIEW_AZ);

  const x = x1 * cosAz + y1 * sinAz;
  const y = -x1 * sinAz + y1 * cosAz;
  const z = z1;

  return { x, y, z };
};

// ==========================================
// Gate Logic
// ==========================================

export const getGateMatrixValues = (type: string): Complex[][] => {
  const r = (v: number) => ({ re: v, im: 0 });
  const i = (v: number) => ({ re: 0, im: v });
  const invSqrt2 = 1 / Math.sqrt(2);

  switch (type) {
    case GateType.H: return [[r(invSqrt2), r(invSqrt2)], [r(invSqrt2), r(-invSqrt2)]];
    case GateType.X: return [[r(0), r(1)], [r(1), r(0)]];
    case GateType.Y: return [[r(0), i(-1)], [i(1), r(0)]];
    case GateType.Z: return [[r(1), r(0)], [r(0), r(-1)]];
    case GateType.S: return [[r(1), r(0)], [r(0), i(1)]];
    case GateType.T: return [[r(1), r(0)], [r(0), { re: invSqrt2, im: invSqrt2 }]];
    default: return [[r(1), r(0)], [r(0), r(1)]];
  }
};

export const getGateRotation = (gateType: GateType | null) => {
  const invSqrt2 = 1 / Math.sqrt(2);

  switch (gateType) {
    case GateType.X: return { axis: { x: 1, y: 0, z: 0 }, angle: Math.PI };
    case GateType.Y: return { axis: { x: 0, y: 1, z: 0 }, angle: Math.PI };
    case GateType.Z: return { axis: { x: 0, y: 0, z: 1 }, angle: Math.PI };
    case GateType.H: return { axis: { x: invSqrt2, y: 0, z: invSqrt2 }, angle: Math.PI };
    case GateType.S: return { axis: { x: 0, y: 0, z: 1 }, angle: Math.PI / 2 };
    case GateType.T: return { axis: { x: 0, y: 0, z: 1 }, angle: Math.PI / 4 };
    default: return { axis: { x: 0, y: 0, z: 1 }, angle: 0 };
  }
};

export const applyGateToState = (gateMatrix: Complex[][], state: QubitState): QubitState => {
  const { alpha, beta } = state;
  const [[m00, m01], [m10, m11]] = gateMatrix;

  const newAlpha = addComplex(multiplyComplex(m00, alpha), multiplyComplex(m01, beta));
  const newBeta = addComplex(multiplyComplex(m10, alpha), multiplyComplex(m11, beta));

  const magnitude = Math.sqrt(magSq(newAlpha) + magSq(newBeta));

  const normAlpha = { re: newAlpha.re / magnitude, im: newAlpha.im / magnitude };
  const normBeta = { re: newBeta.re / magnitude, im: newBeta.im / magnitude };

  const blochVec = stateToBlochVector(normAlpha, normBeta);
  const angles = cartesianToSpherical(blochVec.x, blochVec.y, blochVec.z);

  return {
    alpha: normAlpha,
    beta: normBeta,
    theta: angles.theta,
    phi: angles.phi
  };
};