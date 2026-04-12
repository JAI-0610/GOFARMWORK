const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { check, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');

// @route    POST api/auth/register
router.post(
  '/register',
  [
    check('name', 'Name is required').notEmpty(),
    check('username', 'Username is required').notEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('phone', 'Phone number is required').notEmpty(),
    check('password', 'Password must be at least 6 characters').isLength({ min: 6 }),
    check('userType', 'User type is required').isIn(['hire', 'work']),
    check('avatar', 'Avatar must be a string').optional().isString()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, username, email, phone, password, userType, avatar = '' } = req.body;

    try {
      if (userType === 'work' && !avatar.trim()) {
        return res.status(400).json({ msg: 'Worker registration requires a live face photo.' });
      }

      let user = await User.findOne({
        $or: [{ email }, { username }]
      });
      if (user) {
        return res.status(400).json({ msg: 'User already exists with this email or username' });
      }

      user = new User({
        name,
        username,
        email,
        phone,
        password,
        userType,
        avatar,
        approvalStatus: 'pending',
        approvalNotes: 'Awaiting admin review'
      });

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);

      await user.save();

      const payload = { user: { id: user.id } };
      jwt.sign(
        payload,
        process.env.JWT_SECRET,
        { expiresIn: '7d' },
        (err, token) => {
          if (err) throw err;
          res.json({ token, user: { id: user.id, name, username, email, phone, userType, avatar: user.avatar } });
        }
      );
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  }
);

// @route    POST api/auth/login
router.post(
  '/login',
  [
    check('identifier', 'Username or email is required').notEmpty(),
    check('password', 'Password is required').exists(),
    check('facePhoto', 'Face photo must be a string').optional().isString()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { identifier, password, facePhoto = '' } = req.body;

    try {
      let user = await User.findOne({
        $or: [{ email: identifier }, { username: identifier }]
      });
      if (!user) {
        return res.status(400).json({ msg: 'Invalid credentials' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ msg: 'Invalid credentials' });
      }

      if (user.userType === 'work' && !facePhoto.trim()) {
        return res.status(400).json({ msg: 'Worker login requires a live face photo.' });
      }

      if (user.approvalStatus === 'pending') {
        return res.status(403).json({ msg: 'Your account is waiting for admin approval.' });
      }

      if (user.approvalStatus === 'rejected') {
        return res.status(403).json({ msg: 'Your account was rejected by admin. Please contact support.' });
      }

      if (user.userType === 'work' && facePhoto.trim()) {
        user.avatar = facePhoto;
        await user.save();
      }

      const payload = { user: { id: user.id } };
      jwt.sign(
        payload,
        process.env.JWT_SECRET,
        { expiresIn: '7d' },
        (err, token) => {
          if (err) throw err;
          res.json({
            token,
            user: {
              id: user.id,
              name: user.name,
              username: user.username,
              email: user.email,
              phone: user.phone,
              userType: user.userType,
              avatar: user.avatar,
              approvalStatus: user.approvalStatus || 'approved'
            }
          });
        }
      );
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  }
);

// @route    GET api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route    PUT api/auth/me
router.put(
  '/me',
  [
    auth,
    check('name', 'Name is required').optional().notEmpty(),
    check('phone', 'Phone number is required').optional().notEmpty(),
    check('email', 'Please include a valid email').optional().isEmail(),
    check('username', 'Username is required').optional().notEmpty(),
    check('avatar', 'Avatar must be a string').optional().isString(),
    check('razorpayLinkedAccountId', 'Linked account ID must be a string').optional().isString(),
    check('payoutEnabled', 'Payout enabled must be true or false').optional().isBoolean()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const allowedUpdates = ['name', 'phone', 'email', 'username', 'avatar', 'skills', 'razorpayLinkedAccountId', 'payoutEnabled'];
    const update = {};

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        update[field] = req.body[field];
      }
    });

    try {
      if (update.email) {
        const existingEmail = await User.findOne({ email: update.email, _id: { $ne: req.user.id } });
        if (existingEmail) {
          return res.status(400).json({ msg: 'Email is already in use' });
        }
      }

      if (update.username) {
        const existingUsername = await User.findOne({ username: update.username, _id: { $ne: req.user.id } });
        if (existingUsername) {
          return res.status(400).json({ msg: 'Username is already in use' });
        }
      }

      const user = await User.findByIdAndUpdate(req.user.id, update, {
        new: true,
        runValidators: true
      }).select('-password');

      if (!user) {
        return res.status(404).json({ msg: 'User not found' });
      }

      res.json(user);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  }
);

module.exports = router;
