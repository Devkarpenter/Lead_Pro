"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const trend = [
  { month: "Jan", leads: 64, converted: 18 },
  { month: "Feb", leads: 78, converted: 24 },
  { month: "Mar", leads: 72, converted: 21 },
  { month: "Apr", leads: 101, converted: 33 },
  { month: "May", leads: 116, converted: 38 },
  { month: "Jun", leads: 132, converted: 46 },
];

export function LeadTrendChart() {
  return (
    <div className="h-[270px] w-full">
      <ResponsiveContainer height="100%" width="100%">
        <AreaChart data={trend} margin={{ top: 10, right: 4, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="leadsFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.16} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="conversionsFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.12} />
              <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#eef0f5" strokeDasharray="3 5" vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="month"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            tickLine={false}
            tickMargin={12}
          />
          <YAxis
            axisLine={false}
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            tickLine={false}
            tickMargin={8}
          />
          <Tooltip
            contentStyle={{
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 8px 24px rgba(15, 23, 42, .08)",
              fontSize: "12px",
            }}
          />
          <Area
            dataKey="leads"
            fill="url(#leadsFill)"
            name="New leads"
            stroke="#6366f1"
            strokeWidth={2.5}
            type="monotone"
          />
          <Area
            dataKey="converted"
            fill="url(#conversionsFill)"
            name="Converted"
            stroke="#14b8a6"
            strokeWidth={2.5}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
