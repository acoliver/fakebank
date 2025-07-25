import { AccountType } from '@app-types/account.types';

export const generateAccountNumber = (accountType: AccountType): string => {
  switch (accountType) {
    case 'credit':
      return generateCreditCardNumber('visa');
    case 'checking':
    case 'savings':
      return generateBankAccountNumber();
    case 'ira':
      return generateInvestmentAccountNumber('ira');
    case '401k':
      return generateInvestmentAccountNumber('401k');
    case 'mortgage':
      return generateMortgageAccountNumber();
    default:
      throw new Error(`Unknown account type: ${accountType}`);
  }
};

export const generateCreditCardNumber = (issuer: string): string => {
  let prefix: string;
  let length: number;
  
  switch (issuer.toLowerCase()) {
    case 'visa':
      prefix = '4';
      length = 16;
      break;
    case 'mastercard':
      prefix = '5' + Math.floor(Math.random() * 5 + 1).toString();
      length = 16;
      break;
    case 'amex':
      prefix = '3' + (Math.random() < 0.5 ? '4' : '7');
      length = 15;
      break;
    case 'discover':
      prefix = '6011';
      length = 16;
      break;
    default:
      throw new Error(`Unknown issuer: ${issuer}`);
  }
  
  // Generate random digits
  const remainingLength = length - prefix.length - 1;
  let baseNumber = prefix;
  
  for (let i = 0; i < remainingLength; i++) {
    baseNumber += Math.floor(Math.random() * 10).toString();
  }
  
  // Calculate Luhn check digit
  const checkDigit = calculateLuhnCheckDigit(baseNumber);
  return baseNumber + checkDigit;
};

export const generateBankAccountNumber = (): string => {
  // Generate 10-digit account number, starting with non-zero
  let accountNumber = Math.floor(Math.random() * 9 + 1).toString();
  
  for (let i = 1; i < 10; i++) {
    accountNumber += Math.floor(Math.random() * 10).toString();
  }
  
  return accountNumber;
};

export const generateInvestmentAccountNumber = (type: '401k' | 'ira'): string => {
  const prefix = type === '401k' ? '401K-' : 'IRA-';
  const digits = type === '401k' ? 5 : 6;
  
  let number = '';
  for (let i = 0; i < digits; i++) {
    number += Math.floor(Math.random() * 10).toString();
  }
  
  return prefix + number;
};

export const generateMortgageAccountNumber = (): string => {
  let number = '';
  for (let i = 0; i < 6; i++) {
    number += Math.floor(Math.random() * 10).toString();
  }
  
  return 'MTG-' + number;
};

export const validateLuhn = (cardNumber: string): boolean => {
  let sum = 0;
  let isEven = false;
  
  for (let i = cardNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cardNumber[i]);
    
    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    
    sum += digit;
    isEven = !isEven;
  }
  
  return sum % 10 === 0;
};

export const maskAccountNumber = (accountNumber: string, accountType: AccountType): string => {
  if (!accountNumber || accountNumber.length < 4) {
    return accountNumber;
  }
  
  switch (accountType) {
    case 'credit':
      // Show last 4 digits
      return accountNumber.substring(0, accountNumber.length - 4).replace(/./g, '*') + 
             accountNumber.substring(accountNumber.length - 4);
    case 'checking':
    case 'savings':
      // Show last 4 digits
      return accountNumber.substring(0, accountNumber.length - 4).replace(/./g, '*') + 
             accountNumber.substring(accountNumber.length - 4);
    case 'ira':
    case '401k':
    case 'mortgage':
      // Keep prefix, mask middle, show last 4
      const parts = accountNumber.split('-');
      if (parts.length === 2) {
        const digits = parts[1];
        if (digits.length > 4) {
          return parts[0] + '-' + 
                 digits.substring(0, digits.length - 4).replace(/./g, '*') + 
                 digits.substring(digits.length - 4);
        }
      }
      return accountNumber;
    default:
      return accountNumber;
  }
};

function calculateLuhnCheckDigit(baseNumber: string): string {
  let sum = 0;
  let isEven = true;
  
  for (let i = baseNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(baseNumber[i]);
    
    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    
    sum += digit;
    isEven = !isEven;
  }
  
  return ((10 - (sum % 10)) % 10).toString();
}