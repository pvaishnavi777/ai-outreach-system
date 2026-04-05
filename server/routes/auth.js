import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../../database/db.js';
import { body } from 'express-validator';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.post('/signup',
  [
    body('email').isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const [existingUser] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
      if (existingUser.length > 0) return res.status(400).json({ message: 'User already exists' });

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const [result] = await db.query('INSERT INTO users (email, password) VALUES (?, ?)', [email, hashedPassword]);

      const token = jwt.sign({ id: result.insertId, email }, process.env.JWT_SECRET, { expiresIn: '1h' });
      res.status(201).json({ token, user: { id: result.insertId, email } });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/login',
  [
    body('email').isEmail().withMessage('Please provide a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      let user;
      const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

      if (users.length === 0) {
        // Auto-Signup: Automatically create an account if the email doesn't exist
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const [result] = await db.query('INSERT INTO users (email, password) VALUES (?, ?)', [email, hashedPassword]);
        user = { id: result.insertId, email };
        console.log(`✅ Auto-created new user: ${email}`);
      } else {
        // Existing User: Verify password normally
        const isMatch = await bcrypt.compare(password, users[0].password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
        user = { id: users[0].id, email: users[0].email };
      }

      const token = jwt.sign(user, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '1h' });
      res.json({ token, user });
    } catch (err) {
      next(err);
    }
  }
);

export default router;