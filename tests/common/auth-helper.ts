import jwt from 'jsonwebtoken';
import { UserDocument, UserRole } from '@src/models/User';

export function generateAuthToken(user: { _id: string; email: string; role: UserRole }): string {
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET || 'default-secret',
    { expiresIn: '24h' }
  );
}

export function getAuthHeaders(token: string) {
  return {
    'Authorization': `Bearer ${token}`
  };
}

export function createUserTokens(dbUsers: UserDocument[]) {
  const adminUser = dbUsers.find(user => user.role === UserRole.ADMIN);
  const editorUser = dbUsers.find(user => user.role === UserRole.EDITOR);
  const viewerUser = dbUsers.find(user => user.role === UserRole.VIEWER);

  return {
    adminToken: adminUser ? generateAuthToken({
      _id: adminUser._id!.toString(),
      email: adminUser.email,
      role: adminUser.role
    }) : '',
    editorToken: editorUser ? generateAuthToken({
      _id: editorUser._id!.toString(),
      email: editorUser.email,
      role: editorUser.role
    }) : '',
    viewerToken: viewerUser ? generateAuthToken({
      _id: viewerUser._id!.toString(),
      email: viewerUser.email,
      role: viewerUser.role
    }) : ''
  };
}