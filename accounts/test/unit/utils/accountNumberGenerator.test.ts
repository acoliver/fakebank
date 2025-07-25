import { describe, it, expect } from 'vitest';
import {
  generateAccountNumber,
  generateCreditCardNumber,
  generateBankAccountNumber,
  generateInvestmentAccountNumber,
  generateMortgageAccountNumber,
  validateLuhn,
  maskAccountNumber,
} from '@utils/accountNumberGenerator';

describe('accountNumberGenerator', () => {
  describe('generateAccountNumber', () => {
    it('should generate appropriate number format based on account type - REQ-004', () => {
      const creditNumber = generateAccountNumber('credit');
      const checkingNumber = generateAccountNumber('checking');
      const savingsNumber = generateAccountNumber('savings');
      const iraNumber = generateAccountNumber('ira');
      const fourOhOneKNumber = generateAccountNumber('401k');
      const mortgageNumber = generateAccountNumber('mortgage');

      expect(creditNumber).toMatch(/^\d{16}$/);
      expect(checkingNumber).toMatch(/^\d{10}$/);
      expect(savingsNumber).toMatch(/^\d{10}$/);
      expect(iraNumber).toMatch(/^IRA-\d{6}$/);
      expect(fourOhOneKNumber).toMatch(/^401K-\d{5}$/);
      expect(mortgageNumber).toMatch(/^MTG-\d{6}$/);
    });
  });

  describe('generateCreditCardNumber', () => {
    it('should generate valid Visa card numbers - REQ-004', () => {
      const visaNumber = generateCreditCardNumber('visa');
      
      expect(visaNumber).toMatch(/^4\d{15}$/);
      expect(visaNumber).toHaveLength(16);
      expect(validateLuhn(visaNumber)).toBe(true);
    });

    it('should generate valid Mastercard numbers - REQ-004', () => {
      const mastercardNumber = generateCreditCardNumber('mastercard');
      
      expect(mastercardNumber).toMatch(/^5[1-5]\d{14}$/);
      expect(mastercardNumber).toHaveLength(16);
      expect(validateLuhn(mastercardNumber)).toBe(true);
    });

    it('should generate valid Amex card numbers - REQ-004', () => {
      const amexNumber = generateCreditCardNumber('amex');
      
      expect(amexNumber).toMatch(/^3[47]\d{13}$/);
      expect(amexNumber).toHaveLength(15);
      expect(validateLuhn(amexNumber)).toBe(true);
    });

    it('should generate valid Discover card numbers - REQ-004', () => {
      const discoverNumber = generateCreditCardNumber('discover');
      
      expect(discoverNumber).toMatch(/^6011\d{12}$/);
      expect(discoverNumber).toHaveLength(16);
      expect(validateLuhn(discoverNumber)).toBe(true);
    });

    it('should generate unique numbers', () => {
      const numbers = new Set();
      for (let i = 0; i < 100; i++) {
        numbers.add(generateCreditCardNumber('visa'));
      }
      expect(numbers.size).toBe(100);
    });
  });

  describe('generateBankAccountNumber', () => {
    it('should generate 10-digit bank account numbers - REQ-004', () => {
      const accountNumber = generateBankAccountNumber();
      
      expect(accountNumber).toMatch(/^\d{10}$/);
      expect(accountNumber).toHaveLength(10);
    });

    it('should not start with 0', () => {
      for (let i = 0; i < 50; i++) {
        const accountNumber = generateBankAccountNumber();
        expect(accountNumber[0]).not.toBe('0');
      }
    });

    it('should generate unique numbers', () => {
      const numbers = new Set();
      for (let i = 0; i < 100; i++) {
        numbers.add(generateBankAccountNumber());
      }
      expect(numbers.size).toBe(100);
    });
  });

  describe('generateInvestmentAccountNumber', () => {
    it('should generate IRA account numbers with correct format - REQ-004', () => {
      const iraNumber = generateInvestmentAccountNumber('ira');
      
      expect(iraNumber).toMatch(/^IRA-\d{6}$/);
      expect(iraNumber).toHaveLength(10);
    });

    it('should generate 401k account numbers with correct format - REQ-004', () => {
      const fourOhOneKNumber = generateInvestmentAccountNumber('401k');
      
      expect(fourOhOneKNumber).toMatch(/^401K-\d{5}$/);
      expect(fourOhOneKNumber).toHaveLength(10);
    });

    it('should generate unique numbers', () => {
      const numbers = new Set();
      for (let i = 0; i < 50; i++) {
        numbers.add(generateInvestmentAccountNumber('ira'));
        numbers.add(generateInvestmentAccountNumber('401k'));
      }
      expect(numbers.size).toBe(100);
    });
  });

  describe('generateMortgageAccountNumber', () => {
    it('should generate mortgage account numbers with correct format - REQ-004', () => {
      const mortgageNumber = generateMortgageAccountNumber();
      
      expect(mortgageNumber).toMatch(/^MTG-\d{6}$/);
      expect(mortgageNumber).toHaveLength(10);
    });

    it('should generate unique numbers', () => {
      const numbers = new Set();
      for (let i = 0; i < 100; i++) {
        numbers.add(generateMortgageAccountNumber());
      }
      expect(numbers.size).toBe(100);
    });
  });

  describe('validateLuhn', () => {
    it('should validate correct credit card numbers', () => {
      const validNumbers = [
        '4532015112830366', // Visa
        '5425233430109903', // Mastercard
        '374245455400126',  // Amex
        '6011111111111117', // Discover
      ];

      validNumbers.forEach(number => {
        expect(validateLuhn(number)).toBe(true);
      });
    });

    it('should reject invalid credit card numbers', () => {
      const invalidNumbers = [
        '4532015112830367', // Wrong check digit
        '5425233430109904', // Wrong check digit
        '1234567890123456', // Random number
      ];

      invalidNumbers.forEach(number => {
        expect(validateLuhn(number)).toBe(false);
      });
    });
  });

  describe('maskAccountNumber', () => {
    it('should mask credit card numbers showing last 4 digits - REQ-015', () => {
      const masked = maskAccountNumber('4532015112830366', 'credit');
      expect(masked).toBe('************0366');
    });

    it('should mask bank account numbers showing last 4 digits - REQ-015', () => {
      const masked = maskAccountNumber('1234567890', 'checking');
      expect(masked).toBe('******7890');
    });

    it('should mask investment account numbers - REQ-015', () => {
      const maskedIra = maskAccountNumber('IRA-123456', 'ira');
      expect(maskedIra).toBe('IRA-**3456');

      const masked401k = maskAccountNumber('401K-12345', '401k');
      expect(masked401k).toBe('401K-*2345');
    });

    it('should mask mortgage account numbers - REQ-015', () => {
      const masked = maskAccountNumber('MTG-123456', 'mortgage');
      expect(masked).toBe('MTG-**3456');
    });

    it('should handle edge cases', () => {
      // Short account number
      const shortMasked = maskAccountNumber('1234', 'checking');
      expect(shortMasked).toBe('1234'); // Don't mask if too short

      // Empty string
      const emptyMasked = maskAccountNumber('', 'credit');
      expect(emptyMasked).toBe('');
    });
  });
});