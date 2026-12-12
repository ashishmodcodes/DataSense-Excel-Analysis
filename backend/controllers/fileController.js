const xlsx = require("xlsx");
const { File, History } = require("../models/File");
const fs = require("fs");
const path = require("path");
const Log = require("../models/Log");

const uploadsDir = path.resolve(__dirname, "../uploads");

function resolveSafeUploadPath(storedPath) {
  const resolved = path.resolve(storedPath);
  if (!resolved.startsWith(uploadsDir + path.sep) && resolved !== uploadsDir) {
    return null;
  }
  return resolved;
}

function canAccessFile(file, user) {
  return String(file.userId) === String(user.id) || user.role === "admin";
}

function detectColumnTypes(data) {
  if (!Array.isArray(data) || data.length === 0) return {};

  const columns = Object.keys(data[0]);
  const types = {};

  for (const col of columns) {
    const nonEmpty = data
      .map((row) => row[col])
      .filter((v) => v !== undefined && v !== null && String(v).trim() !== "");

    if (nonEmpty.length === 0) {
      types[col] = "categorical";
      continue;
    }

    const allNumbers = nonEmpty.every((v) => {
      const n = Number(v);
      return !Number.isNaN(n) && Number.isFinite(n);
    });

    if (allNumbers) {
      types[col] = "numeric";
      continue;
    }

    const allDates = nonEmpty.every((v) => {
      if (v instanceof Date) return !Number.isNaN(v.getTime());
      if (typeof v === "number") return false;
      const parsed = Date.parse(String(v));
      return !Number.isNaN(parsed);
    });

    types[col] = allDates ? "date" : "categorical";
  }

  return types;
}

exports.uploadExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No Excel file uploaded' });
    }

    if (!req.user?.id) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = sheetName ? workbook.Sheets[sheetName] : null;

    if (!worksheet) {
      return res.status(400).json({ message: 'Uploaded workbook has no readable sheet' });
    }

    const jsonData = xlsx.utils.sheet_to_json(worksheet);
    const columnTypes = detectColumnTypes(jsonData);

    const newFile = await File.create({
      userId: req.user.id,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      path: req.file.path,
    });

    await Log.create({
      userId: req.user.id,
      action: 'FILE_UPLOADED',
      details: `Uploaded "${req.file.originalname}" (${jsonData.length} rows)`,
    });

    return res.status(200).json({
      message: 'File uploaded and saved successfully',
      fileId: newFile._id,
      sheetNames: workbook.SheetNames,
      rowCount: jsonData.length,
      dataPreview: jsonData.slice(0, 100),
      columnTypes,
    });
  } catch (error) {
    console.error(error);
    if (req.file?.path) {
      await fs.unlink(req.file.path).catch(() => {});
    }
    return res.status(500).json({ message: 'Excel parsing failed' });
  }
};

exports.getFileSummary = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { groupBy, metric, agg = "sum" } = req.query;

    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ message: "File not found" });
    if (!canAccessFile(file, req.user)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const safePath = resolveSafeUploadPath(file.path);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ message: "File not found on server" });
    }

    const workbook = xlsx.readFile(safePath);
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    const columnTypes = detectColumnTypes(rows);

    let grouped = [];
    if (groupBy && metric) {
      const buckets = new Map();
      for (const row of rows) {
        const key = String(row[groupBy] ?? "Unspecified");
        const val = Number(row[metric]);
        if (!buckets.has(key)) buckets.set(key, []);
        if (!Number.isNaN(val) && Number.isFinite(val)) {
          buckets.get(key).push(val);
        }
      }

      grouped = Array.from(buckets.entries()).map(([label, vals]) => {
        let value = 0;
        if (agg === "count") value = vals.length;
        else if (agg === "avg") value = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        else if (agg === "min") value = vals.length ? Math.min(...vals) : 0;
        else if (agg === "max") value = vals.length ? Math.max(...vals) : 0;
        else value = vals.reduce((a, b) => a + b, 0);

        return { label, value: Number(value.toFixed(4)) };
      });
    }

    res.json({
      fileId: file._id,
      fileName: file.originalName,
      rowCount: rows.length,
      columns: rows.length ? Object.keys(rows[0]) : [],
      columnTypes,
      grouped,
    });
  } catch (err) {
    console.error("Summary error:", err);
    res.status(500).json({ message: "Failed to build file summary" });
  }
};

exports.updateChartOptions = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { selectedX, selectedY, chartType } = req.body;

    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ message: "File not found" });
    if (!canAccessFile(file, req.user)) {
      return res.status(403).json({ message: "Access denied" });
    }


    const history = await History.create({
      userId: req.user.id,
      fileId,
      selectedX,
      selectedY,
      chartType,
    });


    res.json({
      message: "Upload history saved",
      history,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to save history", error: err.message });
  }
};

exports.getHistoryWithChartData = async (req, res) => {
  try {
    const history = await History.find({ userId: req.user.id })
      .populate("fileId", "originalName path") // include file info
      .sort({ createdAt: -1 });

    
    const validHistory = history.filter(h => h.fileId);

    const result = validHistory.map((h) => {
      const safePath = resolveSafeUploadPath(h.fileId.path);
      if (!safePath || !fs.existsSync(safePath)) {
        return {
          _id: h._id,
          fileId: h.fileId._id,
          fileName: h.fileId.originalName,
          selectedX: h.selectedX,
          selectedY: h.selectedY,
          chartType: h.chartType,
          uploadDate: h.createdAt,
          rowsCount: 0,
          labels: [],
          data: [],
          missingFile: true,
        };
      }

      const workbook = xlsx.readFile(safePath);
      const sheet = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

      
      const labels = sheet.map((row) => row[h.selectedX] ?? "-");
      const data = sheet.map((row) => row[h.selectedY] ?? 0);

      return {
        _id: h._id,
        fileId: h.fileId._id,  
        fileName: h.fileId.originalName,
        selectedX: h.selectedX,
        selectedY: h.selectedY,
        chartType: h.chartType,
        uploadDate: h.createdAt,
        rowsCount: sheet.length,
        labels,
        data,
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch history with chart data" });
  }
};


exports.getAIInsights = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { selectedX, selectedY } = req.query;

    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ error: "File not found" });
    if (!canAccessFile(file, req.user)) {
      return res.status(403).json({ error: "Access denied" });
    }

    const safePath = resolveSafeUploadPath(file.path);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: "File not found on server" });
    }

    const workbook = xlsx.readFile(safePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (sheet.length === 0) {
      return res.json({ text: "The Excel file is empty.", stats: {} });
    }

    let insightsText = `The Excel file has ${sheet.length} rows.`;
    let stats = {};

    if (selectedX && selectedY) {
      const xValues = sheet
        .map((row) => Number(row[selectedX]))
        .filter((v) => !Number.isNaN(v) && Number.isFinite(v));
      const yValues = sheet
        .map((row) => Number(row[selectedY]))
        .filter((v) => !Number.isNaN(v) && Number.isFinite(v));

      if (xValues.length && yValues.length) {
        const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
        const min = (arr) => Math.min(...arr);
        const max = (arr) => Math.max(...arr);

        const meanX = avg(xValues);
        const meanY = avg(yValues);
        const numerator = xValues.reduce(
          (acc, x, i) => acc + (x - meanX) * (yValues[i] - meanY),
          0
        );
        const denominator = Math.sqrt(
          xValues.reduce((acc, x) => acc + (x - meanX) ** 2, 0) *
            yValues.reduce((acc, y) => acc + (y - meanY) ** 2, 0)
        );
        const correlation =
          denominator !== 0 ? (numerator / denominator).toFixed(2) : "0.00";

        stats = {
          [`Average ${selectedX}`]: avg(xValues).toFixed(2),
          [`Min ${selectedX}`]: min(xValues),
          [`Max ${selectedX}`]: max(xValues),
          [`Average ${selectedY}`]: avg(yValues).toFixed(2),
          [`Min ${selectedY}`]: min(yValues),
          [`Max ${selectedY}`]: max(yValues),
          [`Correlation (${selectedX} vs ${selectedY})`]: correlation,
        };

        insightsText += ` Insights are based on your selected columns: ${selectedX} and ${selectedY}.`;
      } else {
        insightsText += ` However, one of the selected columns has no numeric data.`;
      }
    } else {
      insightsText += ` Please select X and Y columns to generate detailed insights.`;
    }

    await History.findOneAndUpdate(
      { userId: req.user.id, fileId },
      { aiInsights: insightsText },
      { new: true }
    );

    return res.json({ text: insightsText, stats });
  } catch (error) {
    console.error("Error generating AI insights:", error);
    res.status(500).json({ error: "Error generating insights" });
  }
};

exports.downloadFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.fileId);
    if (!file) return res.status(404).json({ message: "File not found" });
    if (!canAccessFile(file, req.user)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const safePath = resolveSafeUploadPath(file.path);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ message: "File not found on server" });
    }
    
    res.download(safePath, file.originalName); 
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error downloading file" });
  }
};


exports.deleteById = async (req, res) => {
  try {
    const record = await History.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: "History item not found" });
    }
    if (String(record.userId) !== String(req.user.id) && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    await History.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting history item" });
  }
};

exports.deleteAll = async (req, res) => {
  try {
    await History.deleteMany({});
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error clearing history" });
  }
};
