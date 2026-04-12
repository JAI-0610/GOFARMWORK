const jwt = require('jsonwebtoken');

module.exports = function adminAuth(req, res, next) {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded?.admin !== true) {
      return res.status(403).json({ msg: 'Admin access required' });
    }

    req.admin = {
      email: decoded.email || process.env.ADMIN_EMAIL
    };
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
};
