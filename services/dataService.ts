import { Habit, HabitLog, Trade, FinanceRecord, Task, User } from '../types';

const DB_NAME = 'LifeTrackerDB_V2';
const DB_VERSION = 1;

class DataService {
  private dbPromise: Promise<IDBDatabase>;
  private currentUserId: string | null = null;
  private githubToken: string | null = null;

  constructor() {
    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        // User Store
        if (!db.objectStoreNames.contains('users')) {
            const userStore = db.createObjectStore('users', { keyPath: 'id' });
            userStore.createIndex('email', 'email', { unique: true });
        }

        // Data Stores
        if (!db.objectStoreNames.contains('habits')) db.createObjectStore('habits', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('habit_logs')) db.createObjectStore('habit_logs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('trades')) db.createObjectStore('trades', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('finance')) db.createObjectStore('finance', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('tasks')) db.createObjectStore('tasks', { keyPath: 'id' });
      };

      request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
      request.onerror = (event) => reject((event.target as IDBOpenDBRequest).error);
    });
  }

  // --- Auth Methods ---

  setSession(userId: string) {
      this.currentUserId = userId;
  }

  setGithubToken(token: string) {
      this.githubToken = token;
  }

  getGithubToken() {
      return this.githubToken;
  }

  getCurrentUser(): string | null {
      return this.currentUserId;
  }

  async register(email: string, password: string): Promise<User> {
      const users = await this.getAllUsers();
      const existing = users.find(u => u.email === email);
      if (existing) throw new Error("Account already exists with this email.");

      const newUser: User = {
          id: crypto.randomUUID(),
          email,
          password, 
          name: email.split('@')[0],
          createdAt: Date.now()
      };

      await this.addToStore('users', newUser);
      await this.seedMockDataForUser(newUser.id); 
      return newUser;
  }

  async login(email: string, password: string): Promise<User> {
      const users = await this.getAllUsers();
      const user = users.find(u => u.email === email && u.password === password);
      
      if (!user) {
          if (email === 'admin' && password === 'password') {
             return await this.register('admin', 'password');
          }
          throw new Error("Invalid email or password.");
      }
      return user;
  }

  // --- OAuth Handlers ---

  /**
   * Handles the Google OAuth callback.
   * In a real app, this would verify the JWT with Google's public keys.
   */
  async handleGoogleCallback(accessToken: string): Promise<User> {
      // Simulate network verification delay
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Mock User Profile that would come from https://www.googleapis.com/oauth2/v3/userinfo
      const googleProfile = {
          email: 'alex.doe@gmail.com',
          name: 'Alex Doe',
          picture: 'https://ui-avatars.com/api/?name=Alex+Doe&background=EA4335&color=fff',
          verified_email: true
      };

      const users = await this.getAllUsers();
      let user = users.find(u => u.email === googleProfile.email);

      if (!user) {
          // Create new user from Google Profile
          user = {
              id: crypto.randomUUID(),
              email: googleProfile.email,
              password: '', // OAuth users have no password
              name: googleProfile.name,
              avatar: googleProfile.picture,
              createdAt: Date.now()
          };
          await this.addToStore('users', user);
          await this.seedMockDataForUser(user.id);
      } else {
          // Update profile if needed
          if (user.avatar !== googleProfile.picture || user.name !== googleProfile.name) {
              user.avatar = googleProfile.picture;
              user.name = googleProfile.name;
              await this.addToStore('users', user);
          }
      }

      this.currentUserId = user.id;
      return user;
  }

  // Real GitHub Login Logic
  async loginWithGitHub(token: string): Promise<User> {
      // 1. Validate Token & Get User Profile
      const res = await fetch('https://api.github.com/user', {
          headers: { Authorization: `token ${token}` }
      });
      
      if (!res.ok) throw new Error('Invalid GitHub Token or Network Error');
      const ghUser = await res.json();
      
      // 2. Map to local User type
      const user: User = {
          id: ghUser.id.toString(),
          email: ghUser.email || `${ghUser.login}@github.com`,
          password: '', // OAuth/Token users don't need password
          name: ghUser.name || ghUser.login,
          avatar: ghUser.avatar_url,
          createdAt: Date.now()
      };
      
      // 3. Save User Locally
      await this.addToStore('users', user);
      this.currentUserId = user.id;
      this.githubToken = token;

      // START CHANGE: Persist token immediately so sync works for new users or if restore fails
      localStorage.setItem(`sync_${user.id}`, JSON.stringify({ token }));

      // 4. Attempt to Restore Data from Gist
      try {
          await this.restoreFromGitHub(token, user.id);
      } catch (e) {
          console.warn("Could not restore from GitHub immediately", e);
          await this.seedMockDataForUser(user.id);
      }

      return user;
  }

  async recoverAccount(email: string): Promise<boolean> {
      const users = await this.getAllUsers();
      const user = users.find(u => u.email === email);
      await new Promise(resolve => setTimeout(resolve, 1500));
      if (!user) throw new Error("No account found with this email.");
      return true;
  }

  // --- GitHub Gist Database Logic ---

  async restoreFromGitHub(token: string, userId: string) {
      // 1. List Gists
      const gistsRes = await fetch('https://api.github.com/gists', {
          headers: { Authorization: `token ${token}` }
      });
      if (!gistsRes.ok) return;
      
      const gists = await gistsRes.json();
      const dbGist = gists.find((g: any) => g.description === 'LifeTracker Database Backup');
      
      if (dbGist) {
          // 2. Found Database, Load it
          const fileName = Object.keys(dbGist.files).find(k => k.includes('lifetracker_db'));
          if (fileName && dbGist.files[fileName].raw_url) {
              const contentRes = await fetch(dbGist.files[fileName].raw_url);
              const payload = await contentRes.json();
              if (payload.data) {
                  await this.importData(payload);
                  localStorage.setItem(`sync_${userId}`, JSON.stringify({ token, id: dbGist.id }));
              }
          }
      } else {
          // 3. No Database, will be created on next sync
          console.log("No existing database found on GitHub. A new Gist will be created on sync.");
      }
  }

  async exportData(): Promise<any> {
    if (!this.currentUserId) throw new Error("Not authenticated");
    
    const [habits, habitLogs, trades, finance, tasks] = await Promise.all([
        this.getHabits(),
        this.getHabitLogs(),
        this.getTrades(),
        this.getFinanceRecords(),
        this.getTasks()
    ]);

    return {
        userId: this.currentUserId,
        timestamp: Date.now(),
        data: { habits, habitLogs, trades, finance, tasks }
    };
  }

  async importData(jsonData: any) {
     const { habits, habitLogs, trades, finance, tasks } = jsonData.data;
     if (!habits) return; // Validation

     // For safety in this demo, we just overwrite/add
     for (const h of habits) await this.saveHabit(h);
     for (const hl of habitLogs) await this.saveHabitLog(hl);
     for (const t of trades) await this.saveTrade(t);
     for (const f of finance) await this.saveFinanceRecord(f);
     for (const tk of tasks) await this.saveTask(tk);
  }

  async syncWithGist(token: string, gistId?: string): Promise<{gistId: string, updated: boolean}> {
      const payload = await this.exportData();
      const fileName = `lifetracker_db_${this.currentUserId}.json`;
      const content = JSON.stringify(payload, null, 2);

      const headers = {
          'Authorization': `token ${token}`,
          'Content-Type': 'application/json'
      };

      if (gistId) {
          // Update existing
          const res = await fetch(`https://api.github.com/gists/${gistId}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({
                  files: { [fileName]: { content } }
              })
          });
          if (!res.ok) throw new Error('Failed to sync to GitHub Gist');
          return { gistId, updated: true };
      } else {
          // Create new
          const res = await fetch(`https://api.github.com/gists`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                  description: 'LifeTracker Database Backup',
                  public: false,
                  files: { [fileName]: { content } }
              })
          });
          if (!res.ok) throw new Error('Failed to create GitHub Gist');
          const data = await res.json();
          return { gistId: data.id, updated: false };
      }
  }

  // --- Data Access Helpers ---

  private async getStore(storeName: string, mode: IDBTransactionMode) {
    const db = await this.dbPromise;
    const tx = db.transaction(storeName, mode);
    return tx.objectStore(storeName);
  }

  private async getAllUsers(): Promise<User[]> {
    const store = await this.getStore('users', 'readonly');
    return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
  }

  private async addToStore<T>(storeName: string, item: T): Promise<void> {
    const store = await this.getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(item);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Generic Helpers with User Partitioning
  async getAll<T extends { userId: string }>(storeName: string): Promise<T[]> {
    if (!this.currentUserId) return [];
    
    const store = await this.getStore(storeName, 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
          const all = request.result as T[];
          const filtered = all.filter(item => item.userId === this.currentUserId);
          resolve(filtered);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async add<T extends { userId: string }>(storeName: string, item: T): Promise<void> {
    if (!this.currentUserId) throw new Error("Not authenticated");
    item.userId = this.currentUserId; 
    return this.addToStore(storeName, item);
  }

  async delete(storeName: string, id: string): Promise<void> {
    const store = await this.getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Domain Specific
  async getHabits() { return this.getAll<Habit>('habits'); }
  async saveHabit(habit: Habit) { return this.add('habits', habit); }
  async deleteHabit(id: string) { return this.delete('habits', id); }

  async getHabitLogs() { return this.getAll<HabitLog>('habit_logs'); }
  async saveHabitLog(log: HabitLog) { return this.add('habit_logs', log); }
  
  async getTrades() { return this.getAll<Trade>('trades'); }
  async saveTrade(trade: Trade) { return this.add('trades', trade); }
  async deleteTrade(id: string) { return this.delete('trades', id); }

  async getFinanceRecords() { return this.getAll<FinanceRecord>('finance'); }
  async saveFinanceRecord(record: FinanceRecord) { return this.add('finance', record); }
  async deleteFinanceRecord(id: string) { return this.delete('finance', id); }

  async getTasks() { return this.getAll<Task>('tasks'); }
  async saveTask(task: Task) { return this.add('tasks', task); }
  async deleteTask(id: string) { return this.delete('tasks', id); }

  async seedMockDataForUser(userId: string) {
    // Only seed if strictly empty to avoid overwriting restored data
    const existing = await this.getHabits();
    if (existing.length > 0) return;

    const mockHabits: Habit[] = [
      { id: `h1-${userId}`, userId, name: 'Morning Run', category: 'Health', goalPerWeek: 3, color: 'bg-emerald-500', created_at: Date.now() },
      { id: `h2-${userId}`, userId, name: 'Read 30 mins', category: 'Learning', goalPerWeek: 5, color: 'bg-blue-500', created_at: Date.now() },
      { id: `h3-${userId}`, userId, name: 'Trading Review', category: 'Work', goalPerWeek: 5, color: 'bg-amber-500', created_at: Date.now() },
    ];
    for (const h of mockHabits) await this.addToStore('habits', h);

    const mockTrades: Trade[] = [
      { id: `t1-${userId}`, userId, date: '2023-10-01', market: 'Crypto', instrument: 'BTC/USD', setup: 'Breakout', entry: 27000, exit: 28000, sl: 26500, tp: 28000, size: 1, pnl: 1000, result: 'WIN', notes: 'Good volume' },
      { id: `t2-${userId}`, userId, date: '2023-10-02', market: 'Forex', instrument: 'EUR/USD', setup: 'Reversal', entry: 1.05, exit: 1.048, sl: 1.052, tp: 1.04, size: 10000, pnl: -20, result: 'LOSS', notes: 'Choppy market' },
    ];
    for (const t of mockTrades) await this.addToStore('trades', t);

    const mockFinance: FinanceRecord[] = [
      { id: `f1-${userId}`, userId, date: '2023-10-01', type: 'income', category: 'Salary', amount: 5000, description: 'Monthly Salary' },
      { id: `f2-${userId}`, userId, date: '2023-10-05', type: 'expense', category: 'Rent', amount: 1200, description: 'Apartment Rent' },
    ];
    for (const f of mockFinance) await this.addToStore('finance', f);

     const mockTasks: Task[] = [
      { id: `tk1-${userId}`, userId, date: new Date().toISOString().split('T')[0], title: 'Review Weekly Goals', completed: false, priority: 'high' },
    ];
    for (const t of mockTasks) await this.addToStore('tasks', t);
  }

  async seedMockData() {
      if (this.currentUserId) {
          const habits = await this.getHabits();
          if (habits.length === 0) {
              await this.seedMockDataForUser(this.currentUserId);
          }
      }
  }
}

export const dataService = new DataService();