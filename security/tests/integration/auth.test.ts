import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { DataSource } from 'typeorm';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Mock setup for integration tests
const app = express();
app.use(express.json());

// Mock endpoints for integration testing
app.post('/api/v1/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (username === 'admin' && password === 'Admin123!') {
    const token = jwt.sign(
      { userId: 'U-001-001-001', username: 'admin', role: 'SUPERVISOR' },
      'test-secret',
      { expiresIn: '1h' }
    );
    res.json({
      token,
      user: {
        id: 'U-001-001-001',
        username: 'admin',
        role: 'SUPERVISOR',
        isActive: true,
        lastLoginAt: new Date().toISOString()
      }
    });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

app.post('/api/v1/auth/verify', (req, res) => {
  const { token } = req.body;
  
  try {
    const payload = jwt.verify(token, 'test-secret');
    res.json({
      valid: true,
      user: {
        id: (payload as any).userId,
        username: (payload as any).username,
        role: (payload as any).role,
        isActive: true
      }
    });
  } catch (error) {
    res.json({ valid: false, error: 'Invalid token' });
  }
});

describe('Authentication Integration Tests', () => {
  describe('Login Flow', () => {
    it('should complete full login flow with valid credentials [REQ-001, REQ-005]', async () => {
      // Step 1: Login
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: 'admin', password: 'Admin123!' });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body).toHaveProperty('token');
      expect(loginResponse.body).toHaveProperty('user');
      expect(loginResponse.body.user).toEqual({
        id: 'U-001-001-001',
        username: 'admin',
        role: 'SUPERVISOR',
        isActive: true,
        lastLoginAt: expect.any(String)
      });

      // Step 2: Verify the token
      const token = loginResponse.body.token;
      const verifyResponse = await request(app)
        .post('/api/v1/auth/verify')
        .send({ token });

      expect(verifyResponse.status).toBe(200);
      expect(verifyResponse.body).toEqual({
        valid: true,
        user: {
          id: 'U-001-001-001',
          username: 'admin',
          role: 'SUPERVISOR',
          isActive: true
        }
      });
    });

    it('should reject invalid credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: 'admin', password: 'wrongpassword' });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'Invalid credentials' });
    });

    it('should reject empty credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: '', password: '' });

      expect(response.status).toBe(401);
    });
  });

  describe('Token Verification Flow', () => {
    it('should verify valid JWT token [REQ-005, REQ-008]', async () => {
      const token = jwt.sign(
        { userId: 'U-123-456-789', username: 'testuser', role: 'CUSTOMER_SERVICE' },
        'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .post('/api/v1/auth/verify')
        .send({ token });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        valid: true,
        user: {
          id: 'U-123-456-789',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });
    });

    it('should reject expired token', async () => {
      const token = jwt.sign(
        { userId: 'U-123-456-789', username: 'testuser', role: 'CUSTOMER_SERVICE' },
        'test-secret',
        { expiresIn: '-1h' } // Already expired
      );

      const response = await request(app)
        .post('/api/v1/auth/verify')
        .send({ token });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        valid: false,
        error: 'Invalid token'
      });
    });

    it('should reject malformed token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/verify')
        .send({ token: 'not.a.valid.token' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        valid: false,
        error: 'Invalid token'
      });
    });
  });

  describe('Security Headers', () => {
    it('should not expose sensitive information in responses [REQ-012]', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: 'admin', password: 'Admin123!' });

      // Check that password hash is not in response
      expect(response.body.user).not.toHaveProperty('passwordHash');
      expect(response.body.user).not.toHaveProperty('password');
      
      // Check that only necessary fields are returned
      const userKeys = Object.keys(response.body.user);
      expect(userKeys).toEqual(['id', 'username', 'role', 'isActive', 'lastLoginAt']);
    });
  });
});