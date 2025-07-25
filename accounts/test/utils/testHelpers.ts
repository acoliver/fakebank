import request from 'supertest';
import { Application } from 'express';
import { UserRole } from '@app-types/security.types';
import { expect } from 'vitest';

export function createAuthHeader(role: UserRole = 'CUSTOMER_SERVICE'): { [key: string]: string } {
  return {
    'Authorization': `Bearer valid_${role}`,
  };
}

export function createInvalidAuthHeader(): { [key: string]: string } {
  return {
    'Authorization': 'Bearer invalid_token',
  };
}

export async function createTestAccount(
  app: Application,
  accountData: any,
  role: UserRole = 'BRANCH_MANAGER'
): Promise<any> {
  const response = await request(app)
    .post('/api/v1/accounts')
    .set(createAuthHeader(role))
    .send(accountData);
  
  return response.body;
}

export function expectValidationError(response: any): void {
  expect(response.status).toBe(400);
  expect(response.body).toHaveProperty('error', 'Validation Error');
  expect(response.body).toHaveProperty('details');
}

export function expectUnauthorizedError(response: any): void {
  expect(response.status).toBe(401);
  expect(response.body).toHaveProperty('error');
}

export function expectForbiddenError(response: any): void {
  expect(response.status).toBe(403);
  expect(response.body).toHaveProperty('error');
}

export function expectNotFoundError(response: any): void {
  expect(response.status).toBe(404);
  expect(response.body).toHaveProperty('error');
}

export function expectServiceUnavailableError(response: any): void {
  expect(response.status).toBe(503);
  expect(response.body).toHaveProperty('error', 'Service Unavailable');
}

export function generateValidCreditCardNumber(prefix: string = '4532'): string {
  // Generate a valid credit card number with Luhn algorithm
  const baseNumber = prefix + Math.floor(Math.random() * 10000000000).toString().padStart(11, '0');
  let sum = 0;
  let isEven = false;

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

  const checkDigit = (10 - (sum % 10)) % 10;
  return baseNumber + checkDigit;
}

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function getNextBusinessDay(date: Date): Date {
  const result = new Date(date);
  while (isWeekend(result)) {
    result.setDate(result.getDate() + 1);
  }
  return result;
}

export function getStatementDate(year: number, month: number): Date {
  let date = new Date(year, month - 1, 15);
  if (isWeekend(date)) {
    date = getNextBusinessDay(date);
  }
  return date;
}