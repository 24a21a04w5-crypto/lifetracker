import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Trade } from '../../types';

interface TradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (trade: Trade) => void;
  initialData?: Trade;
}

export const TradeModal: React.FC<TradeModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [formData, setFormData] = useState<Partial<Trade>>({
    date: new Date().toISOString().split('T')[0],
    result: 'WIN',
    market: 'Crypto',
    setup: 'Breakout'
  });

  useEffect(() => {
    if (initialData) {
        setFormData(initialData);
    } else {
        setFormData({
            date: new Date().toISOString().split('T')[0],
            result: 'WIN',
            market: 'Crypto',
            setup: 'Breakout'
        });
    }
  }, [initialData, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const val = e.target.type === 'number' ? parseFloat(e.target.value) : e.target.value;
    setFormData({ ...formData, [e.target.name]: val });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
        id: initialData?.id || crypto.randomUUID(),
        ...formData as Trade
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Edit Trade" : "Log Trade"}>
        <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
                <input name="date" type="date" required className="input-field" value={formData.date} onChange={handleChange} />
                <input name="instrument" placeholder="Instrument (e.g. BTC)" required className="input-field" value={formData.instrument || ''} onChange={handleChange} />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <select name="result" className="input-field bg-white" onChange={handleChange} value={formData.result}>
                    <option value="WIN">WIN</option>
                    <option value="LOSS">LOSS</option>
                    <option value="BE">BE</option>
                </select>
                <input name="pnl" type="number" placeholder="P&L ($)" required className="input-field" value={formData.pnl || ''} onChange={handleChange} />
            </div>
             <div className="grid grid-cols-2 gap-3">
                <input name="setup" placeholder="Setup" className="input-field" value={formData.setup || ''} onChange={handleChange} />
                <input name="market" placeholder="Market" className="input-field" value={formData.market || ''} onChange={handleChange} />
            </div>
            <textarea name="notes" placeholder="Notes..." className="w-full input-field" rows={3} value={formData.notes || ''} onChange={handleChange as any}></textarea>
            
            <button type="submit" className="w-full bg-emerald-500 text-white py-2 rounded-lg font-bold">
                {initialData ? "Update Trade" : "Save Trade"}
            </button>
        </form>
        <style>{`
            .input-field {
                width: 100%;
                padding: 0.5rem 0.75rem;
                border: 1px solid #d1d5db;
                border-radius: 0.5rem;
                outline: none;
            }
            .input-field:focus {
                border-color: #10b981;
                box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
            }
        `}</style>
    </Modal>
  );
};