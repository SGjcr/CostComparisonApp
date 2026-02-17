
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TreatmentPart } from '../types';

interface StatsPanelProps {
  part: TreatmentPart;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ part }) => {
  const data = [
    { name: 'Cost ($k)', value: part.stats.cost, full: 1000, label: `$${part.stats.cost}k` },
    { name: 'Efficacy (%)', value: part.stats.efficacy, full: 100, label: `${part.stats.efficacy}%` },
    { name: 'Install (Mo)', value: part.stats.installTime, full: 12, label: `${part.stats.installTime}m` },
    { name: 'Durability', value: part.stats.durability, full: 100, label: `${part.stats.durability}/100` },
    { name: 'Maint. Req', value: part.stats.maintenanceFreq, full: 100, label: `${part.stats.maintenanceFreq}/100` },
  ];

  return (
    <div className="flex flex-col space-y-6 shrink-0">
      <div className="border-b border-zinc-800 pb-2">
        <h2 className="text-2xl font-black uppercase tracking-tighter juicy-yellow">Performance Metrics</h2>
        <p className="text-zinc-500 text-xs font-bold uppercase">System-Level Statistical Analysis</p>
      </div>

      <div className="flex-1 space-y-8">
        {data.map((item) => (
          <div key={item.name} className="relative">
            <div className="flex justify-between items-end mb-1">
              <span className="text-xs font-black uppercase text-white opacity-80">{item.name}</span>
              <span className="text-lg font-bold juicy-yellow">{item.label}</span>
            </div>
            <div className="h-4 bg-zinc-800 rounded-full overflow-hidden border border-zinc-700">
              <div 
                className="h-full bg-juicy-yellow transition-all duration-1000 ease-out relative"
                style={{ width: `${(item.value / item.full) * 100}%` }}
              >
                 <div className="absolute inset-0 hash-texture opacity-30" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-zinc-800/50 p-4 rounded border border-zinc-700 hash-texture">
        <h3 className="text-xs font-black uppercase mb-2 text-zinc-400">Compliance Factor</h3>
        <div className="flex items-center space-x-4">
            <div className="text-4xl font-black text-white">99.2<span className="text-sm opacity-50">%</span></div>
            <div className="text-[10px] leading-tight text-zinc-400 uppercase">
                Industry standard adherence<br/>certified for EPA clean water act
            </div>
        </div>
      </div>
    </div>
  );
};
