import React, { useState, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Habit, HabitLog } from '../../types';
import { Check, Flame, Plus, Trash2, Edit2 } from 'lucide-react';
import { dataService } from '../../services/dataService';
import { Modal } from '../../components/ui/Modal';
import { HabitModal } from './HabitModal';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';

interface HabitListProps {
  habits: Habit[];
  logs: HabitLog[];
  onUpdate: () => void;
}

export const HabitList: React.FC<HabitListProps> = ({ habits, logs, onUpdate }) => {
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | undefined>(undefined);
  
  // Generate last 7 days
  const days = Array.from({length: 7}, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const chartData = useMemo(() => {
    return days.map(d => {
        const dateStr = d.toISOString().split('T')[0];
        const completedCount = habits.reduce((acc, h) => {
            const log = logs.find(l => l.habitId === h.id && l.date === dateStr);
            return acc + (log?.completed ? 1 : 0);
        }, 0);
        return {
            date: d.toLocaleDateString('en-US', {weekday: 'short'}),
            completed: completedCount
        };
    });
  }, [habits, logs]);

  const getLog = (habitId: string, dateStr: string) => {
    return logs.find(l => l.habitId === habitId && l.date === dateStr);
  };

  const toggleHabit = async (habitId: string, date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const existing = getLog(habitId, dateStr);
    
    if (existing) {
        await dataService.saveHabitLog({ ...existing, completed: !existing.completed });
    } else {
        await dataService.saveHabitLog({
            id: `${habitId}-${dateStr}`,
            userId: dataService.getCurrentUser() || '',
            habitId,
            date: dateStr,
            completed: true
        });
    }
    onUpdate();
  };

  const deleteHabit = async (id: string) => {
      if(confirm('Are you sure you want to delete this habit?')) {
          await dataService.deleteHabit(id);
          onUpdate();
      }
  };

  const handleEdit = (habit: Habit) => {
      setEditingHabit(habit);
      setModalOpen(true);
  };

  const calculateStreak = (habitId: string) => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const log = getLog(habitId, dateStr);
        if (log && log.completed) {
            streak++;
        } else if (i === 0) {
            continue; 
        } else {
            break;
        }
    }
    return streak;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">My Habits</h2>
        <button 
            onClick={() => { setEditingHabit(undefined); setModalOpen(true); }}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
        >
            <Plus size={18} /> New Habit
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Completion History" className="lg:col-span-3 h-64">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{fill: '#f0fdf4'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="completed" fill="#10b981" radius={[4,4,0,0]} barSize={40} />
                </BarChart>
             </ResponsiveContainer>
          </Card>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-left min-w-[800px]">
            <thead>
                <tr>
                    <th className="p-4 text-gray-500 font-medium w-1/4">Habit</th>
                    {days.map(d => (
                        <th key={d.toString()} className="p-4 text-center text-gray-500 font-medium">
                            <div className="flex flex-col items-center">
                                <span className="text-xs uppercase">{d.toLocaleDateString('en-US', {weekday: 'short'})}</span>
                                <span className="text-lg font-bold">{d.getDate()}</span>
                            </div>
                        </th>
                    ))}
                    <th className="p-4 text-center text-gray-500 font-medium">Streak</th>
                    <th className="p-4 text-center text-gray-500 font-medium">Actions</th>
                </tr>
            </thead>
            <tbody>
                {habits.map(habit => (
                    <tr key={habit.id} className="border-t border-gray-100 hover:bg-gray-50/50 group">
                        <td className="p-4">
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-10 rounded-r-md ${habit.color}`}></div>
                                <div>
                                    <p className="font-semibold text-gray-800">{habit.name}</p>
                                    <p className="text-xs text-gray-400">{habit.category}</p>
                                </div>
                            </div>
                        </td>
                        {days.map(d => {
                             const dateStr = d.toISOString().split('T')[0];
                             const log = getLog(habit.id, dateStr);
                             const isCompleted = log?.completed;
                             return (
                                 <td key={dateStr} className="p-4 text-center">
                                     <button 
                                        onClick={() => toggleHabit(habit.id, d)}
                                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 
                                            ${isCompleted ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 scale-100' : 'bg-gray-100 text-gray-300 hover:bg-gray-200 scale-95'}
                                        `}
                                     >
                                        <Check size={20} />
                                     </button>
                                 </td>
                             );
                        })}
                        <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1 text-orange-500 font-bold">
                                <Flame size={18} fill="currentColor" />
                                {calculateStreak(habit.id)}
                            </div>
                        </td>
                        <td className="p-4 text-center">
                             <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => handleEdit(habit)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-full"><Edit2 size={16} /></button>
                                <button onClick={() => deleteHabit(habit.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-full"><Trash2 size={16} /></button>
                             </div>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
      </Card>

      <HabitModal 
        isOpen={isModalOpen} 
        onClose={() => setModalOpen(false)} 
        initialData={editingHabit}
        onSave={async (habit) => {
            await dataService.saveHabit(habit);
            onUpdate();
            setModalOpen(false);
        }} 
      />
    </div>
  );
};