const express = require('express');
const router = express.Router();
const { login, seedDemoUsers, getMe, logout } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/login', login);
router.post('/seed-demo-users', seedDemoUsers); // dev only
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

module.exports = router;
