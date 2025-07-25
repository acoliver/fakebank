import { describe, it, expect } from 'vitest';
import { generateUserId } from '@utils/idGenerator.js';

describe('idGenerator', () => {
  describe('generateUserId', () => {
    it('should generate ID in U-999-999-999 format [REQ-004]', () => {
      const id = generateUserId();
      expect(id).toMatch(/^U-\d{3}-\d{3}-\d{3}$/);
    });

    it('should generate unique IDs', () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(generateUserId());
      }
      expect(ids.size).toBe(100);
    });

    it('should pad numbers with leading zeros', () => {
      // Generate many IDs to likely get some with small numbers
      const ids = Array.from({ length: 1000 }, () => generateUserId());
      const hasProperPadding = ids.every(id => {
        const parts = id.split('-');
        return parts[1].length === 3 && parts[2].length === 3 && parts[3].length === 3;
      });
      expect(hasProperPadding).toBe(true);
    });
  });
});