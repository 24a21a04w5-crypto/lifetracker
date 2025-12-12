import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Lock, User as UserIcon, Mail, ArrowRight, Loader2, Github, ArrowLeft, AlertCircle } from 'lucide-react';
import { dataService } from '../../services/dataService';

interface LoginProps {
  onLogin: (user: any) => void;
}

// Simulated Google Consent Screen Component
const GoogleConsentScreen: React.FC<{onAllow: () => void, onDeny: () => void}> = ({ onAllow, onDeny }) => (
    <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center animate-fade-in">
        <div className="w-full max-w-[400px] p-8 border border-gray-200 rounded-xl shadow-xl bg-white">
            <div className="flex flex-col items-center mb-6">
                 <svg className="w-10 h-10 mb-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <h2 className="text-xl font-medium text-gray-800">Sign in with Google</h2>
                <p className="text-sm text-gray-600 mt-1">to continue to LifeTracker</p>
            </div>

            <div className="border-t border-b border-gray-100 py-4 my-4">
                 <div className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer transition-colors" onClick={onAllow}>
                    <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-xs">A</div>
                    <div className="flex-1">
                        <p className="text-sm font-medium text-gray-700">Alex Doe</p>
                        <p className="text-xs text-gray-500">alex.doe@gmail.com</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer transition-colors mt-2">
                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold text-xs">U</div>
                    <div className="flex-1">
                        <p className="text-sm font-medium text-gray-700">Use another account</p>
                    </div>
                 </div>
            </div>

            <p className="text-xs text-gray-500 mb-6">
                To continue, Google will share your name, email address, and language preference with LifeTracker.
            </p>

            <div className="flex justify-end gap-3">
                <button onClick={onDeny} className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors">Cancel</button>
                <button onClick={onAllow} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors">Continue</button>
            </div>
        </div>
    </div>
);

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'github'>('login');
  const [authView, setAuthView] = useState<'default' | 'google_consent' | 'processing'>('default');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ghToken, setGhToken] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
        if (mode === 'login') {
            const user = await dataService.login(email, password);
            localStorage.setItem('currentUser', JSON.stringify(user));
            onLogin(user);
        } else if (mode === 'signup') {
            const user = await dataService.register(email, password);
            localStorage.setItem('currentUser', JSON.stringify(user));
            onLogin(user);
        } else if (mode === 'forgot') {
            await dataService.recoverAccount(email);
            setSuccessMsg(`Recovery link sent to ${email}. Check your inbox.`);
            setLoading(false);
        } else if (mode === 'github') {
            const user = await dataService.loginWithGitHub(ghToken);
            localStorage.setItem('currentUser', JSON.stringify(user));
            onLogin(user);
        }
    } catch (err: any) {
        setError(err.message || 'An error occurred');
        setLoading(false);
    }
  };

  const initiateGoogleLogin = () => {
      setAuthView('google_consent');
  };

  const handleGoogleAuthorized = async () => {
      setAuthView('processing');
      try {
          // Simulate the OAuth callback containing the access token
          // In a real app, this would be parsed from the URL fragment after redirect
          const mockAccessToken = 'mock_google_jwt_token_valid_12345';
          
          // Process the callback/token to get user data and store in DB
          const user = await dataService.handleGoogleCallback(mockAccessToken);
          
          // Establish session
          localStorage.setItem('currentUser', JSON.stringify(user));
          onLogin(user);
      } catch (e) {
          setError("Google Login Failed. Please try again.");
          setAuthView('default');
      }
  };

  if (authView === 'google_consent') {
      return (
        <GoogleConsentScreen 
            onAllow={handleGoogleAuthorized}
            onDeny={() => setAuthView('default')}
        />
      );
  }

  if (authView === 'processing') {
      return (
          <div className="min-h-screen flex items-center justify-center bg-white flex-col gap-4">
              <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
              <p className="text-gray-500 font-medium">Authenticating...</p>
          </div>
      );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-100 p-4">
        <div className="w-full max-w-md">
            <div className="text-center mb-8 animate-fade-in">
                <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold mx-auto mb-4 shadow-lg shadow-emerald-500/30">
                    L
                </div>
                <h1 className="text-3xl font-bold text-gray-900 tracking-tight">LifeTracker</h1>
                <p className="text-gray-600 mt-2 font-medium">Productivity & Trading Journal</p>
            </div>

            <Card className="bg-white/90 backdrop-blur-xl shadow-2xl overflow-hidden border border-white/50">
                {/* Tabs */}
                {mode !== 'forgot' && mode !== 'github' && (
                    <div className="flex border-b border-gray-200 mb-6">
                        <button 
                            onClick={() => { setMode('login'); setError(''); }}
                            className={`flex-1 py-3 text-sm font-bold transition-colors ${mode === 'login' ? 'text-emerald-700 border-b-2 border-emerald-500' : 'text-gray-600 hover:text-black'}`}
                        >
                            Sign In
                        </button>
                        <button 
                            onClick={() => { setMode('signup'); setError(''); }}
                            className={`flex-1 py-3 text-sm font-bold transition-colors ${mode === 'signup' ? 'text-emerald-700 border-b-2 border-emerald-500' : 'text-gray-600 hover:text-black'}`}
                        >
                            Create Account
                        </button>
                    </div>
                )}

                <div className="p-2">
                    {mode === 'forgot' && (
                        <div className="mb-6 text-center">
                            <h3 className="text-xl font-bold text-gray-900">Reset Password</h3>
                            <p className="text-sm text-gray-700 font-medium">Enter your email to receive recovery instructions.</p>
                        </div>
                    )}

                    {mode === 'github' && (
                        <div className="mb-6">
                            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Connect GitHub</h3>
                            <p className="text-sm text-gray-600 text-center mb-4">
                                Enter a <a href="https://github.com/settings/tokens" target="_blank" rel="noreferrer" className="text-emerald-600 font-bold underline">Personal Access Token</a> with <code>gist</code> scope to sync your database.
                            </p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === 'github' ? (
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-800 mb-1 ml-1">GitHub Token</label>
                                <input 
                                    type="password" 
                                    required
                                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 font-medium placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                                    value={ghToken}
                                    onChange={(e) => setGhToken(e.target.value)}
                                />
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-gray-800 mb-1 ml-1">Email Address</label>
                                    <div className="relative group">
                                        <Mail className="absolute left-3 top-3 text-gray-500 group-focus-within:text-emerald-600 transition-colors" size={20} />
                                        <input 
                                            type="email" 
                                            required
                                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 font-medium placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                                            placeholder="name@example.com"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                        />
                                    </div>
                                </div>

                                {mode !== 'forgot' && (
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-gray-800 mb-1 ml-1">Password</label>
                                        <div className="relative group">
                                            <Lock className="absolute left-3 top-3 text-gray-500 group-focus-within:text-emerald-600 transition-colors" size={20} />
                                            <input 
                                                type="password" 
                                                required
                                                minLength={6}
                                                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 font-medium placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                                                placeholder="••••••••"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        {error && (
                            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2 animate-shake font-medium">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        {successMsg && (
                            <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm flex items-center gap-2 font-medium">
                                <span className="block w-1.5 h-1.5 rounded-full bg-green-600"></span>
                                {successMsg}
                            </div>
                        )}

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed transform active:scale-[0.98]"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : (
                                <>
                                    {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : mode === 'github' ? 'Connect & Login' : 'Send Reset Link'}
                                    {mode !== 'forgot' && <ArrowRight size={18} />}
                                </>
                            )}
                        </button>
                    </form>

                    {mode !== 'forgot' && mode !== 'github' && (
                        <>
                            <div className="relative my-6">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-gray-300"></div>
                                </div>
                                <div className="relative flex justify-center text-sm">
                                    <span className="px-2 bg-white text-gray-600 font-medium">Or continue with</span>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button 
                                    type="button"
                                    onClick={initiateGoogleLogin}
                                    disabled={loading}
                                    className="flex-1 bg-white border border-gray-300 text-gray-800 py-2.5 rounded-xl font-bold hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                    </svg>
                                    Google
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setMode('github')}
                                    disabled={loading}
                                    className="flex-1 bg-[#24292e] text-white py-2.5 rounded-xl font-bold hover:bg-[#2f363d] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <Github size={20} />
                                    GitHub
                                </button>
                            </div>
                        </>
                    )}

                    <div className="mt-6 text-center">
                        {mode === 'login' ? (
                            <button onClick={() => setMode('forgot')} className="text-sm text-emerald-700 hover:text-emerald-800 font-bold">
                                Forgot password?
                            </button>
                        ) : (
                            <button onClick={() => { setMode('login'); setError(''); }} className="text-sm text-gray-600 hover:text-black font-bold flex items-center justify-center gap-1">
                                <ArrowLeft size={14} /> Back to Sign In
                            </button>
                        )}
                    </div>
                </div>
            </Card>
        </div>
    </div>
  );
};