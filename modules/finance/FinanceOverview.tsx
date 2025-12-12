import React, { useState, useMemo, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { FinanceRecord } from '../../types';
import { dataService } from '../../services/dataService';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';

interface FinanceProps {
  records: FinanceRecord[];
  onUpdate: () => void;
}

export const FinanceOverview: React.FC<FinanceProps> = ({ records, onUpdate }) => {
    const [isModalOpen, setModalOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState<FinanceRecord | undefined>(undefined);
    const [formData, setFormData] = useState<Partial<FinanceRecord>>({ type: 'expense', date: new Date().toISOString().split('T')[0] });

    useEffect(() => {
        if (editingRecord) {
            setFormData(editingRecord);
        } else {
            setFormData({ type: 'expense', date: new Date().toISOString().split('T')[0] });
        }
    }, [editingRecord, isModalOpen]);

    const income = records.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0);
    const expense = records.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0);

    // Chart Data
    const chartData = useMemo(() => {
        const data = [
            { name: 'Income', amount: income },
            { name: 'Expense', amount: expense }
        ];
        return data;
    }, [income, expense]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await dataService.saveFinanceRecord({
            id: editingRecord?.id || crypto.randomUUID(),
            ...formData as FinanceRecord
        });
        onUpdate();
        setModalOpen(false);
    };

    const handleDelete = async (id: string) => {
        if(confirm('Delete this transaction?')) {
            await dataService.deleteFinanceRecord(id);
            onUpdate();
        }
    };

    const handleEdit = (record: FinanceRecord) => {
        setEditingRecord(record);
        setModalOpen(true);
    };

    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">Finance</h2>
                <button 
                    onClick={() => { setEditingRecord(undefined); setModalOpen(true); }}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
                >
                    <Plus size={18} /> Add Transaction
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 {/* Stats Cards */}
                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="bg-emerald-50/50 border-emerald-100 flex flex-col justify-center">
                        <p className="text-emerald-600 font-medium">Income</p>
                        <h3 className="text-2xl font-bold text-emerald-700">+${income.toLocaleString()}</h3>
                    </Card>
                    <Card className="bg-red-50/50 border-red-100 flex flex-col justify-center">
                        <p className="text-red-600 font-medium">Expenses</p>
                        <h3 className="text-2xl font-bold text-red-700">-${expense.toLocaleString()}</h3>
                    </Card>
                    <Card className="bg-blue-50/50 border-blue-100 flex flex-col justify-center">
                        <p className="text-blue-600 font-medium">Net Balance</p>
                        <h3 className="text-2xl font-bold text-blue-700">${(income - expense).toLocaleString()}</h3>
                    </Card>
                </div>
                
                {/* Chart - Fixed Height to prevent ResponsiveContainer errors */}
                <Card className="lg:col-span-1 h-64 lg:h-96 min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical">
                             <XAxis type="number" hide />
                             <YAxis dataKey="name" type="category" width={60} axisLine={false} tickLine={false} />
                             <Tooltip cursor={{fill: 'transparent'}} />
                             <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.name === 'Income' ? '#10b981' : '#ef4444'} />
                                ))}
                             </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </Card>
            </div>

            <Card title="Recent Transactions">
                <div className="space-y-3">
                    {records.sort((a,b) => b.date.localeCompare(a.date)).map(rec => (
                        <div key={rec.id} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-lg transition-colors border-b border-gray-100 last:border-0 group">
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${rec.type === 'income' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                                    <span className="font-bold text-lg">{rec.type === 'income' ? '↓' : '↑'}</span>
                                </div>
                                <div>
                                    <p className="font-medium text-gray-800">{rec.category}</p>
                                    <p className="text-xs text-gray-400">{rec.description} • {rec.date}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className={`font-semibold ${rec.type === 'income' ? 'text-emerald-600' : 'text-gray-800'}`}>
                                    {rec.type === 'income' ? '+' : '-'}${rec.amount}
                                </span>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleEdit(rec)} className="text-blue-500 hover:text-blue-700"><Edit2 size={16}/></button>
                                    <button onClick={() => handleDelete(rec.id)} className="text-red-500 hover:text-red-700"><Trash2 size={16}/></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </Card>

            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={editingRecord ? "Edit Transaction" : "Add Transaction"}>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="flex gap-4 mb-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="type" checked={formData.type === 'income'} onChange={() => setFormData({...formData, type: 'income'})} />
                            <span>Income</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="type" checked={formData.type === 'expense'} onChange={() => setFormData({...formData, type: 'expense'})} />
                            <span>Expense</span>
                        </label>
                    </div>
                    <input type="number" placeholder="Amount" required className="w-full border p-2 rounded" value={formData.amount || ''} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})} />
                    <input type="text" placeholder="Category" required className="w-full border p-2 rounded" value={formData.category || ''} onChange={e => setFormData({...formData, category: e.target.value})} />
                    <input type="text" placeholder="Description" className="w-full border p-2 rounded" value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} />
                    <input type="date" className="w-full border p-2 rounded" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                    <button type="submit" className="w-full bg-emerald-500 text-white p-2 rounded font-bold">Save</button>
                </form>
            </Modal>
        </div>
    );
};