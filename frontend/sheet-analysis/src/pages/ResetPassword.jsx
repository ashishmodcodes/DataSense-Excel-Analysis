import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import API from "../api";
import "../styles/Login.css";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await API.post(`/auth/reset-password/${token}`, {
        password,
      });
      setMessage(res.data?.message || "Password updated successfully.");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid or expired reset link."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-left">
        <h1 className="app-title">Excel Analytics Platform</h1>
        <p className="app-subtitle">Set a new password for your account.</p>
      </div>
      <div className="login-right">
        <form className="login-form" onSubmit={handleSubmit}>
          <h2>Reset Password</h2>
          {error && <p className="login-error">{error}</p>}
          {message && <p className="login-success">{message}</p>}

          <input
            type="password"
            placeholder="New password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={submitting}>
            {submitting ? "Updating..." : "Update Password"}
          </button>

          <p className="register-link">
            Back to <Link to="/login">Login</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;