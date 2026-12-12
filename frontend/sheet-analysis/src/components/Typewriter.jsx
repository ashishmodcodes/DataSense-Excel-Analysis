import { useEffect, useState } from "react";

const WORDS = [
  "Excel Sheets",
  "Sales Reports",
  "Business Data",
  "Financial Trends",
];

export default function TypewriterText() {
  const [wordIndex, setWordIndex] = useState(0);
  const [displayed, setDisplayed] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentWord = WORDS[wordIndex];
    const speed = isDeleting ? 45 : 85;

    const timer = setTimeout(() => {
      if (!isDeleting) {
        const next = currentWord.slice(0, displayed.length + 1);
        setDisplayed(next);
        if (next === currentWord) {
          setTimeout(() => setIsDeleting(true), 1400);
        }
      } else {
        const next = currentWord.slice(0, displayed.length - 1);
        setDisplayed(next);
        if (next === "") {
          setIsDeleting(false);
          setWordIndex((prev) => (prev + 1) % WORDS.length);
        }
      }
    }, speed);

    return () => clearTimeout(timer);
  }, [displayed, isDeleting, wordIndex]);

  return (
    <span className="typewriter-wrap">
      <span className="highlight">{displayed}</span>
      <span className="typewriter-cursor" aria-hidden="true">
        |
      </span>
    </span>
  );
}