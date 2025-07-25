import { describe, it, expect } from 'vitest';
import { CustomerIdGenerator } from '../../../src/utils/idGenerator';

describe('CustomerIdGenerator', () => {
  describe('generate', () => {
    it('should generate an ID in the format A-999-999-999', () => {
      // REQ-004: Non-sequential customer ID format
      const id = CustomerIdGenerator.generate();
      
      expect(id).toMatch(/^[A-Z]-\d{3}-\d{3}-\d{3}$/);
    });

    it('should generate unique IDs', () => {
      const ids = new Set<string>();
      
      for (let i = 0; i < 100; i++) {
        const id = CustomerIdGenerator.generate();
        ids.add(id);
      }
      
      expect(ids.size).toBe(100);
    });

    it('should use random numbers in each segment', () => {
      const id = CustomerIdGenerator.generate();
      const [letter, seg1, seg2, seg3] = id.split('-');
      
      expect(letter).toMatch(/^[A-Z]$/);
      expect(parseInt(seg1, 10)).toBeGreaterThanOrEqual(0);
      expect(parseInt(seg1, 10)).toBeLessThanOrEqual(999);
      expect(parseInt(seg2, 10)).toBeGreaterThanOrEqual(0);
      expect(parseInt(seg2, 10)).toBeLessThanOrEqual(999);
      expect(parseInt(seg3, 10)).toBeGreaterThanOrEqual(0);
      expect(parseInt(seg3, 10)).toBeLessThanOrEqual(999);
    });
  });

  describe('validate', () => {
    it('should return true for valid customer IDs', () => {
      const validIds = [
        'A-123-456-789',
        'Z-000-000-000',
        'B-999-999-999',
        'M-555-123-001'
      ];
      
      validIds.forEach(id => {
        expect(CustomerIdGenerator.validate(id)).toBe(true);
      });
    });

    it('should return false for invalid customer IDs', () => {
      const invalidIds = [
        'a-123-456-789', // lowercase letter
        'A-1234-456-789', // too many digits
        'A-12-456-789', // too few digits
        'A-123-456', // missing segment
        'AA-123-456-789', // two letters
        '1-123-456-789', // number instead of letter
        'A_123_456_789', // wrong separator
        'A-abc-456-789', // letters in number segment
        '', // empty string
        'A--456-789', // missing segment
        'A-123-456-789-000' // extra segment
      ];
      
      invalidIds.forEach(id => {
        expect(CustomerIdGenerator.validate(id)).toBe(false);
      });
    });
  });
});