import jwt from 'jsonwebtoken';
import { env } from './env.js';

const ACCESS_TOKEN_TTL = '8h';
const JWT_ALGORITHM = 'HS256';

// Signs an admin access token. The admin id is stored in the standard `sub` claim.
export function signAccessToken(adminId: string): string {
  return jwt.sign({}, env.JWT_SECRET, { subject: adminId, expiresIn: ACCESS_TOKEN_TTL });
}

// Returns the admin id (`sub`) when the token is valid and was signed with our secret; otherwise null.
export function verifyAccessToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [JWT_ALGORITHM] });

    if (typeof payload === 'string') {
      return null;
    }

    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}
