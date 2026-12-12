const express = require("express");
const rateLimit = require("express-rate-limit");
const auth = require("../middleware/authMiddleware");
const {
  askAboutFile,
  supportChatbot,
  createTicket,
  getMyTickets,
} = require("../controllers/aiController");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many AI requests. Please try again shortly." },
});

router.post("/analyze-file", auth, aiLimiter, askAboutFile);
router.post("/support-chat", auth, aiLimiter, supportChatbot);
router.post("/tickets", auth, createTicket);
router.get("/tickets/my", auth, getMyTickets);

module.exports = router;