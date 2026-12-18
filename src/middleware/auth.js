import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

export async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentication required' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Sign in again.' });
  }

  try {
    // Role and active status come from the database, never from the token alone
    const [rows] = await pool.query(
      `SELECT u.user_id, u.emp_id, u.role, e.is_active
       FROM user u JOIN employee e ON e.emp_id = u.emp_id
       WHERE u.user_id = ?`,
      [payload.userId]
    );
    const row = rows[0];
    if (!row || !row.is_active) {
      return res.status(401).json({ message: 'Your account is no longer active' });
    }
    req.user = { userId: row.user_id, empId: row.emp_id, role: row.role };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowed) {
  return (req, res, next) => {
    if (!req.user || !allowed.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this' });
    }
    next();
  };
}