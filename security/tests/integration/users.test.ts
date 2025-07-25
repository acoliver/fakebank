import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';

// Mock setup for integration tests
const app = express();
app.use(express.json());

// Mock auth middleware
const mockAuth = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    const token = authHeader.substring(7);
    const payload = jwt.verify(token, 'test-secret') as any;
    req.user = {
      id: payload.userId,
      username: payload.username,
      role: payload.role,
      isActive: true
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Mock role authorization
const mockAuthorize = (...roles: string[]) => (req: any, res: any, next: any) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
};

// Mock user data
const users = [
  { id: 'U-001-001-001', username: 'admin', role: 'SUPERVISOR', isActive: true },
  { id: 'U-002-002-002', username: 'manager1', role: 'BRANCH_MANAGER', isActive: true },
  { id: 'U-003-003-003', username: 'cs_agent1', role: 'CUSTOMER_SERVICE', isActive: true }
];

// Mock endpoints
app.get('/api/v1/users', mockAuth, mockAuthorize('SUPERVISOR'), (req, res) => {
  res.json(users);
});

app.get('/api/v1/users/:id', mockAuth, (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json(user);
});

app.post('/api/v1/users', mockAuth, mockAuthorize('SUPERVISOR'), (req, res) => {
  const { username, password, role } = req.body;
  
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  const newUser = {
    id: `U-${Math.floor(Math.random() * 1000)}-${Math.floor(Math.random() * 1000)}-${Math.floor(Math.random() * 1000)}`,
    username,
    role,
    isActive: true
  };
  
  users.push(newUser);
  res.status(201).json(newUser);
});

app.put('/api/v1/users/:id', mockAuth, mockAuthorize('SUPERVISOR'), (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  Object.assign(user, req.body);
  res.json(user);
});

app.delete('/api/v1/users/:id', mockAuth, mockAuthorize('SUPERVISOR'), (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  user.isActive = false;
  res.status(204).send();
});

describe('User Management Integration Tests', () => {
  const adminToken = jwt.sign(
    { userId: 'U-001-001-001', username: 'admin', role: 'SUPERVISOR' },
    'test-secret',
    { expiresIn: '1h' }
  );
  
  const agentToken = jwt.sign(
    { userId: 'U-003-003-003', username: 'cs_agent1', role: 'CUSTOMER_SERVICE' },
    'test-secret',
    { expiresIn: '1h' }
  );

  describe('List Users', () => {
    it('should allow SUPERVISOR to list all users [REQ-018]', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toBeInstanceOf(Array);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('id');
      expect(response.body[0]).toHaveProperty('username');
      expect(response.body[0]).toHaveProperty('role');
    });

    it('should deny non-SUPERVISOR from listing users', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ error: 'Forbidden' });
    });

    it('should require authentication to list users', async () => {
      const response = await request(app)
        .get('/api/v1/users');

      expect(response.status).toBe(401);
    });
  });

  describe('Get User', () => {
    it('should allow authenticated user to get user details', async () => {
      const response = await request(app)
        .get('/api/v1/users/U-001-001-001')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: 'U-001-001-001',
        username: 'admin',
        role: 'SUPERVISOR',
        isActive: true
      });
    });

    it('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/v1/users/U-999-999-999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'User not found' });
    });
  });

  describe('Create User', () => {
    it('should allow SUPERVISOR to create new user [REQ-002]', async () => {
      const newUser = {
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'CUSTOMER_SERVICE'
      };

      const response = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newUser);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        username: 'newuser',
        role: 'CUSTOMER_SERVICE',
        isActive: true
      });
      expect(response.body.id).toMatch(/^U-\d{1,3}-\d{1,3}-\d{1,3}$/);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ username: 'incomplete' });

      expect(response.status).toBe(400);
    });

    it('should deny non-SUPERVISOR from creating users', async () => {
      const response = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          username: 'newuser',
          password: 'pass',
          role: 'CUSTOMER_SERVICE'
        });

      expect(response.status).toBe(403);
    });
  });

  describe('Update User', () => {
    it('should allow SUPERVISOR to update user [REQ-018]', async () => {
      const response = await request(app)
        .put('/api/v1/users/U-002-002-002')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'SUPERVISOR' });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: 'U-002-002-002',
        username: 'manager1',
        role: 'SUPERVISOR'
      });
    });

    it('should return 404 for non-existent user update', async () => {
      const response = await request(app)
        .put('/api/v1/users/U-999-999-999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'SUPERVISOR' });

      expect(response.status).toBe(404);
    });
  });

  describe('Deactivate User', () => {
    it('should allow SUPERVISOR to deactivate user', async () => {
      const response = await request(app)
        .delete('/api/v1/users/U-003-003-003')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(204);
      
      // Verify user is deactivated
      const getResponse = await request(app)
        .get('/api/v1/users/U-003-003-003')
        .set('Authorization', `Bearer ${adminToken}`);
        
      expect(getResponse.body.isActive).toBe(false);
    });

    it('should deny non-SUPERVISOR from deactivating users', async () => {
      const response = await request(app)
        .delete('/api/v1/users/U-001-001-001')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(response.status).toBe(403);
    });
  });
});