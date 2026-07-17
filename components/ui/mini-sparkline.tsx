"use client";

import { LineChart, Line, ResponsiveContainer } from "recharts";
import { brand } from "@/tailwind.config";

interface MiniSparklineProps {
  data: number[];
  color?: string;
  className?: string;
}

export function MiniSparkline({ data, color = brand.blue, className = "" }: MiniSparklineProps) {
  const chartData = data.map((value, index) => ({
    value,
    index,
  }));

  return (
    <div className={`w-full h-10 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <defs>
            <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            fill={`url(#gradient-${color})`}
            animationDuration={1000}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
