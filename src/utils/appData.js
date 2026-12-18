import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Truck,
  CalendarClock,
  HandCoins,
  FileBarChart,
  Users,
  Settings,
} from "lucide-react";

export const today = () => new Date().toISOString().slice(0, 10);

export const ago = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const money = (n) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

export const shortDate = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const dateDiff = (value) =>
  Math.ceil(
    (new Date(`${value}T00:00:00`) - new Date(`${today()}T00:00:00`)) /
      86400000,
  );

export const seed = {
  shop: {
    name: "",
    location: "",
    lowStock: 10,
    expiryDays: 90,
  },
  products: [],
  sales: [],
  purchases: [],
  debts: [],
  expenses: [],
  team: [],
};

export const NAV = [
  {
    group: "WORKSPACE",
    items: [
      ["Dashboard", LayoutDashboard],
      ["Products", Package],
      ["Inventory", Boxes],
      ["Daily sales", ShoppingCart],
      ["Purchases", Truck],
      ["Expiry alerts", CalendarClock],
      ["Debts", HandCoins],
    ],
  },
  {
    group: "MANAGEMENT",
    items: [
      ["Reports", FileBarChart, "finance"],
      ["Team", Users, "owner"],
      ["Settings", Settings, "owner"],
    ],
  },
];

export function readStore() {
  return {
    ...seed,
    shop: { ...seed.shop },
    products: [],
    sales: [],
    purchases: [],
    debts: [],
    expenses: [],
    team: [],
  };
}

export function csvDownload(filename, rows) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
        .join(","),
    )
    .join("\n");

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function fmtDateTime(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
  });
}
