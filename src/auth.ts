import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';

declare module 'express-session' {
  interface SessionData {
    authenticated?: boolean;
  }
}

/**
 * Middleware that blocks any request unless the session is authenticated.
 * Applied to every route except /login and its static assets.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.session.authenticated) return next();
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Not authenticated. Please log in.' });
  }
  return res.redirect('/login.html');
}

export async function handleLogin(req: Request, res: Response) {
  const { username, password } = req.body ?? {};
  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedHash = process.env.ADMIN_PASSWORD_HASH;

  if (!expectedUsername || !expectedHash) {
    return res.status(500).json({ error: 'ADMIN_USERNAME / ADMIN_PASSWORD_HASH not configured on the server.' });
  }
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Missing username or password.' });
  }

  // Constant-time-ish check: always run bcrypt.compare even on username mismatch,
  // so response timing doesn't leak whether the username was correct.
  const passwordOk = await bcrypt.compare(password, expectedHash);
  const usernameOk = username === expectedUsername;

  if (!usernameOk || !passwordOk) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  req.session.authenticated = true;
  res.json({ ok: true });
}

export function handleLogout(req: Request, res: Response) {
  req.session.destroy(() => res.json({ ok: true }));
}
