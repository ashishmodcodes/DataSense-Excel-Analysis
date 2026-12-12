
const express = require("express");
const router = express.Router();
const checkAdmin = require("../middleware/checkAdmin");
const User = require("../models/User");
const { File, History } = require("../models/File");
const Log = require("../models/Log");
const SupportTicket = require("../models/SupportTicket");


router.get("/stats", checkAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();

    const activeUsers = await User.countDocuments({
      lastLogin: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    });

    const totalUploads = await File.countDocuments();
    const openTickets = await SupportTicket.countDocuments({ status: "open" });

    const chartTypes = await History.aggregate([
      { $group: { _id: "$chartType", count: { $sum: 1 } } },
    ]);

    res.json({ totalUsers, activeUsers, totalUploads, openTickets, chartTypes });
  } catch (err) {
    console.error("Stats error:", err);
    res.status(500).json({ error: err.message });
  }
});


router.get("/users", checkAdmin, async (req, res) => {
  try {
    const users = await User.find({}, "-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


router.put("/users/:id/block", checkAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot block an admin" });
    }

    user.blocked = true;
    await user.save();

    await Log.create({
      userId: req.user.id,
      action: "USER_BLOCKED",
      details: `Blocked user ${user.email} (${user._id})`,
    });

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/users/:id/unblock", checkAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot unblock an admin" });
    }

    user.blocked = false;
    await user.save();

    await Log.create({
      userId: req.user.id,
      action: "USER_UNBLOCKED",
      details: `Unblocked user ${user.email} (${user._id})`,
    });

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


router.delete("/users/:id", checkAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot delete an admin" });
    }

    await User.findByIdAndDelete(req.params.id);

    await Log.create({
      userId: req.user.id,
      action: "USER_DELETED",
      details: `Deleted user ${user.email} (${user._id})`,
    });

    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


router.get("/files", checkAdmin, async (req, res) => {
  try {
    const files = await File.find().populate("userId", "username email");
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/files/:id", checkAdmin, async (req, res) => {
  try {
    const deleted = await File.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "File not found" });

    await Log.create({
      userId: req.user.id,
      action: "FILE_DELETED_BY_ADMIN",
      details: `Deleted file "${deleted.originalName}" (${deleted._id})`,
    });

    res.json({ message: "File deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/logs", checkAdmin, async (req, res) => {
  try {
    const logs = await Log.find()
      .populate("userId", "username email")
      .sort({ createdAt: -1 })
      .limit(200);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/tickets", checkAdmin, async (req, res) => {
  try {
    const tickets = await SupportTicket.find()
      .populate("userId", "username email blocked")
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/tickets/:id", checkAdmin, async (req, res) => {
  try {
    const { status, adminReply } = req.body;
    const allowedStatuses = ["open", "in_progress", "resolved"];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid ticket status" });
    }

    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    if (status) ticket.status = status;
    if (typeof adminReply === "string") ticket.adminReply = adminReply.trim();
    await ticket.save();

    await Log.create({
      userId: req.user.id,
      action: "TICKET_UPDATED",
      details: `Updated ticket #${ticket._id} to ${ticket.status}`,
    });

    res.json(ticket);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;

