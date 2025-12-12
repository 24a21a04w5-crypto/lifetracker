import React, { useMemo, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Trade } from '../../types';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Plus, ArrowUpRight, ArrowDownRight, Trash2, Edit2 } from 'lucide-react';
import { TradeModal } from './TradeModal';
import { dataService } from '../../services/dataService';

interface TradingDashboardProps {
  trades: Trade[];
  onUpdate: () => void;
}

export const TradingDashboard: React.FC<TradingDashboardProps> = ({ trades, onUpdate }) => {
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | undefined>(undefined);

  const equityCurve = useMemo(() => {
    let cumulative = 0;
    return trades
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map(t => {
            cumulative += t.pnl;
            return { date: t.date, equity: cumulative };
        });
  }, [trades]);

  const stats = useMemo(() => {
      const wins = trades.filter(t => t.result === 'WIN').length;
      const total = trades.length;
      const winRate = total ? Math.round((wins / total) * 100) : 0;
      const totalPnL = trades.reduce((acc, t) => acc + t.pnl, 0);
      return { winRate, totalPnL, total };
  }, [trades]);

  const handleDelete = async (id: string) => {
      if(confirm('Delete this trade?')) {
          await dataService.deleteTrade(id);
          onUpdate();
      }
  };

  const handleEdit = (trade: Trade) => {
      setEditingTrade(trade);
      setModalOpen(true);
  };

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Trading Journal</h2>
        <button 
            onClick={() => { setEditingTrade(undefined); setModalOpen(true); }}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
        >
            <Plus size={18} /> New Trade
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
            <p className="text-sm text-gray-500">Total P&L</p>
            <div className="flex items-center gap-2">
                <h3 className={`text-2xl font-bold ${stats.totalPnL >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    ${stats.totalPnL.toLocaleString()}
                </h3>
                {stats.totalPnL >= 0 ? <ArrowUpRight className="text-emerald-500" size={20} /> : <ArrowDownRight className="text-red-500" size={20} />}
            </div>
        </Card>
        <Card>
            <p className="text-sm text-gray-500">Win Rate</p>
            <h3 className="text-2xl font-bold text-gray-800">{stats.winRate}%</h3>
            <p className="text-xs text-gray-400">out of {stats.total} trades</p>
        </Card>
        <Card>
            <p className="text-sm text-gray-500">Profit Factor</p>
            <h3 className="text-2xl font-bold text-gray-800">1.85</h3> 
            <p className="text-xs text-gray-400">Simulated value</p>
        </Card>
      </div>

      <Card title="Equity Curve" className="h-96">
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={equityCurve}>
                <defs>
                    <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                </defs>
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <Tooltip />
                <Area type="monotone" dataKey="equity" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorEquity)" />
            </AreaChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Recent Trades" className="overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="p-3 text-gray-500 font-medium">Date</th>
                        <th className="p-3 text-gray-500 font-medium">Instrument</th>
                        <th className="p-3 text-gray-500 font-medium">Setup</th>
                        <th className="p-3 text-gray-500 font-medium">Result</th>
                        <th className="p-3 text-right text-gray-500 font-medium">P&L</th>
                        <th className="p-3 text-center text-gray-500 font-medium">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {trades.map(trade => (
                        <tr key={trade.id} className="border-b border-gray-100 hover:bg-gray-50/50 group">
                            <td className="p-3 text-gray-700">{trade.date}</td>
                            <td className="p-3 font-semibold text-gray-800">{trade.instrument}</td>
                            <td className="p-3">
                                <span className="px-2 py-1 bg-gray-100 rounded text-xs text-gray-600">{trade.setup}</span>
                            </td>
                            <td className="p-3">
                                <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                    trade.result === 'WIN' ? 'bg-emerald-100 text-emerald-700' : 
                                    trade.result === 'LOSS' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                                }`}>
                                    {trade.result}
                                </span>
                            </td>
                            <td className={`p-3 text-right font-mono font-medium ${trade.pnl >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                {trade.pnl > 0 ? '+' : ''}{trade.pnl}
                            </td>
                            <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleEdit(trade)} className="text-blue-500 hover:text-blue-700"><Edit2 size={16}/></button>
                                    <button onClick={() => handleDelete(trade.id)} className="text-red-500 hover:text-red-700"><Trash2 size={16}/></button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </Card>

      <TradeModal 
        isOpen={isModalOpen} 
        initialData={editingTrade}
        onClose={() => setModalOpen(false)}
        onSave={async (trade) => {
            await dataService.saveTrade(trade);
            onUpdate();
            setModalOpen(false);
        }}
      />
    </div>
  );
};