import { describe, it, expect } from 'vitest';
import {
  createAffineMatrix,
  transformPoint,
  invertMatrix,
  determinant,
  createDPITransform,
} from '../src/transform';
import type { AffineMatrix } from '../src/types';

describe('transform module', () => {
  describe('createAffineMatrix', () => {
    it('should create identity matrix with default params', () => {
      const m = createAffineMatrix({ scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 });
      expect(m).toEqual({ a: 1, b: 0, tx: 0, c: 0, d: 1, ty: 0 });
    });

    it('should create scaling matrix', () => {
      const m = createAffineMatrix({ scaleX: 2, scaleY: 3, offsetX: 0, offsetY: 0 });
      expect(m.a).toBe(2);
      expect(m.d).toBe(3);
    });

    it('should include offset', () => {
      const m = createAffineMatrix({ scaleX: 1, scaleY: 1, offsetX: 100, offsetY: 200 });
      expect(m.tx).toBe(100);
      expect(m.ty).toBe(200);
    });

    it('should support skew parameters', () => {
      const m = createAffineMatrix({ scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0, skewX: 0.5, skewY: 0.3 });
      expect(m.b).toBe(0.5);
      expect(m.c).toBe(0.3);
    });
  });

  describe('transformPoint', () => {
    it('should apply identity transform (no change)', () => {
      const identity: AffineMatrix = { a: 1, b: 0, tx: 0, c: 0, d: 1, ty: 0 };
      const result = transformPoint({ x: 100, y: 200 }, identity);
      expect(result).toEqual({ x: 100, y: 200 });
    });

    it('should apply scaling', () => {
      const scale: AffineMatrix = { a: 2, b: 0, tx: 0, c: 0, d: 2, ty: 0 };
      const result = transformPoint({ x: 50, y: 75 }, scale);
      expect(result).toEqual({ x: 100, y: 150 });
    });

    it('should apply translation', () => {
      const translate: AffineMatrix = { a: 1, b: 0, tx: 500, c: 0, d: 1, ty: 200 };
      const result = transformPoint({ x: 50, y: 30 }, translate);
      expect(result).toEqual({ x: 550, y: 230 });
    });

    it('should round to nearest integer', () => {
      const fractional: AffineMatrix = { a: 1.25, b: 0, tx: 0, c: 0, d: 1.25, ty: 0 };
      const result = transformPoint({ x: 3, y: 7 }, fractional);
      expect(result).toEqual({ x: 4, y: 9 }); // 3*1.25=3.75→4, 7*1.25=8.75→9
    });
  });

  describe('determinant', () => {
    it('should compute determinant of identity matrix', () => {
      const identity: AffineMatrix = { a: 1, b: 0, tx: 0, c: 0, d: 1, ty: 0 };
      expect(determinant(identity)).toBe(1);
    });

    it('should compute determinant of scaling matrix', () => {
      const scale: AffineMatrix = { a: 2, b: 0, tx: 0, c: 0, d: 3, ty: 0 };
      expect(determinant(scale)).toBe(6);
    });

    it('should compute determinant with skew', () => {
      const skewed: AffineMatrix = { a: 2, b: 1, tx: 0, c: 3, d: 4, ty: 0 };
      // det = 2*4 - 1*3 = 5
      expect(determinant(skewed)).toBe(5);
    });

    it('should return 0 for degenerate matrix', () => {
      const degenerate: AffineMatrix = { a: 2, b: 4, tx: 0, c: 1, d: 2, ty: 0 };
      // det = 2*2 - 4*1 = 0
      expect(determinant(degenerate)).toBe(0);
    });
  });

  describe('invertMatrix', () => {
    it('should invert identity matrix to identity', () => {
      const identity: AffineMatrix = { a: 1, b: 0, tx: 0, c: 0, d: 1, ty: 0 };
      const inv = invertMatrix(identity);
      expect(inv).toEqual({ a: 1, b: 0, tx: 0, c: 0, d: 1, ty: 0 });
    });

    it('should invert scaling matrix', () => {
      const scale: AffineMatrix = { a: 2, b: 0, tx: 0, c: 0, d: 4, ty: 0 };
      const inv = invertMatrix(scale);
      expect(inv.a).toBe(0.5);
      expect(inv.d).toBe(0.25);
    });

    it('should throw for degenerate matrix (det=0)', () => {
      const degenerate: AffineMatrix = { a: 2, b: 4, tx: 0, c: 1, d: 2, ty: 0 };
      expect(() => invertMatrix(degenerate)).toThrow(/degenerate|singular|det/i);
    });

    it('should correctly invert matrix with offset', () => {
      const m: AffineMatrix = { a: 1, b: 0, tx: 100, c: 0, d: 1, ty: 200 };
      const inv = invertMatrix(m);
      // Applying inv should reverse the offset
      const point = transformPoint({ x: 150, y: 230 }, inv);
      expect(point).toEqual({ x: 50, y: 30 });
    });
  });

  describe('createDPITransform', () => {
    it('should correct for DPI scale 2.0 (Retina)', () => {
      const matrix = createDPITransform(2.0);
      const result = transformPoint({ x: 200, y: 300 }, matrix);
      expect(result).toEqual({ x: 100, y: 150 });
    });

    it('should include region offset', () => {
      const matrix = createDPITransform(1.0, { x: 500, y: 200 });
      const result = transformPoint({ x: 50, y: 30 }, matrix);
      expect(result).toEqual({ x: 550, y: 230 });
    });

    it('should handle fractional DPI (1.25)', () => {
      const matrix = createDPITransform(1.25);
      const result = transformPoint({ x: 100, y: 100 }, matrix);
      expect(result).toEqual({ x: 80, y: 80 });
    });

    it('should combine DPI and offset', () => {
      const matrix = createDPITransform(2.0, { x: 100, y: 50 });
      const result = transformPoint({ x: 200, y: 300 }, matrix);
      // (200/2 + 100, 300/2 + 50) = (200, 200)
      expect(result).toEqual({ x: 200, y: 200 });
    });
  });
});
