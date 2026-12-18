import React from "react";
import { Leaf } from "lucide-react";

function LoginScreen({
  email,
  setEmail,
  password,
  setPassword,
  onSubmit,
  error,
  submitting,
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background:
          "linear-gradient(135deg,#f0fdf4 0%,#f8fafc 55%,#eff6ff 100%)",
        fontFamily:
          'Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 430,
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 24,
          padding: 32,
          boxShadow: "0 24px 70px rgba(15,23,42,.10)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 30,
          }}
        >
          <span
            style={{
              width: 48,
              height: 48,
              borderRadius: 15,
              display: "grid",
              placeItems: "center",
              background: "#dcfce7",
              color: "#15803d",
            }}
          >
            <Leaf size={25} />
          </span>
          <span>
            <strong
              style={{
                display: "block",
                fontSize: 25,
                letterSpacing: "-1px",
                color: "#17211b",
              }}
            >
              stocknest
            </strong>
            <small
              style={{
                color: "#64748b",
                letterSpacing: 1.2,
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              SHOP MANAGEMENT
            </small>
          </span>
        </div>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 27, margin: "0 0 8px", color: "#17211b" }}>
            Welcome back
          </h1>
          <p
            style={{
              margin: 0,
              color: "#64748b",
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            Sign in with the account provided by your StockNest administrator.
          </p>
        </div>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 17 }}>
          <label
            style={{
              display: "grid",
              gap: 7,
              color: "#334155",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Email address
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@business.com"
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "13px 14px",
                border: "1px solid #cbd5e1",
                borderRadius: 11,
                fontSize: 15,
                outlineColor: "#16a34a",
              }}
            />
          </label>
          <label
            style={{
              display: "grid",
              gap: 7,
              color: "#334155",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "13px 14px",
                border: "1px solid #cbd5e1",
                borderRadius: 11,
                fontSize: 15,
                outlineColor: "#16a34a",
              }}
            />
          </label>
          {error && (
            <div
              role="alert"
              style={{
                padding: "11px 13px",
                borderRadius: 10,
                background: "#fef2f2",
                color: "#b91c1c",
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={submitting}
            style={{
              border: 0,
              borderRadius: 11,
              padding: "14px 18px",
              background: submitting ? "#86b99a" : "#15803d",
              color: "#fff",
              fontSize: 15,
              fontWeight: 700,
              cursor: submitting ? "wait" : "pointer",
              marginTop: 3,
            }}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p
          style={{
            margin: "22px 0 0",
            textAlign: "center",
            fontSize: 12,
            color: "#94a3b8",
          }}
        >
          Access is managed by your StockNest administrator.
        </p>
      </div>
    </div>
  );
}


export default LoginScreen;
