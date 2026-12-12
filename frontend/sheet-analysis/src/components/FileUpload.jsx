import React, { useState } from "react";
import { Bar, Line, Pie } from "react-chartjs-2";
import "../styles/FileUpload.css";
import { saveAs } from "file-saver";
import API from "../api";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  ArcElement,
  PointElement,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  ArcElement,
  PointElement,
  Tooltip,
  Legend
);

const SLICE_COLORS = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#f97316",
  "#14b8a6",
];

const FileUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [fileId, setFileId] = useState(null);
  const [columnTypes, setColumnTypes] = useState(null);
  const [dataPreview, setDataPreview] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [selectedX, setSelectedX] = useState("");
  const [selectedY, setSelectedY] = useState("");
  const [chartType, setChartType] = useState("bar");

  const uploadFile = async (fileToUpload) => {
    if (!fileToUpload) return;
    const formData = new FormData();
    formData.append("file", fileToUpload);

    setUploading(true);
    try {
      const res = await API.post("/files/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const {
        fileId: uploadedId,
        columnTypes: detectedTypes,
        dataPreview: previewRows,
      } = res.data;

      setFileId(uploadedId);
      setColumnTypes(detectedTypes);
      setDataPreview(Array.isArray(previewRows) ? previewRows : []);
      setFile(fileToUpload);

      const cols = Object.keys(detectedTypes || {}).filter((col) => isNaN(col));
      const defaultX =
        cols.find((col) => detectedTypes[col] !== "numeric") || cols[0] || "";
      const defaultY =
        cols.find((col) => detectedTypes[col] === "numeric") || "";

      setSelectedX(defaultX);
      setSelectedY(defaultY);
      setChartType("bar");

      if (onUploadSuccess) {
        onUploadSuccess(res.data, fileToUpload);
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert(error.response?.data?.message || "Failed to upload file.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) setFile(selectedFile);
  };

  const handleUploadClick = () => {
    if (!file) return alert("Please select an Excel file first.");
    uploadFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles && droppedFiles.length > 0) {
      const droppedFile = droppedFiles[0];
      setFile(droppedFile);
      uploadFile(droppedFile);
    }
  };

  const handleChartOptionsSubmit = async () => {
    if (!selectedX || !selectedY || !chartType || !fileId) {
      alert("Please select X-axis, Y-axis, and Chart Type.");
      return;
    }

    try {
      await API.put(`/files/${fileId}/chart-options`, {
        selectedX,
        selectedY,
        chartType,
      });
      alert("Chart options saved successfully.");
    } catch (error) {
      console.error("Chart option save error:", error);
      alert("Failed to save chart options.");
    }
  };

  const barCount = dataPreview.length;
  const minChartWidth = Math.max(600, barCount * 36);

  const chartData = {
    labels: dataPreview.map((row) => String(row[selectedX] ?? "")),
    datasets: [
      {
        label: selectedY,
        data: dataPreview.map((row) => Number(row[selectedY]) || 0),
        backgroundColor:
          chartType === "pie"
            ? dataPreview.map((_, i) => SLICE_COLORS[i % SLICE_COLORS.length])
            : "rgba(37, 99, 235, 0.78)",
        borderColor: chartType === "pie" ? "#ffffff" : "rgba(37, 99, 235, 1)",
        borderWidth: 1.5,
        borderRadius: chartType === "bar" ? 6 : 0,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: {
        right: 20,
        left: 6,
        bottom: 8,
      },
    },
    plugins: {
      legend: {
        position: "top",
      },
      tooltip: {
        callbacks: {
          title: (items) => items[0]?.label || "",
        },
      },
    },
    scales:
      chartType === "pie"
        ? undefined
        : {
            x: {
              ticks: {
                autoSkip: false,
                maxRotation: 45,
                minRotation: 45,
                font: {
                  size: 11,
                },
              },
            },
            y: {
              beginAtZero: true,
            },
          },
  };

  const downloadChart = () => {
    const canvas = document.getElementById("chartCanvas");
    if (canvas) {
      const image = canvas.toDataURL("image/png");
      saveAs(image, `${file?.name?.replace(/\.[^/.]+$/, "") || "chart"}.png`);
    }
  };

  const renderChart = () => {
    if (!selectedX || !selectedY || dataPreview.length === 0) return null;

    const props = {
      id: "chartCanvas",
      data: chartData,
      options: chartOptions,
    };

    const chartEl = (() => {
      switch (chartType) {
        case "bar":
          return <Bar {...props} />;
        case "line":
          return <Line {...props} />;
        case "pie":
          return <Pie {...props} />;
        default:
          return null;
      }
    })();

    if (chartType === "pie") {
      return chartEl;
    }

    return (
      <div
        style={{
          width: `${minChartWidth}px`,
          minWidth: "100%",
          height: "100%",
        }}
      >
        {chartEl}
      </div>
    );
  };

  const renderCellValue = (val) => {
    const str = String(val ?? "");
    if (str.startsWith("http://") || str.startsWith("https://")) {
      return (
        <a
          href={str}
          target="_blank"
          rel="noreferrer"
          className="preview-cell-link"
        >
          {str}
        </a>
      );
    }
    return str;
  };

  const allColumns = columnTypes
    ? Object.keys(columnTypes).filter((col) => isNaN(col))
    : [];
  const numericColumns = allColumns.filter(
    (col) => columnTypes[col] === "numeric"
  );

  return (
    <div
      className={`file-upload-wrapper ${dragging ? "dragging" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="file-upload-header">
        <input
          type="file"
          accept=".xlsx, .xls"
          onChange={handleFileChange}
          id="fileInput"
          className="hidden-input"
        />
        <label htmlFor="fileInput" className="upload-label">
          📁 Choose Excel File
        </label>
        <button
          type="button"
          onClick={handleUploadClick}
          className="upload-btn"
          disabled={uploading || !file}
        >
          {uploading ? "Uploading..." : "⬆ Upload File"}
        </button>
      </div>

      {file && (
        <p className="selected-file">
          Selected File: <strong>{file.name}</strong>
        </p>
      )}

      {dataPreview.length > 0 && (
        <div className="data-preview">
          <h4>📄 Data Preview</h4>
          <table>
            <thead>
              <tr>
                {Object.keys(dataPreview[0]).map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dataPreview.map((row, i) => (
                <tr key={i}>
                  {Object.keys(row).map((col) => (
                    <td key={col}>{renderCellValue(row[col])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {columnTypes && (
        <div className="chart-options-panel">
          <h3>Select Chart Options</h3>

          <div className="form-group">
            <label>X-Axis:</label>
            <select
              value={selectedX}
              onChange={(e) => setSelectedX(e.target.value)}
            >
              <option value="" disabled>
                -- Select X Axis --
              </option>
              {allColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Y-Axis (Numeric):</label>
            <select
              value={selectedY}
              onChange={(e) => setSelectedY(e.target.value)}
            >
              <option value="" disabled>
                -- Select Y Axis --
              </option>
              {numericColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Chart Type:</label>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value)}
            >
              <option value="bar">Bar</option>
              <option value="line">Line</option>
              <option value="pie">Pie</option>
            </select>
          </div>

          <button
            type="button"
            className="save-options-btn"
            onClick={handleChartOptionsSubmit}
          >
            Save Chart Options
          </button>
        </div>
      )}

      {selectedX && selectedY && dataPreview.length > 0 && (
        <>
          <div className="chart-preview">{renderChart()}</div>
          <button
            type="button"
            onClick={downloadChart}
            className="download-btn"
          >
            ⬇ Download Chart
          </button>
        </>
      )}
    </div>
  );
};

export default FileUpload;