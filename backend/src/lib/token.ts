import jwt from 'jsonwebtoken';

const TOKEN_LIFETIME = '7d';
const MIN_SECRET_LENGTH = 32;

/** Returns the signing secret, or throws if it is missing or too short. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set in backend/.env and be at least ${MIN_SECRET_LENGTH} characters long. See .env.example.`
    );
  }

  return secret;
}

/** Creates a signed login token for a user. */
export function createToken(userId: string): string {
  return jwt.sign({}, getJwtSecret(), {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: TOKEN_LIFETIME,
  });
}

/** Returns the user id from a valid token, or null if it is invalid or expired. */
export function verifyToken(token: string): string | null {
  const secret = getJwtSecret();

  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    return typeof payload === 'string' ? null : payload.sub ?? null;
  } catch {
    return null;
  }
}
