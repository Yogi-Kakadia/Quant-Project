import React from 'react';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

export function EquityCurveChart({ data }) {
  if (!data || data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
        <XAxis 
          dataKey="date" 
          stroke="#94a3b8" 
          fontSize={10} 
          tickFormatter={(val) => val.split(' ')[0]} 
        />
        <YAxis 
          stroke="#94a3b8" 
          fontSize={10} 
          domain={['auto', 'auto']}
          tickFormatter={(val) => val.toFixed(2)}
        />
        <Tooltip 
          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
          itemStyle={{ fontSize: '12px' }}
        />
        <Line 
          type="monotone" 
          dataKey="nav" 
          stroke="#6366f1" 
          strokeWidth={2} 
          dot={false}
          name="Portfolio NAV"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DrawdownChart({ data }) {
  if (!data || data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
        <XAxis 
          dataKey="date" 
          stroke="#94a3b8" 
          fontSize={10} 
          tickFormatter={(val) => val.split(' ')[0]} 
        />
        <YAxis 
          stroke="#94a3b8" 
          fontSize={10} 
          tickFormatter={(val) => `${(val * 100).toFixed(1)}%`}
        />
        <Tooltip 
          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
          itemStyle={{ fontSize: '12px' }}
        />
        <Area 
          type="monotone" 
          dataKey="drawdown" 
          stroke="#ef4444" 
          fill="#ef4444" 
          fillOpacity={0.2}
          name="Drawdown"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
