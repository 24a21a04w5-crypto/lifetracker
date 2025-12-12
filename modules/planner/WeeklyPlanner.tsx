import React, { useState, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Task } from '../../types';
import { dataService } from '../../services/dataService';
import { Plus, CheckSquare, Square, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface PlannerProps {
  tasks: Task[];
  onUpdate: () => void;
}

export const WeeklyPlanner: React.FC<PlannerProps> = ({ tasks, onUpdate }) => {
  const [newTask, setNewTask] = useState('');
  
  const today = new Date().toISOString().split('T')[0];
  const todaysTasks = tasks.filter(t => t.date === today);

  const stats = useMemo(() => {
    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.length - completed;
    return [
        { name: 'Completed', value: completed },
        { name: 'Pending', value: pending }
    ];
  }, [tasks]);
  
  const COLORS = ['#10b981', '#e5e7eb'];

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    await dataService.saveTask({
        id: crypto.randomUUID(),
        userId: dataService.getCurrentUser() || '',
        title: newTask,
        date: today,
        completed: false,
        priority: 'medium'
    });
    setNewTask('');
    onUpdate();
  };

  const toggleTask = async (task: Task) => {
      await dataService.saveTask({ ...task, completed: !task.completed });
      onUpdate();
  };

  const deleteTask = async (id: string) => {
      await dataService.deleteTask(id);
      onUpdate();
  };

  return (
    <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-800">Weekly Planner</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card title={`Today (${new Date().toLocaleDateString()})`} className="lg:col-span-2 min-h-[400px]">
                <form onSubmit={addTask} className="flex gap-2 mb-6">
                    <input 
                        type="text" 
                        value={newTask} 
                        onChange={(e) => setNewTask(e.target.value)}
                        placeholder="Add a new task..."
                        className="flex-1 border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button type="submit" className="bg-emerald-500 text-white p-2 rounded-lg hover:bg-emerald-600 transition-colors">
                        <Plus />
                    </button>
                </form>

                <div className="space-y-3">
                    {todaysTasks.length === 0 && <p className="text-center text-gray-400 mt-10">No tasks for today.</p>}
                    {todaysTasks.map(task => (
                        <div key={task.id} className="flex items-center gap-3 p-3 bg-white/50 rounded-lg border border-gray-100 group hover:border-emerald-200 transition-colors">
                            <button 
                                onClick={() => toggleTask(task)}
                                className={`text-gray-400 hover:text-emerald-500 transition-colors ${task.completed ? 'text-emerald-500' : ''}`}
                            >
                                {task.completed ? <CheckSquare /> : <Square />}
                            </button>
                            <span className={`flex-1 ${task.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                                {task.title}
                            </span>
                            <span className={`w-2 h-2 rounded-full ${
                                task.priority === 'high' ? 'bg-red-400' : 
                                task.priority === 'medium' ? 'bg-amber-400' : 'bg-blue-400'
                            }`}></span>
                            <button 
                                onClick={() => deleteTask(task.id)}
                                className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-500 transition-opacity"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </Card>

            <div className="space-y-6">
                <Card title="Productivity Status">
                    <div className="h-48">
                         <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie 
                                    data={stats} 
                                    innerRadius={50} 
                                    outerRadius={70} 
                                    paddingAngle={5} 
                                    dataKey="value"
                                >
                                    {stats.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                         </ResponsiveContainer>
                    </div>
                    <div className="text-center mt-2">
                         <span className="text-2xl font-bold text-gray-800">{stats[0].value}</span>
                         <span className="text-gray-400 text-sm"> / {stats[0].value + stats[1].value} Completed</span>
                    </div>
                </Card>

                <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                    <h3 className="text-xl font-bold mb-2">Focus of the Day</h3>
                    <p className="opacity-90 italic">"The secret of getting ahead is getting started."</p>
                </Card>
            </div>
        </div>
    </div>
  );
};