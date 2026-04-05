import jwt from 'jsonwebtoken';

export const verifyToken = (req, res, next) => {
  const authHeader = req.header('Authorization');

  if (!authHeader)
    return res.status(401).json({ message: 'Access denied. No token provided.' });

  const token = authHeader.split(' ')[1];
  if (!token)
    return res.status(401).json({ message: 'Access denied. Malformed token.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    req.user = decoded;
    next();
  } catch (ex) {
    console.error("JWT Error:", ex.message);
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};