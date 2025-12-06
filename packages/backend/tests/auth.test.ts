import { FastifyInstance } from 'fastify';
import { buildApp } from '../src';
import { prisma } from '../src/utils/prisma';

describe('Authentication Routes', () => {
  let app: FastifyInstance;
  let userToken: string;
  let userId: string;

  beforeAll(async () => {
    app = buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up test data
    await prisma.session.deleteMany();
    await prisma.user.deleteMany({
      where: { email: { contains: 'test' } }
    });
  });

  describe('POST /api/auth/signup', () => {
    it('should create a new user', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signup',
        payload: {
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User'
        }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.user.email).toBe('test@example.com');
      expect(body.user.name).toBe('Test User');
      expect(body.token).toBeDefined();
      expect(body.user.password).toBeUndefined();
    });

    it('should not create user with existing email', async () => {
      // Create first user
      await app.inject({
        method: 'POST',
        url: '/api/auth/signup',
        payload: {
          email: 'test@example.com',
          password: 'password123'
        }
      });

      // Try to create duplicate
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signup',
        payload: {
          email: 'test@example.com',
          password: 'password123'
        }
      });

      expect(response.statusCode).toBe(409);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('User already exists');
    });

    it('should validate email format', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signup',
        payload: {
          email: 'invalid-email',
          password: 'password123'
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /api/auth/signin', () => {
    beforeEach(async () => {
      // Create a test user
      const signupResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/signup',
        payload: {
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User'
        }
      });

      const signupBody = JSON.parse(signupResponse.body);
      userId = signupBody.user.id;
    });

    it('should sign in with valid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signin',
        payload: {
          email: 'test@example.com',
          password: 'password123'
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user.email).toBe('test@example.com');
      expect(body.token).toBeDefined();
      userToken = body.token;
    });

    it('should not sign in with invalid password', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signin',
        payload: {
          email: 'test@example.com',
          password: 'wrongpassword'
        }
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Invalid credentials');
    });

    it('should not sign in non-existent user', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signin',
        payload: {
          email: 'nonexistent@example.com',
          password: 'password123'
        }
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Invalid credentials');
    });
  });

  describe('GET /api/auth/me', () => {
    beforeEach(async () => {
      const signupResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/signup',
        payload: {
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User'
        }
      });

      const signupBody = JSON.parse(signupResponse.body);
      userToken = signupBody.token;
      userId = signupBody.user.id;
    });

    it('should return current user with valid token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: {
          Authorization: `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user.email).toBe('test@example.com');
      expect(body.user.password).toBeUndefined();
    });

    it('should not return user without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me'
      });

      expect(response.statusCode).toBe(401);
    });

    it('should not return user with invalid token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: {
          Authorization: 'Bearer invalid-token'
        }
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /api/auth/signout', () => {
    beforeEach(async () => {
      const signupResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/signup',
        payload: {
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User'
        }
      });

      const signupBody = JSON.parse(signupResponse.body);
      userToken = signupBody.token;
    });

    it('should sign out successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signout',
        headers: {
          Authorization: `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Signed out successfully');
    });

    it('should not sign out without token', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/signout'
      });

      expect(response.statusCode).toBe(401);
    });
  });
});