import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { Project, ProjectStatus } from '../types';

interface ProjectStatusChartProps {
    projects: Project[];
}

const statusConfig: Record<ProjectStatus, { color: string }> = {
  'In Progress': { color: '#3b82f6' },
  'Completed': { color: '#22c55e' },
  'On Hold': { color: '#f97316' },
  'New': { color: '#a855f7' },
};

const ProjectStatusChart: React.FC<ProjectStatusChartProps> = ({ projects }) => {
  const data = (['In Progress', 'Completed', 'On Hold', 'New'] as ProjectStatus[]).map(status => ({
      name: status,
      value: projects.filter(p => p.status === status).length,
      color: statusConfig[status].color,
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
        <XAxis type="number" hide />
        <YAxis 
          dataKey="name" 
          type="category" 
          axisLine={false} 
          tickLine={false} 
          tick={{ fill: '#64748b', fontSize: 12 }} 
          width={80} 
        />
        <Tooltip
          cursor={{ fill: 'rgba(0,0,0,0.05)' }}
          contentStyle={{
            background: '#ffffff',
            border: `1px solid #e5e7eb`,
            borderRadius: '0.5rem',
            color: '#111827'
          }}
        />
        <Bar dataKey="value" barSize={20} radius={[0, 4, 4, 0]}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default ProjectStatusChart;