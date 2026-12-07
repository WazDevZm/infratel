"use client";
// Dashboard charts (Recharts). Colours follow the Thandiza palette.
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell,
} from "recharts";
import { useTheme, type Theme } from "./ThemeToggle";

// Chart colours for each theme (SVG attributes can't read CSS variables).
function palette(theme: Theme) {
  const fg = theme === "light" ? "20,22,43" : "255,255,255";
  return {
    axis: { stroke: `rgba(${fg},0.45)`, fontSize: 11, tickLine: false, axisLine: false } as const,
    grid: `rgba(${fg},0.07)`,
    tooltip: {
      contentStyle: { background: theme === "light" ? "#ffffff" : "#12142a", border: `1px solid rgba(${fg},0.12)`, borderRadius: 12, fontSize: 12, color: `rgb(${fg})` },
      labelStyle: { color: `rgba(${fg},0.6)` },
      cursor: { fill: `rgba(${fg},0.04)` },
    },
  };
}

export function TrendChart({ data }: { data: { day: string; created: number; resolved: number }[] }) {
  const { axis, grid, tooltip } = palette(useTheme());
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ left: -24, right: 4, top: 8 }}>
        <defs>
          <linearGradient id="gc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#7c5cff" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis dataKey="day" {...axis} interval="preserveStartEnd" minTickGap={24} />
        <YAxis {...axis} allowDecimals={false} />
        <Tooltip {...tooltip} />
        <Area type="monotone" dataKey="created" name="Created" stroke="#a594ff" strokeWidth={2} fill="url(#gc)" animationDuration={600} />
        <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#34d399" strokeWidth={2} fill="url(#gr)" animationDuration={600} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function HBars({ data, color = "#7c5cff", height = 240 }: { data: { name: string; value: number }[]; color?: string; height?: number }) {
  const { axis, tooltip } = palette(useTheme());
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 12 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="name" {...axis} width={130} />
        <Tooltip {...tooltip} />
        <Bar dataKey="value" name="Tickets" radius={[0, 6, 6, 0]} barSize={14} animationDuration={600}>
          {data.map((_, i) => <Cell key={i} fill={color} fillOpacity={1 - i * 0.07} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
