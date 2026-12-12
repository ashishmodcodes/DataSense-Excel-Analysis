const { GoogleGenAI } = require("@google/genai");
const xlsx = require("xlsx");
const { File } = require("../models/File");
const SupportTicket = require("../models/SupportTicket");
const Log = require("../models/Log");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL_NAME = "gemini-3.8-flash";

function buildDatasetSummary(rows, maxSampleRows = 15) {
  const columns = rows.length ? Object.keys(rows[0]) : [];
  const nullCounts = {};
  const numericStats = {};

  for (const col of columns) {
    let nulls = 0;
    const nums = [];

    for (const row of rows) {
      const val = row[col];
      if (val === undefined || val === null || String(val).trim() === "") {
        nulls += 1;
        continue;
      }
      const num = Number(val);
      if (!Number.isNaN(num) && Number.isFinite(num)) {
        nums.push(num);
      }
    }

    nullCounts[col] = nulls;

    if (nums.length > 0) {
      const sum = nums.reduce((acc, n) => acc + n, 0);
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      numericStats[col] = {
        count: nums.length,
        sum: Number(sum.toFixed(4)),
        avg: Number((sum / nums.length).toFixed(4)),
        min,
        max,
      };
    }
  }

  return {
    totalRows: rows.length,
    columns,
    nullCounts,
    numericStats,
    sampleRows: rows.slice(0, maxSampleRows),
  };
}

exports.askAboutFile = async (req, res) => {
  try {
    const { fileId, question } = req.body;
    if (!fileId || !question?.trim()) {
      return res.status(400).json({ message: "fileId and question are required" });
    }

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ message: "File not found" });
    }

    if (String(file.userId) !== String(req.user.id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to access this file" });
    }

    const workbook = xlsx.readFile(file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet);
    const summary = buildDatasetSummary(rows);

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "You are DataSense AI, an Excel and spreadsheet analytics assistant.",
                "Use the provided dataset summary and sample rows to answer accurately.",
                "If an exact full-dataset answer cannot be determined from the summary/sample alone, state that clearly and provide the exact Excel formula (such as SUMIFS, XLOOKUP, or AVERAGEIFS) or aggregation needed.",
                `Dataset summary: ${JSON.stringify(summary)}`,
                `Question: ${question.trim()}`,
              ].join("\n\n"),
            },
          ],
        },
      ],
    });

    await Log.create({
      userId: req.user.id,
      action: "AI_FILE_QUERY",
      details: `Queried "${file.originalName}" (${file._id})`,
    });

    res.json({
      fileId: file._id,
      fileName: file.originalName,
      answer: response.text,
    });
  } catch (err) {
    console.error("AI file analysis error:", err);
    res.status(500).json({ message: "Failed to generate AI analysis" });
  }
};

exports.supportChatbot = async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const formattedHistory = Array.isArray(history)
      ? history.slice(-8).map((turn) => ({
          role: turn.role === "assistant" ? "model" : "user",
          parts: [{ text: String(turn.content || "") }],
        }))
      : [];

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        ...formattedHistory,
        {
          role: "user",
          parts: [
            {
              text: [
                "You are the DataSense Support & Onboarding Assistant.",
                "Help users with uploading .xlsx/.xls spreadsheets, selecting X/Y columns and chart types, viewing history, understanding user vs. admin roles, and using AI insights.",
                "Keep answers clear, concise, and practical. If a user needs an account unblocked or manual help from an administrator, tell them to submit a support ticket.",
                `User message: ${message.trim()}`,
              ].join("\n"),
            },
          ],
        },
      ],
    });

    res.json({ reply: response.text });
  } catch (err) {
    console.error("Support chatbot error:", err);
    res.status(500).json({ message: "Support assistant unavailable right now" });
  }
};

exports.createTicket = async (req, res) => {
  try {
    const { subject, message } = req.body;
    if (!subject?.trim() || !message?.trim()) {
      return res.status(400).json({ message: "Subject and message are required" });
    }

    const ticket = await SupportTicket.create({
      userId: req.user.id,
      subject: subject.trim(),
      message: message.trim(),
    });

    await Log.create({
      userId: req.user.id,
      action: "SUPPORT_TICKET_CREATED",
      details: `Ticket #${ticket._id}: ${ticket.subject}`,
    });

    res.status(201).json(ticket);
  } catch (err) {
    console.error("Create ticket error:", err);
    res.status(500).json({ message: "Failed to create support ticket" });
  }
};

exports.getMyTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(tickets);
  } catch (err) {
    console.error("Get tickets error:", err);
    res.status(500).json({ message: "Failed to fetch tickets" });
  }
};