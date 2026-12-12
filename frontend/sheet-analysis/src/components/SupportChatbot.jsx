import { useContext, useEffect, useRef, useState } from "react";
import API from "../api";
import { AuthContext } from "../auth/AuthContext";
import { ThemeContext } from "../context/ThemeContext";

function formatReplyText(text) {
  if (!text) return "";
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ");
}

export default function SupportChatbot() {
  const { authData } = useContext(AuthContext);
  const { darkMode } = useContext(ThemeContext);

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("chat"); // "chat" | "ticket" | "mine"
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I'm the DataSense Assistant. Ask how to upload spreadsheets, choose chart axes, run aggregations, or submit a ticket to an admin.",
    },
  ]);

  const [subject, setSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketFeedback, setTicketFeedback] = useState("");
  const [myTickets, setMyTickets] = useState([]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open && tab === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, tab, loading]);

  const loadMyTickets = async () => {
    try {
      const res = await API.get("/ai/tickets/my");
      setMyTickets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to fetch tickets:", err);
    }
  };

  useEffect(() => {
    if (open && tab === "mine" && authData) {
      loadMyTickets();
    }
  }, [open, tab, authData]);

  if (!authData) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = { role: "user", content: input.trim() };
    const historyToSend = [...messages, userMsg].slice(-8);
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await API.post("/ai/support-chat", {
        message: userMsg.content,
        history: historyToSend,
      });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: formatReplyText(res.data.reply) },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            err.response?.data?.message ||
            "Support chat is temporarily busy. You can switch to New Ticket to message an admin.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !ticketMessage.trim() || loading) return;
    setLoading(true);
    setTicketFeedback("");
    try {
      await API.post("/ai/tickets", {
        subject: subject.trim(),
        message: ticketMessage.trim(),
      });
      setSubject("");
      setTicketMessage("");
      setTicketFeedback("Support ticket submitted!");
      loadMyTickets();
    } catch (err) {
      setTicketFeedback(
        err.response?.data?.message || "Could not submit ticket."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`ds-chat-root ${darkMode ? "is-dark" : "is-light"}`}>
      {open && (
        <div className="ds-chat-drawer">
          <div className="ds-chat-header">
            <span className="ds-chat-title">DataSense Support</span>
            <div className="ds-chat-tabs">
              <button
                type="button"
                className={tab === "chat" ? "active" : ""}
                onClick={() => setTab("chat")}
              >
                Chat
              </button>
              <button
                type="button"
                className={tab === "ticket" ? "active" : ""}
                onClick={() => setTab("ticket")}
              >
                Ticket
              </button>
              <button
                type="button"
                className={tab === "mine" ? "active" : ""}
                onClick={() => setTab("mine")}
              >
                History
              </button>
              <button
                type="button"
                className="ds-chat-close"
                onClick={() => setOpen(false)}
                aria-label="Close support drawer"
              >
                ×
              </button>
            </div>
          </div>

          {tab === "chat" && (
            <>
              <div className="ds-chat-messages">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`ds-bubble ${
                      m.role === "user" ? "ds-bubble-user" : "ds-bubble-bot"
                    }`}
                  >
                    {m.content}
                  </div>
                ))}
                {loading && <div className="ds-typing">Assistant is typing...</div>}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSend} className="ds-chat-input-row">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question..."
                />
                <button type="submit" disabled={loading || !input.trim()}>
                  Send
                </button>
              </form>
            </>
          )}

          {tab === "ticket" && (
            <form onSubmit={handleCreateTicket} className="ds-ticket-form">
              <input
                type="text"
                placeholder="Subject (e.g., Chart or upload issue)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
              <textarea
                rows={4}
                placeholder="Describe your issue or question for the admin..."
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                required
              />
              <button type="submit" disabled={loading}>
                {loading ? "Submitting..." : "Submit Ticket"}
              </button>
              {ticketFeedback && <p className="ds-feedback">{ticketFeedback}</p>}
            </form>
          )}

          {tab === "mine" && (
            <div className="ds-ticket-list">
              {myTickets.length === 0 ? (
                <p className="ds-empty">No support tickets yet.</p>
              ) : (
                myTickets.map((t) => (
                  <div key={t._id} className="ds-ticket-item">
                    <div className="ds-ticket-top">
                      <strong>{t.subject}</strong>
                      <span className={`ds-badge status-${t.status}`}>
                        {t.status}
                      </span>
                    </div>
                    <p>{t.message}</p>
                    {t.adminReply && (
                      <div className="ds-admin-reply">
                        <strong>Admin reply:</strong> {t.adminReply}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        className="ds-chat-fab"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "✕ Close" : "💬 AI & Support"}
      </button>
    </div>
  );
}
