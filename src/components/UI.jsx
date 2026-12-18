import React from "react";
import { ArrowUpRight, Package, X } from "lucide-react";

function Badge({ children, tone = "gray" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
function Button({
  children,
  variant = "primary",
  size = "",
  onClick,
  icon: Icon,
  disabled = false,
  type = "button",
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`btn btn-${variant} ${size ? `btn-${size}` : ""}`}
    >
      {Icon && <Icon size={16} />}
      <span>{children}</span>
    </button>
  );
}
function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function StatCard({
  label,
  value,
  change,
  icon: Icon,
  tone = "green",
  note,
  hide,
}) {
  if (hide) return null;
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={`stat-icon icon-${tone}`}>
          <Icon size={19} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-bottom">
        {change && (
          <span className={`trend ${change.startsWith("-") ? "down" : ""}`}>
            <ArrowUpRight size={14} />
            {change}
          </span>
        )}
        <span>{note}</span>
      </div>
    </div>
  );
}
function EmptyState({ icon: Icon = Package, title, description, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={25} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
function Modal({ title, subtitle, onClose, children, wide = false }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`modal ${wide ? "modal-wide" : ""}`}>
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
function Field({ label, children, wide = false }) {
  return (
    <label className={`field ${wide ? "field-wide" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export { Badge, Button, SectionHeading, StatCard, EmptyState, Modal, Field };
