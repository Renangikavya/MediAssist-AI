export function createOriginGuard(origins, { requireOrigin = false } = {}) {
  const allowedOrigins = new Set(origins.map((origin) => {
    try {
      return new URL(origin).origin;
    } catch {
      return '';
    }
  }));

  return (req, res, next) => {
    const unsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const isApiRequest = req.path.startsWith('/api/');
    if (!isApiRequest || !unsafeMethod) return next();

    const origin = req.get('origin');
    if (!origin) {
      if (req.get('sec-fetch-site') === 'cross-site' || requireOrigin) {
        return res.status(403).json({ error: { message: 'A trusted request origin is required' } });
      }
      return next();
    }

    let normalizedOrigin;
    try {
      normalizedOrigin = new URL(origin).origin;
    } catch {
      return res.status(403).json({ error: { message: 'Untrusted request origin' } });
    }
    if (!allowedOrigins.has(normalizedOrigin)) {
      return res.status(403).json({ error: { message: 'Untrusted request origin' } });
    }
    return next();
  };
}
