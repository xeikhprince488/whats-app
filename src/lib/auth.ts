import bcrypt from 'bcryptjs';

export async function verifyAuth(username: string, password: string): Promise<boolean> {
  const validUsername = process.env.AUTH_USERNAME || 'admin';
  const validPassword = process.env.AUTH_PASSWORD || 'admin';

  if (username !== validUsername) {
    return false;
  }

  // For simplicity, direct comparison. In production, use hashed passwords
  return password === validPassword;
}

export function getAuthHeader(req: Request): { username: string; password: string } | null {
  const authHeader = req.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return null;
  }

  try {
    const base64Credentials = authHeader.slice(6);
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
    const [username, password] = credentials.split(':');
    
    return { username, password };
  } catch {
    return null;
  }
}
