import type { AffineMatrix, Point } from './types';

/**
 * Creates a 2D affine transformation matrix.
 *
 * | scaleX  skewX   offsetX |
 * | skewY   scaleY  offsetY |
 * | 0       0       1       |
 */
export function createAffineMatrix(options: {
  scaleX: number;
  scaleY: number;
  offsetX: number;
  offsetY: number;
  skewX?: number;
  skewY?: number;
}): AffineMatrix {
  return {
    a: options.scaleX,
    b: options.skewX ?? 0,
    tx: options.offsetX,
    c: options.skewY ?? 0,
    d: options.scaleY,
    ty: options.offsetY,
  };
}

/**
 * Applies an affine transformation to a 2D point.
 * Result is rounded to the nearest integer.
 *
 * x' = a*x + b*y + tx
 * y' = c*x + d*y + ty
 */
export function transformPoint(point: Point, matrix: AffineMatrix): Point {
  return {
    x: Math.round(matrix.a * point.x + matrix.b * point.y + matrix.tx),
    y: Math.round(matrix.c * point.x + matrix.d * point.y + matrix.ty),
  };
}

/**
 * Computes the determinant of the 2x2 linear part of the affine matrix.
 * det = a*d - b*c
 */
export function determinant(matrix: AffineMatrix): number {
  return matrix.a * matrix.d - matrix.b * matrix.c;
}

const EPSILON = 1e-10;

/**
 * Computes the inverse of an affine matrix.
 * Throws if the matrix is degenerate (det ≈ 0).
 */
export function invertMatrix(matrix: AffineMatrix): AffineMatrix {
  const det = determinant(matrix);

  if (Math.abs(det) < EPSILON) {
    throw new Error(
      `Cannot invert degenerate affine matrix (det=${det}). ` +
        'The transformation is singular and cannot be reversed.',
    );
  }

  const invDet = 1 / det;

  // Inverse of 2x2: [d, -b; -c, a] / det
  // Use (x || 0) to normalize -0 to +0
  const a = (matrix.d * invDet) || 0;
  const b = (-matrix.b * invDet) || 0;
  const c = (-matrix.c * invDet) || 0;
  const d = (matrix.a * invDet) || 0;

  // Inverse offset: -(inv(M) * [tx, ty])
  const tx = (-(a * matrix.tx + b * matrix.ty)) || 0;
  const ty = (-(c * matrix.tx + d * matrix.ty)) || 0;

  return { a, b, tx, c, d, ty };
}

/**
 * Creates an affine matrix for DPI correction with optional region offset.
 * Converts image pixel coordinates to OS logical coordinates.
 *
 * Transform: point_logical = point_image / dpiScale + regionOffset
 */
export function createDPITransform(dpiScale: number, regionOffset?: Point): AffineMatrix {
  return createAffineMatrix({
    scaleX: 1 / dpiScale,
    scaleY: 1 / dpiScale,
    offsetX: regionOffset?.x ?? 0,
    offsetY: regionOffset?.y ?? 0,
  });
}
