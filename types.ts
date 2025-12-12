export interface User {
  id: string;
  email: string;
  password: string; // In a real app, this would be a hash
  name: string;
  avatar?: string;
  createdAt: number;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  category: string;
  goalPerWeek: number;
  color: string;
  created_at: number;
}

export interface HabitLog {
  id: string;
  userId: string;
  habitId: string;
  date: string; // ISO YYYY-MM-DD
  completed: boolean;
}

export interface Trade {
  id: string;
  userId: string;
  date: string;
  market: string; // Forex, Crypto, Stocks
  instrument: string; // e.g. EURUSD
  setup: string; // e.g. Breakout
  entry: number;
  exit: number;
  sl: number;
  tp: number;
  size: number;
  pnl: number;
  result: 'WIN' | 'LOSS' | 'BE';
  notes: string;
}

export interface FinanceRecord {
  id: string;
  userId: string;
  date: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
}

export type ViewState = 'dashboard' | 'habits' | 'trading' | 'finance' | 'planner';