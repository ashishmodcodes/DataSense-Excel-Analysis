// const User = require("../models/User");
// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");

// exports.register = async (req, res) => {
//   try {
//     let { username, email, password, adminCode } = req.body;
//     // console.log(username, email, password, adminCode);


//     email = email.toLowerCase();

//     const existingUser = await User.findOne({ email });
//     if (existingUser) {
//       return res.status(409).json({ message: "Email already registered" });
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);

//     const assignedRole = adminCode === process.env.ADMIN_CODE ? 'admin' : 'user';

//     const user = await User.create({
//       username,
//       email,
//       password: hashedPassword,
//       role: assignedRole,
//     });

//     res.status(201).json({
//       message: "Registration successful",
//       user: { id: user._id, username: user.username, role: user.role, email: user.email },
//     });
//   } catch (err) {
//     res.status(500).json({
//       message: "Server error during registration",
//       error: err.message,
//     });
//   }
// };

// exports.login = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     const user = await User.findOne({ email });

//     if (!user) {
//       return res.status(400).json({ message: "Invalid email or password" });
//     }

    
//     if (user.blocked) {
//       console.log("Blocked user tried to login:", user.email);
//       return res.status(403).json({ message: "Your account is blocked. Contact admin." });
//     }

//     const isMatch = await bcrypt.compare(password, user.password);
//     if (!isMatch) {
//       return res.status(400).json({ message: "Invalid email or password" });
//     }

    
//     user.lastLogin = new Date();
//     await user.save();

//     const token = jwt.sign(
//       { id: user._id, role: user.role },
//       process.env.JWT_SECRET,
//       { expiresIn: "1d" }
//     );

//     res.json({
//       token,
//       user: {
//         id: user._id,
//         username: user.username,
//         email: user.email,
//         role: user.role,
//         blocked: user.blocked, 
//       },
//     });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// };

// const crypto = require("crypto");
// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");
// const User = require("../models/User");

// const signToken = (user) =>
//   jwt.sign(
//     { id: user._id, email: user.email, role: user.role },
//     process.env.JWT_SECRET,
//     { expiresIn: "7d" }
//   );

// // Helper: replace console.log with nodemailer/Resend/SendGrid in production
// const sendResetEmail = async ({ to, resetUrl }) => {
//   console.log(`[Password Reset] Send to ${to}: ${resetUrl}`);
// };

// // POST /api/auth/forgot-password
// exports.forgotPassword = async (req, res) => {
//   try {
//     const { email } = req.body;
//     if (!email) {
//       return res.status(400).json({ message: "Email is required." });
//     }

//     const normalizedEmail = email.toLowerCase().trim();
//     const user = await User.findOne({ email: normalizedEmail });

//     // Always return a generic message so attackers cannot enumerate emails
//     const genericResponse = {
//       message:
//         "If an account exists for that email, a password reset link has been sent.",
//     };

//     if (!user) {
//       return res.status(200).json(genericResponse);
//     }

//     const rawToken = crypto.randomBytes(32).toString("hex");
//     const hashedToken = crypto
//       .createHash("sha256")
//       .update(rawToken)
//       .digest("hex");

//     user.resetPasswordToken = hashedToken;
//     user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
//     await user.save();

//     const frontendUrl = (
//       process.env.FRONTEND_URL || "http://localhost:5173"
//     ).replace(/\/+$/, "");
//     const resetUrl = `${frontendUrl}/reset-password/${rawToken}`;

//     await sendResetEmail({ to: user.email, resetUrl });

//     return res.status(200).json({
//       ...genericResponse,
//       // Useful during local dev while testing without an email provider
//       ...(process.env.NODE_ENV !== "production" && { devResetUrl: resetUrl }),
//     });
//   } catch (err) {
//     console.error("Forgot password error:", err);
//     return res.status(500).json({ message: "Failed to process request." });
//   }
// };

// // POST /api/auth/reset-password/:token
// exports.resetPassword = async (req, res) => {
//   try {
//     const { token } = req.params;
//     const { password } = req.body;

//     if (!password || password.length < 6) {
//       return res
//         .status(400)
//         .json({ message: "Password must be at least 6 characters." });
//     }

//     const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

//     const user = await User.findOne({
//       resetPasswordToken: hashedToken,
//       resetPasswordExpires: { $gt: new Date() },
//     });

//     if (!user) {
//       return res
//         .status(400)
//         .json({ message: "Reset link is invalid or has expired." });
//     }

//     user.password = await bcrypt.hash(password, 10);
//     user.resetPasswordToken = null;
//     user.resetPasswordExpires = null;
//     await user.save();

//     return res
//       .status(200)
//       .json({ message: "Password updated successfully. You can now log in." });
//   } catch (err) {
//     console.error("Reset password error:", err);
//     return res.status(500).json({ message: "Failed to reset password." });
//   }
// };

// // GET /api/auth/google/callback
// exports.googleCallback = (req, res) => {
//   const frontendUrl = (
//     process.env.FRONTEND_URL || "http://localhost:5173"
//   ).replace(/\/+$/, "");

//   if (!req.user) {
//     return res.redirect(`${frontendUrl}/login?error=google_auth_failed`);
//   }

//   const token = signToken(req.user);
//   const userPayload = encodeURIComponent(
//     JSON.stringify({
//       id: req.user._id,
//       username: req.user.username,
//       email: req.user.email,
//       role: req.user.role,
//     })
//   );

//   // Frontend reads ?token=...&user=... on /oauth-success and saves into AuthContext
//   return res.redirect(
//     `${frontendUrl}/oauth-success?token=${token}&user=${userPayload}`
//   );
// };

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const signToken = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

// Helper: replace console.log with nodemailer/Resend/SendGrid in production
const sendResetEmail = async ({ to, resetUrl }) => {
  console.log(`[Password Reset] Send to ${to}: ${resetUrl}`);
};

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    let { username, email, password, adminCode } = req.body;

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ message: "Username, email, and password are required" });
    }

    email = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const assignedRole =
      adminCode && process.env.ADMIN_CODE && adminCode === process.env.ADMIN_CODE
        ? "admin"
        : "user";

    const user = await User.create({
      username: username.trim(),
      email,
      password: hashedPassword,
      role: assignedRole,
    });

    return res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        email: user.email,
      },
    });
  } catch (err) {
    return res.status(500).json({
      message: "Server error during registration",
      error: err.message,
    });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (user.blocked) {
      console.log("Blocked user tried to login:", user.email);
      return res
        .status(403)
        .json({ message: "Your account is blocked. Contact admin." });
    }

    if (!user.password) {
      return res.status(400).json({
        message: "This account uses Google Sign-In. Please sign in with Google.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        blocked: user.blocked,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    const genericResponse = {
      message:
        "If an account exists for that email, a password reset link has been sent.",
    };

    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");
    const resetUrl = `${frontendUrl}/reset-password/${rawToken}`;

    await sendResetEmail({ to: user.email, resetUrl });

    return res.status(200).json({
      ...genericResponse,
      ...(process.env.NODE_ENV !== "production" && { devResetUrl: resetUrl }),
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return res.status(500).json({ message: "Failed to process request." });
  }
};

// POST /api/auth/reset-password/:token
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters." });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Reset link is invalid or has expired." });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res
      .status(200)
      .json({ message: "Password updated successfully. You can now log in." });
  } catch (err) {
    console.error("Reset password error:", err);
    return res.status(500).json({ message: "Failed to reset password." });
  }
};

// GET /api/auth/google/callback
exports.googleCallback = (req, res) => {
  const frontendUrl = (
    process.env.FRONTEND_URL || "http://localhost:5173"
  ).replace(/\/+$/, "");

  if (!req.user) {
    return res.redirect(`${frontendUrl}/login?error=google_auth_failed`);
  }

  const token = signToken(req.user);
  const userPayload = encodeURIComponent(
    JSON.stringify({
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role,
    })
  );

  return res.redirect(
    `${frontendUrl}/oauth-success?token=${token}&user=${userPayload}`
  );
};
