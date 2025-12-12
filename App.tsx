import React, { useEffect, useState } from 'react';
import { LayoutDashboard, CheckSquare, LineChart, Wallet, Calendar, LogOut, User, Cloud, Save, Github } from 'lucide-react';
import { ViewState } from './types';
import { dataService } from './services/dataService';
import { Overview } from './modules/dashboard/Overview';
import { HabitList } from './modules/habits/HabitList';
import { TradingDashboard } from './modules/trading/TradingDashboard';
import { FinanceOverview } from './modules/finance/FinanceOverview';
import { WeeklyPlanner } from './modules/planner/WeeklyPlanner';
import { Login } from './modules/auth/Login';
import { Modal } from './components/ui/Modal';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [view, setView] = useState<ViewState>('dashboard');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    habits: [],
    habitLogs: [],
    trades: [],
    finance: [],
    tasks: []
  });

  // Sync State
  const [isSyncModalOpen, setSyncModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');

  useEffect(() => {
    // Check for saved session
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);
        dataService.setSession(user.id);
        
        // Restore sync token if available
        const syncConfig = localStorage.getItem(`sync_${user.id}`);
        if(syncConfig) {
            const { token } = JSON.parse(syncConfig);
            if(token) dataService.setGithubToken(token);
        }
    }
    setLoading(false);
  }, []);

  const fetchData = async () => {
    if (!currentUser) return;
    try {
        await dataService.seedMockData(); 
        const [habits, habitLogs, trades, finance, tasks] = await Promise.all([
            dataService.getHabits(),
            dataService.getHabitLogs(),
            dataService.getTrades(),
            dataService.getFinanceRecords(),
            dataService.getTasks()
        ]);
        setData({ habits, habitLogs, trades, finance, tasks } as any);
    } catch (error) {
        console.error("Failed to load data", error);
    }
  };

  useEffect(() => {
    if (currentUser) {
        fetchData();
    }
  }, [currentUser]);

  // Auto-sync on data change if token exists
  useEffect(() => {
     if (!currentUser) return;
     const token = dataService.getGithubToken();
     if (!token) return;

     const timeout = setTimeout(async () => {
         // Debounced sync
         try {
             setSyncStatus('syncing');
             const syncKey = `sync_${currentUser.id}`;
             const syncConfig = JSON.parse(localStorage.getItem(syncKey) || '{}');
             
             // If we have a token but no gistId yet, syncWithGist will create one and return it
             const result = await dataService.syncWithGist(token, syncConfig.id);
             
             // Update local config with the Gist ID if it was created
             if (result.gistId && result.gistId !== syncConfig.id) {
                 localStorage.setItem(syncKey, JSON.stringify({ ...syncConfig, id: result.gistId }));
             }

             setSyncStatus('success');
             setTimeout(() => setSyncStatus('idle'), 2000);
         } catch(e) {
             console.error("Sync failed:", e);
             setSyncStatus('error');
         }
     }, 2000); // 2s debounce

     return () => clearTimeout(timeout);
  }, [data, currentUser]);

  const handleLogin = (user: any) => {
      dataService.setSession(user.id);
      setCurrentUser(user);
  };

  const handleLogout = () => {
      localStorage.removeItem('currentUser');
      setCurrentUser(null);
      dataService.setSession('');
      dataService.setGithubToken('');
  };

  const NavItem = ({ id, label, icon: Icon }: { id: ViewState, label: string, icon: any }) => (
    <button
        onClick={() => setView(id)}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 w-full text-left
            ${view === id ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' : 'text-gray-500 hover:bg-white/50 hover:text-emerald-600'}
        `}
    >
        <Icon size={20} />
        <span className="font-medium hidden md:inline">{label}</span>
    </button>
  );

  if (loading) return <div className="h-screen flex items-center justify-center text-emerald-600 bg-gray-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div></div>;

  if (!currentUser) return <Login onLogin={handleLogin} />;

  return (
    <div className="min-h-screen flex flex-col md:flex-row max-w-[1600px] mx-auto bg-gray-50">
        {/* Sidebar */}
        <nav className="md:w-64 p-4 md:h-screen sticky top-0 bg-white/30 backdrop-blur-xl border-r border-white/40 flex-shrink-0 z-10 flex flex-col">
            <div className="flex items-center gap-2 mb-8 px-4 pt-2">
                <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white font-bold shadow-sm">L</div>
                <h1 className="text-xl font-bold text-gray-800">LifeTracker</h1>
            </div>
            
            <div className="flex-1 space-y-2 flex md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-2 no-scrollbar">
                <NavItem id="dashboard" label="Overview" icon={LayoutDashboard} />
                <NavItem id="habits" label="Habits" icon={CheckSquare} />
                <NavItem id="planner" label="Planner" icon={Calendar} />
                <NavItem id="trading" label="Trading" icon={LineChart} />
                <NavItem id="finance" label="Finance" icon={Wallet} />
            </div>

            <div className="border-t border-gray-200 pt-4 hidden md:block space-y-2">
                 <div className="px-4 py-2 flex items-center justify-between text-xs text-gray-400">
                    <span>Database Status</span>
                    <span className={`font-bold ${
                        syncStatus === 'syncing' ? 'text-blue-500' : 
                        syncStatus === 'success' ? 'text-emerald-500' : 
                        syncStatus === 'error' ? 'text-red-500' : 'text-gray-400'
                    }`}>
                        {syncStatus === 'syncing' ? 'Syncing...' : 
                         syncStatus === 'success' ? 'Saved' : 
                         syncStatus === 'error' ? 'Error' : 'Local'}
                    </span>
                 </div>
                 
                 <div className="px-4 py-2 mb-2 flex items-center gap-2 text-gray-600">
                     {currentUser.avatar ? (
                         <img src={currentUser.avatar} alt="Avatar" className="w-8 h-8 rounded-full" />
                     ) : (
                         <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold">
                            {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
                         </div>
                     )}
                     <div className="overflow-hidden">
                         <p className="text-sm font-semibold truncate">{currentUser.name}</p>
                         <p className="text-xs text-gray-400 truncate">{currentUser.email}</p>
                     </div>
                 </div>
                 <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl w-full transition-colors">
                    <LogOut size={20} />
                    <span className="font-medium">Sign Out</span>
                 </button>
            </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
            {/* Mobile Header for User Info */}
            <div className="md:hidden flex justify-between items-center mb-6">
                 <div className="flex items-center gap-2">
                    {currentUser.avatar ? (
                        <img src={currentUser.avatar} alt="Avatar" className="w-8 h-8 rounded-full" />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                            {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
                        </div>
                    )}
                    <span className="font-semibold text-gray-700">{currentUser.name}</span>
                 </div>
                 <div className="flex gap-2">
                     <button onClick={handleLogout} className="text-red-500 p-2"><LogOut size={20} /></button>
                 </div>
            </div>

            <div className="max-w-7xl mx-auto animate-fade-in pb-20">
                {view === 'dashboard' && <Overview {...data} />}
                {view === 'habits' && <HabitList habits={data.habits} logs={data.habitLogs} onUpdate={fetchData} />}
                {view === 'trading' && <TradingDashboard trades={data.trades} onUpdate={fetchData} />}
                {view === 'finance' && <FinanceOverview records={data.finance} onUpdate={fetchData} />}
                {view === 'planner' && <WeeklyPlanner tasks={data.tasks} onUpdate={fetchData} />}
            </div>
        </main>
    </div>
  );
};

export default App;