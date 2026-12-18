import React, { useState } from "react";
import { Leaf, LockKeyhole } from "lucide-react";

export default function SetPasswordScreen({
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  onSubmit,
  error,
  submitting,
}) {
  const [showPassword, setShowPassword] = useState(false);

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
          maxWidth: 440,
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
          <span
            style={{
              color: "#15803d",
              display: "inline-flex",
              marginBottom: 12,
            }}
          >
            <LockKeyhole size={22} />
          </span>
          <h1 style={{ fontSize: 27, margin: "0 0 8px", color: "#17211b" }}>
            Set your password
          </h1>
          <p
            style={{
              margin: 0,
              color: "#64748b",
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            Your invitation is verified. Create a password to secure your
            StockNest account.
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
            New password
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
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
            Confirm password
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Enter the password again"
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
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "#64748b",
              fontSize: 13,
            }}
          >
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
            />
            Show password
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
            {submitting ? "Saving password…" : "Save password and continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
