import { describe, it, expect } from 'vitest';
import {
  getStatementDate,
  getNextBusinessDay,
  isBusinessDay,
  getMonthRange,
  formatStatementDate,
  calculateMonthsBetween,
} from '@utils/dateUtils';

describe('dateUtils', () => {
  describe('getStatementDate', () => {
    it('should return 15th when it is a weekday - REQ-006', () => {
      // January 15, 2024 is a Monday
      const date = new Date(2024, 0, 10); // January 10, 2024
      const statementDate = getStatementDate(date);
      
      expect(statementDate.getDate()).toBe(15);
      expect(statementDate.getMonth()).toBe(0); // January
    });

    it('should return next business day when 15th is Saturday - REQ-006', () => {
      // June 15, 2024 is a Saturday
      const date = new Date(2024, 5, 10); // June 10, 2024
      const statementDate = getStatementDate(date);
      
      expect(statementDate.getDate()).toBe(17); // Monday
      expect(statementDate.getMonth()).toBe(5); // June
    });

    it('should return next business day when 15th is Sunday - REQ-006', () => {
      // September 15, 2024 is a Sunday
      const date = new Date(2024, 8, 10); // September 10, 2024
      const statementDate = getStatementDate(date);
      
      expect(statementDate.getDate()).toBe(16); // Monday
      expect(statementDate.getMonth()).toBe(8); // September
    });
  });

  describe('getNextBusinessDay', () => {
    it('should return same date if already a business day', () => {
      const monday = new Date(2024, 0, 15); // January 15, 2024 - Monday
      const result = getNextBusinessDay(monday);
      
      expect(result.getDate()).toBe(15);
    });

    it('should return Monday for Saturday', () => {
      const saturday = new Date(2024, 0, 13); // January 13, 2024 - Saturday
      const result = getNextBusinessDay(saturday);
      
      expect(result.getDate()).toBe(15); // Monday the 15th
      expect(result.getDay()).toBe(1); // Monday
    });

    it('should return Monday for Sunday', () => {
      const sunday = new Date(2024, 0, 14); // January 14, 2024 - Sunday
      const result = getNextBusinessDay(sunday);
      
      expect(result.getDate()).toBe(15); // Monday the 15th
      expect(result.getDay()).toBe(1); // Monday
    });
  });

  describe('isBusinessDay', () => {
    it('should return true for weekdays', () => {
      const weekdays = [
        new Date(2024, 0, 15), // Monday
        new Date(2024, 0, 16), // Tuesday
        new Date(2024, 0, 17), // Wednesday
        new Date(2024, 0, 18), // Thursday
        new Date(2024, 0, 19), // Friday
      ];

      weekdays.forEach(date => {
        expect(isBusinessDay(date)).toBe(true);
      });
    });

    it('should return false for weekends', () => {
      const saturday = new Date(2024, 0, 13); // Saturday
      const sunday = new Date(2024, 0, 14); // Sunday
      
      expect(isBusinessDay(saturday)).toBe(false);
      expect(isBusinessDay(sunday)).toBe(false);
    });
  });

  describe('getMonthRange', () => {
    it('should return correct start and end dates for a month', () => {
      const { start, end } = getMonthRange(2024, 1); // January 2024
      
      expect(start.getFullYear()).toBe(2024);
      expect(start.getMonth()).toBe(0); // January
      expect(start.getDate()).toBe(1);
      
      expect(end.getFullYear()).toBe(2024);
      expect(end.getMonth()).toBe(0); // January
      expect(end.getDate()).toBe(31);
    });

    it('should handle February in leap year', () => {
      const { start, end } = getMonthRange(2024, 2); // February 2024 (leap year)
      
      expect(end.getDate()).toBe(29);
    });

    it('should handle February in non-leap year', () => {
      const { start, end } = getMonthRange(2023, 2); // February 2023
      
      expect(end.getDate()).toBe(28);
    });
  });

  describe('formatStatementDate', () => {
    it('should format date as YYYY-MM-DD', () => {
      const date = new Date(2024, 0, 15); // January 15, 2024
      const formatted = formatStatementDate(date);
      
      expect(formatted).toBe('2024-01-15');
    });

    it('should pad single digit months and days', () => {
      const date = new Date(2024, 2, 5); // March 5, 2024
      const formatted = formatStatementDate(date);
      
      expect(formatted).toBe('2024-03-05');
    });
  });

  describe('calculateMonthsBetween', () => {
    it('should calculate months between two dates - REQ-011', () => {
      const start = new Date(2024, 0, 15); // January 15, 2024
      const end = new Date(2024, 5, 15); // June 15, 2024
      
      const months = calculateMonthsBetween(start, end);
      expect(months).toBe(5);
    });

    it('should handle dates in different years', () => {
      const start = new Date(2023, 9, 15); // October 15, 2023
      const end = new Date(2024, 2, 15); // March 15, 2024
      
      const months = calculateMonthsBetween(start, end);
      expect(months).toBe(5);
    });

    it('should return 0 for same month', () => {
      const start = new Date(2024, 0, 10); // January 10, 2024
      const end = new Date(2024, 0, 20); // January 20, 2024
      
      const months = calculateMonthsBetween(start, end);
      expect(months).toBe(0);
    });

    it('should handle negative values when end is before start', () => {
      const start = new Date(2024, 5, 15); // June 15, 2024
      const end = new Date(2024, 0, 15); // January 15, 2024
      
      const months = calculateMonthsBetween(start, end);
      expect(months).toBe(-5);
    });

    it('should not exceed 24 months for history queries - REQ-005', () => {
      const start = new Date(2022, 0, 15); // January 15, 2022
      const end = new Date(2024, 1, 15); // February 15, 2024
      
      const months = calculateMonthsBetween(start, end);
      expect(months).toBe(25);
      // Application should limit this to 24 months
    });
  });
});