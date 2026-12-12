// const express = require('express');
const { register, login } = require('../controllers/authController');

// const router = express.Router();



// module.exports = router;

const express = require("express");
const passport = require("../config/passport");
const authController = require("../controllers/authController");

const router = express.Router();

// Forgot & Reset Password
router.post('/register', register);
router.post('/login', login);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password/:token", authController.resetPassword);

// Google OAuth
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: `${
      process.env.FRONTEND_URL || "http://localhost:5173"
    }/login?error=google_auth_failed`,
  }),
  authController.googleCallback
);

module.exports = router;