import React, { useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Habit, HabitLog, Trade, FinanceRecord, Task } from '../../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend
} from 'recharts';
import { TrendingUp, CheckCircle, DollarSign, Activity } from 'lucide-react';

interface OverviewProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  trades: Trade[];
  finance: FinanceRecord[];
  tasks: Task[];
}

export const Overview: React.FC<OverviewProps> = ({ habits, habitLogs, trades, finance, tasks }) => {

  // KPIs
  const habitCompletionRate = useMemo(() => {
    if (habits.length === 0) return 0;
    const last7Days = Array.from({length: 7}, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
    });
    
    let totalOpportunities = habits.length * 7;
    let completed = 0;
    
    last7Days.forEach(date => {
        habits.forEach(h => {
            if (habitLogs.find(l => l.habitId === h.id && l.date === date && l.completed)) {
                completed++;
            }
        });
    });
    
    return Math.round((completed / totalOpportunities) * 100);
  }, [habits, habitLogs]);

  const tasksDoneThisWeek = useMemo(() => {
    return tasks.filter(t => t.completed).length; // Simplified for demo
  }, [tasks]);

  const winRate = useMemo(() => {
    const wins = trades.filter(t => t.result === 'WIN').length;
    return trades.length > 0 ? Math.round((wins / trades.length) * 100) : 0;
  }, [trades]);

  const monthlyBalance = useMemo(() => {
    const income = finance.filter(f => f.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
    const expense = finance.filter(f => f.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
    return income - expense;
  }, [finance]);

  // Charts Data
  const weeklyPnLData = useMemo(() => {
    // Mocking real weekly aggregation for brevity
    return [
      { day: 'Mon', pnl: 120 },
      { day: 'Tue', pnl: -50 },
      { day: 'Wed', pnl: 300 },
      { day: 'Thu', pnl: 100 },
      { day: 'Fri', pnl: -80 },
    ];
  }, []);

  const expenseCategoryData = useMemo(() => {
      const cats: Record<string, number> = {};
      finance.filter(f => f.type === 'expense').forEach(f => {
          cats[f.category] = (cats[f.category] || 0) + f.amount;
      });
      return Object.keys(cats).map(k => ({ name: k, value: cats[k] }));
  }, [finance]);

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Top Row: KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center space-x-4">
            <div className="p-3 bg-emerald-100 rounded-full text-emerald-600">
                <Activity size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500">Habit Completion</p>
                <h4 className="text-2xl font-bold text-gray-800">{habitCompletionRate}%</h4>
            </div>
        </Card>
        <Card className="flex items-center space-x-4">
            <div className="p-3 bg-blue-100 rounded-full text-blue-600">
                <CheckCircle size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500">Tasks Done</p>
                <h4 className="text-2xl font-bold text-gray-800">{tasksDoneThisWeek}</h4>
            </div>
        </Card>
        <Card className="flex items-center space-x-4">
            <div className="p-3 bg-amber-100 rounded-full text-amber-600">
                <TrendingUp size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500">Win Rate</p>
                <h4 className="text-2xl font-bold text-gray-800">{winRate}%</h4>
            </div>
        </Card>
        <Card className="flex items-center space-x-4">
            <div className="p-3 bg-purple-100 rounded-full text-purple-600">
                <DollarSign size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500">Net Balance</p>
                <h4 className={`text-2xl font-bold ${monthlyBalance >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    ${monthlyBalance.toLocaleString()}
                </h4>
            </div>
        </Card>
      </div>

      {/* Second Row: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Trading P&L (This Week)" className="h-80">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyPnLData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip 
                        contentStyle={{ backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                        cursor={{fill: 'transparent'}}
                    />
                    <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                        {weeklyPnLData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#ef4444'} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </Card>

        <Card title="Expenses by Category" className="h-80">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={expenseCategoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {expenseCategoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
            </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
};
