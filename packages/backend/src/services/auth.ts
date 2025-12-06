import { prisma } from '../utils/prisma';
import { hashPassword, verifyPassword, generateToken, createExpiryDate } from '../utils/auth';
import { cacheSession, invalidateUserCache } from '../utils/redis';
import { CreateUser, Login, User, AuthResponse } from '../types';

export class AuthService {
  async signUp(userData: CreateUser): Promise<AuthResponse> {
    const existingUser = await prisma.user.findUnique({
      where: { email: userData.email }
    });

    if (existingUser) {
      throw new Error('User already exists');
    }

    const hashedPassword = await hashPassword(userData.password);
    
    const user = await prisma.user.create({
      data: {
        ...userData,
        password: hashedPassword
      }
    });

    const sessionToken = generateToken();
    const expiresAt = createExpiryDate(24 * 7); // 7 days

    await prisma.session.create({
      data: {
        userId: user.id,
        token: sessionToken,
        expiresAt
      }
    });

    await cacheSession(sessionToken, user.id, 7 * 24 * 3600); // 7 days in seconds

    const { password, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token: sessionToken
    };
  }

  async signIn(loginData: Login): Promise<AuthResponse> {
    const user = await prisma.user.findUnique({
      where: { email: loginData.email }
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await verifyPassword(loginData.password, user.password);

    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    // Clean up old sessions
    await prisma.session.deleteMany({
      where: {
        userId: user.id,
        expiresAt: {
          lt: new Date()
        }
      }
    });

    const sessionToken = generateToken();
    const expiresAt = createExpiryDate(24 * 7); // 7 days

    await prisma.session.create({
      data: {
        userId: user.id,
        token: sessionToken,
        expiresAt
      }
    });

    await cacheSession(sessionToken, user.id, 7 * 24 * 3600); // 7 days in seconds

    const { password, ...userWithoutPassword } = user;

    // Get user's workspaces
    const workspaces = await prisma.workspace.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          {
            teamMemberships: {
              some: { userId: user.id }
            }
          }
        ]
      }
    });

    return {
      user: userWithoutPassword,
      token: sessionToken,
      workspace: workspaces[0] // Return first workspace for now
    };
  }

  async signOut(token: string): Promise<void> {
    await prisma.session.deleteMany({
      where: { token }
    });

    // Invalidate user cache
    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true }
    });

    if (session) {
      await invalidateUserCache(session.userId);
    }
  }

  async getUserById(userId: string): Promise<User | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return null;
    }

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  async updateUser(userId: string, updateData: Partial<User>): Promise<User> {
    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData
    });

    const { password, ...userWithoutPassword } = user;
    await invalidateUserCache(userId);
    
    return userWithoutPassword as User;
  }
}