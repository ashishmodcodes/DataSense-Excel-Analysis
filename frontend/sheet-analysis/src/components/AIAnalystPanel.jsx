import { useEffect, useState } from "react";
import API from "../api";

export default function AIAnalystPanel({ fileId, fileName, columnTypes = {} }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState("");

  const columns = Object.keys(columnTypes).filter((c) => c !== "0");
  const numericCols = columns.filter((c) => columnTypes[c] === "numeric");

  const [groupBy, setGroupBy] = useState("");
  const [metric, setMetric] = useState("");
  const [agg, setAgg] = useState("sum");
  const [groupedRows, setGroupedRows] = useState([]);
  const [loadingSummary, setLoadingSummary] = useState(false);

  useEffect(() => {
    setAnswer("");
    setAiError("");
    setGroupedRows([]);
    setGroupBy(columns[0] || "");
    setMetric(numericCols[0] || "");
  }, [fileId]);

  if (!fileId) return null;

  const handleAskAI = async (e) => {
    e.preventDefault();
    if (!question.trim() || loadingAI) return;
    setLoadingAI(true);
    setAiError("");
    try {
      const res = await API.post("/ai/analyze-file", {
        fileId,
        question: question.trim(),
      });
      setAnswer(res.data.answer);
    } catch (err) {
      setAiError(err.response?.data?.message || "Failed to get AI analysis.");
    } finally {
      setLoadingAI(false);
    }
  };

  const handleGroupSummary = async (e) => {
    e.preventDefault();
    if (!groupBy || !metric) return;
    setLoadingSummary(true);
    try {
      const res = await API.get(`/files/summary/${fileId}`, {
        params: { groupBy, metric, agg },
      });
      setGroupedRows(res.data.grouped || []);
    } catch (err) {
      console.error("Failed to compute summary:", err);
    } finally {
      setLoadingSummary(false);
    }
  };

  return (
    <div className="ai-analyst-card">
      <div className="ai-section-block">
        <h3>✨ AI Spreadsheet Analyst & Formula Copilot</h3>
        <p className="ai-subtext">
          Active file: <strong>{fileName || fileId}</strong>. Ask about trends,
          missing cells, anomalies, or Excel formulas (<code>SUMIFS</code>,{" "}
          <code>XLOOKUP</code>, <code>AVERAGEIFS</code>).
        </p>

        <form onSubmit={handleAskAI} className="ai-query-form">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Which category has the highest total and what Excel formula calculates it?"
            className="ai-input"
          />
          <button type="submit" disabled={loadingAI || !question.trim()}>
            {loadingAI ? "Analyzing..." : "Ask AI"}
          </button>
        </form>

        {aiError && <p className="ai-error">{aiError}</p>}
        {answer && <div className="ai-response-box">{answer}</div>}
      </div>

      <div className="ai-section-block ai-divider">
        <h4>📊 Grouped Aggregation Explorer</h4>
        <form onSubmit={handleGroupSummary} className="agg-form">
          <label>
            Group By:
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
            >
              <option value="">Select column</option>
              {columns.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label>
            Metric:
            <select value={metric} onChange={(e) => setMetric(e.target.value)}>
              <option value="">Select numeric column</option>
              {numericCols.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label>
            Aggregation:
            <select value={agg} onChange={(e) => setAgg(e.target.value)}>
              <option value="sum">Sum</option>
              <option value="avg">Average</option>
              <option value="min">Min</option>
              <option value="max">Max</option>
              <option value="count">Count</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={loadingSummary || !groupBy || !metric}
          >
            {loadingSummary ? "Calculating..." : "Run Aggregation"}
          </button>
        </form>

        {groupedRows.length > 0 && (
          <div className="agg-table-wrap">
            <table className="agg-table">
              <thead>
                <tr>
                  <th>{groupBy}</th>
                  <th>
                    {agg.toUpperCase()}({metric})
                  </th>
                </tr>
              </thead>
              <tbody>
                {groupedRows.map((r) => (
                  <tr key={r.label}>
                    <td>{r.label}</td>
                    <td>{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
