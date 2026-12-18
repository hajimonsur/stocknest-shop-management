import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function DashboardSalesChart({ salesLast7, isFinance, money }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={salesLast7}
        margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
      >
        <defs>
          <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#23a477" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#23a477" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#edf0eb"
        />
        <XAxis
          dataKey="day"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#89948d", fontSize: 12 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#89948d", fontSize: 11 }}
          tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
        />
        <Tooltip
          formatter={(v) => money(v)}
          contentStyle={{
            border: "1px solid #e8eee8",
            borderRadius: 12,
            boxShadow: "0 8px 24px #18382a12",
          }}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          name="Revenue"
          stroke="#20a477"
          strokeWidth={3}
          fill="url(#revFill)"
          activeDot={{ r: 5 }}
        />
        {isFinance && (
          <Area
            type="monotone"
            dataKey="profit"
            name="Profit"
            stroke="#9275d8"
            strokeWidth={2}
            fill="transparent"
            strokeDasharray="5 4"
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ReportsRevenueChart({ salesLast7, money }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={salesLast7}
        margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#edf0eb"
        />
        <XAxis
          dataKey="day"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#89948d", fontSize: 12 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#89948d", fontSize: 11 }}
          tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
        />
        <Tooltip
          formatter={(v) => money(v)}
          contentStyle={{
            border: "1px solid #e8eee8",
            borderRadius: 12,
          }}
        />
        <Bar
          dataKey="revenue"
          name="Revenue"
          fill="#20a477"
          radius={[6, 6, 0, 0]}
        />
        <Bar
          dataKey="profit"
          name="Gross profit"
          fill="#9b84dc"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ReportsCategoryChart({ categoryData }) {
  return (
    <ResponsiveContainer width="100%" height={205}>
      <PieChart>
        <Pie
          data={categoryData}
          dataKey="value"
          nameKey="name"
          innerRadius={57}
          outerRadius={83}
          paddingAngle={4}
        >
          {categoryData.map((entry, index) => (
            <Cell
              key={entry.name}
              fill={
                ["#20a477", "#77b7e5", "#edbd65", "#a48ce0", "#e78da6"][
                  index % 5
                ]
              }
            />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}
