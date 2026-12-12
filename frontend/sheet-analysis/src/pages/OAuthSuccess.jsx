import React, { useEffect, useContext, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthContext } from "../auth/AuthContext";

const OAuthSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuthFromOAuth } = useContext(AuthContext);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const token = searchParams.get("token");
    const rawUser = searchParams.get("user");

    if (!token) {
      navigate("/login?error=missing_token", { replace: true });
      return;
    }

    let parsedUser = null;
    if (rawUser) {
      try {
        parsedUser = JSON.parse(decodeURIComponent(rawUser));
      } catch (err) {
        console.error("Failed to parse OAuth user param:", err);
      }
    }

    setAuthFromOAuth(token, parsedUser);
    navigate("/", { replace: true });
  }, [searchParams, navigate, setAuthFromOAuth]);

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <p>Signing you in with Google...</p>
    </div>
  );
};

export default OAuthSuccess;