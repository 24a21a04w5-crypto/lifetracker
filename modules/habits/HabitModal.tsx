import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Habit } from '../../types';
import { dataService } from '../../services/dataService';

interface HabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habit: Habit) => void;
  initialData?: Habit;
}

export const HabitModal: React.FC<HabitModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Health');
  
  useEffect(() => {
      if (initialData) {
          setName(initialData.name);
          setCategory(initialData.category);
      } else {
          setName('');
          setCategory('Health');
      }
  }, [initialData, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
        id: initialData?.id || crypto.randomUUID(),
        userId: initialData?.userId || dataService.getCurrentUser() || '',
        name,
        category,
        goalPerWeek: 7,
        color: initialData?.color || 'bg-emerald-500',
        created_at: initialData?.created_at || Date.now()
    });
    setName('');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Edit Habit" : "New Habit"}>
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Habit Name</label>
                <input 
                    type="text" 
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Read Book"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                >
                    <option value="Health">Health</option>
                    <option value="Learning">Learning</option>
                    <option value="Work">Work</option>
                    <option value="Mindfulness">Mindfulness</option>
                </select>
            </div>
            <button type="submit" className="w-full bg-emerald-500 text-white py-2 rounded-lg font-semibold hover:bg-emerald-600 transition-colors">
                {initialData ? "Save Changes" : "Create Habit"}
            </button>
        </form>
    </Modal>
  );
};