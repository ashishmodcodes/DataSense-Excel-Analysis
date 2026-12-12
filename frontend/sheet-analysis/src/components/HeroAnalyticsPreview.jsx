import { useEffect, useState } from "react";

const SAMPLE_SLIDES = [
  {
    file: "Q4_Revenue_2026.xlsx",
    metric: "+28.4% Growth",
    insight: "AI Insight: Electronics led Q4 revenue across 1,420 rows.",
    bars: [
      { label: "Jan", value: 48 },
      { label: "Feb", value: 64 },
      { label: "Mar", value: 58 },
      { label: "Apr", value: 82 },
      { label: "May", value: 95 },
    ],
  },
  {
    file: "Regional_Sales.xlsx",
    metric: "Top: West Zone",
    insight: "AI Formula: =SUMIFS(Sales, Region, \"West\") • 0 missing cells.",
    bars: [
      { label: "North", value: 70 },
      { label: "South", value: 54 },
      { label: "East", value: 66 },
      { label: "West", value: 92 },
      { label: "Central", value: 61 },
    ],
  },
];

export default function HeroAnalyticsPreview() {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SAMPLE_SLIDES.length);
    }, 3600);
    return () => clearInterval(id);
  }, []);

  const current = SAMPLE_SLIDES[slideIndex];

  return (
    <div className="hero-preview-card">
      <div className="preview-topbar">
        <div className="preview-dots">
          <span />
          <span />
          <span />
        </div>
        <span className="preview-filename">📊 {current.file}</span>
        <span className="preview-badge">{current.metric}</span>
      </div>

      <div className="preview-bars">
        {current.bars.map((bar) => (
          <div key={bar.label} className="preview-bar-col">
            <div className="preview-bar-track">
              <div
                className="preview-bar-fill"
                style={{ height: `${bar.value}%` }}
              />
            </div>
            <span className="preview-bar-label">{bar.label}</span>
          </div>
        ))}
      </div>

      <div className="preview-ai-strip">
        <span className="ai-pill">AI</span>
        <p>{current.insight}</p>
      </div>
    </div>
  );
}