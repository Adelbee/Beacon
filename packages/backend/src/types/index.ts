import { z } from 'zod';

export const RoleEnum = z.enum(['OWNER', 'ADMIN', 'MEMBER']);
export type Role = z.infer<typeof RoleEnum>;

export const InvitationStatusEnum = z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED']);
export type InvitationStatus = z.infer<typeof InvitationStatusEnum>;

// User schemas
export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().optional(),
  avatarUrl: z.string().url().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// Workspace schemas
export const WorkspaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  slug: z.string(),
  ownerId: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateWorkspaceSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const UpdateWorkspaceSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
});

// Team membership schemas
export const TeamMembershipSchema = z.object({
  id: z.string(),
  userId: z.string(),
  workspaceId: z.string(),
  role: RoleEnum,
  joinedAt: z.date(),
});

export const CreateTeamMembershipSchema = z.object({
  userId: z.string(),
  workspaceId: z.string(),
  role: RoleEnum.optional(),
});

export const UpdateTeamMembershipSchema = z.object({
  role: RoleEnum.optional(),
});

// Invitation schemas
export const InvitationSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  workspaceId: z.string(),
  invitedById: z.string(),
  token: z.string(),
  role: RoleEnum,
  status: InvitationStatusEnum,
  expiresAt: z.date(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateInvitationSchema = z.object({
  email: z.string().email(),
  workspaceId: z.string(),
  role: RoleEnum.optional(),
});

// API Token schemas
export const ApiTokenSchema = z.object({
  id: z.string(),
  name: z.string(),
  token: z.string(),
  userId: z.string(),
  workspaceId: z.string(),
  permissions: z.array(z.string()),
  lastUsedAt: z.date().optional(),
  expiresAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateApiTokenSchema = z.object({
  name: z.string(),
  workspaceId: z.string(),
  permissions: z.array(z.string()),
  expiresAt: z.date().optional(),
});

// Session schemas
export const SessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  token: z.string(),
  expiresAt: z.date(),
  createdAt: z.date(),
});

// Auth response schemas
export const AuthResponseSchema = z.object({
  user: UserSchema.omit({ password: true }),
  token: z.string(),
  workspace: WorkspaceSchema.optional(),
});

export type User = z.infer<typeof UserSchema>;
export type CreateUser = z.infer<typeof CreateUserSchema>;
export type Login = z.infer<typeof LoginSchema>;
export type Workspace = z.infer<typeof WorkspaceSchema>;
export type CreateWorkspace = z.infer<typeof CreateWorkspaceSchema>;
export type UpdateWorkspace = z.infer<typeof UpdateWorkspaceSchema>;
export type TeamMembership = z.infer<typeof TeamMembershipSchema>;
export type CreateTeamMembership = z.infer<typeof CreateTeamMembershipSchema>;
export type UpdateTeamMembership = z.infer<typeof UpdateTeamMembershipSchema>;
export type Invitation = z.infer<typeof InvitationSchema>;
export type CreateInvitation = z.infer<typeof CreateInvitationSchema>;
export type ApiToken = z.infer<typeof ApiTokenSchema>;
export type CreateApiToken = z.infer<typeof CreateApiTokenSchema>;
export type Session = z.infer<typeof SessionSchema>;
export type AuthResponse = z.infer<typeof AuthResponseSchema>;