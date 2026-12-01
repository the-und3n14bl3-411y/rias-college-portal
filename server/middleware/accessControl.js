function hasRegistrarRole(user, rolesClaim) {
  const roles = user && user[rolesClaim];
  return Array.isArray(roles) && roles.includes('registrar');
}

function requireAuthenticatedApi(req, res, next) {
  if (!req.oidc || typeof req.oidc.isAuthenticated !== 'function' || !req.oidc.isAuthenticated()) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  next();
}

function createRequireRegistrarApi(rolesClaim) {
  return (req, res, next) => {
    if (!hasRegistrarRole(req.oidc && req.oidc.user, rolesClaim)) {
      return res.status(403).json({ message: 'Registrar access required.' });
    }
    next();
  };
}

function createRequireRegistrarPage(rolesClaim) {
  return (req, res, next) => {
    if (!hasRegistrarRole(req.oidc && req.oidc.user, rolesClaim)) {
      return res.status(403).type('text').send('Registrar access required.');
    }
    next();
  };
}

module.exports = {
  createRequireRegistrarApi,
  createRequireRegistrarPage,
  hasRegistrarRole,
  requireAuthenticatedApi,
};
