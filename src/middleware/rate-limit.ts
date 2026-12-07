import type { Request, Response, NextFunction, RequestHandler } from 'express';

type RateLimitOptions = {
  windowMs: number;
  max: number;
  message: string;
};

type Entry = { count: number; resetAt: number };

export function createRateLimiter(options: RateLimitOptions): RequestHandler {
  const entries = new Map<string, Entry>();
  let requestsSinceCleanup = 0;

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    requestsSinceCleanup += 1;

    if (requestsSinceCleanup >= 256 || entries.size > 10000) {
      requestsSinceCleanup = 0;
      for (const [key, value] of entries) {
        if (value.resetAt <= now) entries.delete(key);
      }
    }

    const key = req.ip || req.socket.remoteAddress || 'unknown';
    let entry = entries.get(key);

    if (!entry || entry.resetAt <= now) {
      if (!entry && entries.size >= 10000) {
        return res.status(503).json({ error: 'Servicio temporalmente ocupado. Intenta más tarde.' });
      }
      entry = { count: 0, resetAt: now + options.windowMs };
      entries.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > options.max) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
      return res.status(429).json({ error: options.message });
    }

    return next();
  };
}
