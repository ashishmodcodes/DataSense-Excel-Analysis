import React, { useEffect, useState } from "react";
import API from "../../api";

const AdminTicketsLogs = () => {
  const [tickets, setTickets] = useState([]);
  const [logs, setLogs] = useState([]);
  const [replies, setReplies] = useState({});
  const [statuses, setStatuses] = useState({});

  const loadData = async () => {
    try {
      const [ticketsRes, logsRes] = await Promise.all([
        API.get("/admin/tickets"),
        API.get("/admin/logs"),
      ]);
      const ticketList = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];
      setTickets(ticketList);
      setLogs(Array.isArray(logsRes.data) ? logsRes.data : []);

      const nextReplies = {};
      const nextStatuses = {};
      for (const t of ticketList) {
        nextReplies[t._id] = t.adminReply || "";
        nextStatuses[t._id] = t.status || "open";
      }
      setReplies(nextReplies);
      setStatuses(nextStatuses);
    } catch (err) {
      console.error("Failed to load tickets/logs:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveTicket = async (id) => {
    try {
      await API.put(`/admin/tickets/${id}`, {
        status: statuses[id],
        adminReply: replies[id],
      });
      loadData();
    } catch (err) {
      console.error("Failed to update ticket:", err);
    }
  };

  return (
    <div className="admin-section">
      <h2>Support Tickets</h2>
      {tickets.length === 0 ? (
        <p>No support tickets submitted yet.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Subject & Message</th>
              <th>Status</th>
              <th>Admin Reply</th>
              <th>Save</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t._id}>
                <td>
                  <div>{t.userId?.username || "User"}</div>
                  <small>{t.userId?.email}</small>
                </td>
                <td>
                  <strong>{t.subject}</strong>
                  <div>{t.message}</div>
                </td>
                <td>
                  <select
                    value={statuses[t._id] || "open"}
                    onChange={(e) =>
                      setStatuses((prev) => ({ ...prev, [t._id]: e.target.value }))
                    }
                  >
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="resolved">resolved</option>
                  </select>
                </td>
                <td>
                  <input
                    type="text"
                    value={replies[t._id] || ""}
                    onChange={(e) =>
                      setReplies((prev) => ({ ...prev, [t._id]: e.target.value }))
                    }
                    placeholder="Write response..."
                  />
                </td>
                <td>
                  <button type="button" onClick={() => handleSaveTicket(t._id)}>
                    Update
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 style={{ marginTop: "32px" }}>Recent Activity Logs</h2>
      {logs.length === 0 ? (
        <p>No activity logs recorded yet.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>User</th>
              <th>Details</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l._id}>
                <td>{l.action}</td>
                <td>{l.userId?.username || l.userId?.email || "System"}</td>
                <td>{l.details}</td>
                <td>{l.createdAt ? new Date(l.createdAt).toLocaleString() : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AdminTicketsLogs;