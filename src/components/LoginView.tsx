/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, 
  UserCheck, 
  KeyRound, 
  ArrowLeft, 
  Lock, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Terminal, 
  CheckCircle2, 
  UserPlus, 
  Clock, 
  AlertCircle,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { User } from '../types';
import { syncWithServer, registerCandidateUser, loginWithServer } from '../utils/storage';
import BrandLogo from './BrandLogo';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
  onNavigate: (view: string) => void;
  users: User[];
}

export default function LoginView({ onLoginSuccess, onNavigate, users: initialUsers }: LoginViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  
  // Login Form States
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Register Form States
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regSuccessUser, setRegSuccessUser] = useState<User | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setError('Please provide both username and password.');
      return;
    }

    setIsSyncing(true);
    try {
      const res = await loginWithServer(cleanUsername, password);

      if (!res.success) {
        if (res.error && res.error.toLowerCase().includes('activation pending')) {
          setInfoMessage(res.error);
        } else {
          setError(res.error || 'Invalid credentials. Please verify your credentials and retry.');
        }
        return;
      }

      if (res.user) {
        // Refresh server data cache now that we are authenticated
        syncWithServer().catch(() => {});
        onLoginSuccess(res.user);
      } else {
        setError('Login session could not be established.');
      }
    } catch (err: any) {
      setError('An unexpected error occurred during login. Please try again.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!regName.trim()) {
      setError('Please provide your full legal name.');
      return;
    }

    if (!regUsername.trim() || regUsername.trim().length < 3) {
      setError('Username / Enrollment ID must be at least 3 alphanumeric characters.');
      return;
    }

    if (regPassword.length < 6) {
      setError('Password must be at least 6 digits or characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setRegLoading(true);
    try {
      const res = await registerCandidateUser(regName, regUsername, regPassword);
      if (!res.success) {
        setError(res.error || 'Failed to create account.');
      } else if (res.user) {
        setRegSuccessUser(res.user);
        setRegName('');
        setRegUsername('');
        setRegPassword('');
        setRegConfirmPassword('');
      }
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred during account creation.');
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div 
      id="login-view-container" 
      className="min-h-screen bg-[#FFFBF0] text-[#111827] flex flex-col justify-between font-sans antialiased relative overflow-x-hidden selection:bg-[#FFD93D] selection:text-[#111827]"
      style={{
        backgroundImage: 'radial-gradient(#d3cebe 1.5px, transparent 1.5px)',
        backgroundSize: '24px 24px'
      }}
    >
      
      {/* ======================================================== */}
      {/* DECORATIVE MARGIN DOODLES (Hidden under 640px)          */}
      {/* ======================================================== */}
      
      {/* Star Doodle Top-Left */}
      <div 
        className="hidden lg:block absolute top-28 left-12 pointer-events-none select-none text-[#FFD93D] animate-doodle-float z-0" 
        aria-hidden="true"
      >
        <svg width="44" height="44" viewBox="0 0 40 40" fill="none">
          <path d="M20 2L24.5 14.5L38 16L27 24.5L30.5 38L20 30L9.5 38L13 24.5L2 16L15.5 14.5L20 2Z" fill="#FFD93D" stroke="#111827" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Squiggle Arrow Pointing to Card */}
      <div 
        className="hidden xl:block absolute top-48 left-28 pointer-events-none select-none text-[#111827] z-0 -rotate-12 opacity-80" 
        aria-hidden="true"
      >
        <svg width="60" height="40" viewBox="0 0 60 40" fill="none">
          <path d="M5 25C18 10 32 30 45 15M45 15L38 14M45 15L43 23" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-display font-bold text-[11px] text-[#111827] block -mt-1 ml-2 rotate-6">candidate pass</span>
      </div>

      {/* Graduation Cap / Book Doodle Top-Right */}
      <div 
        className="hidden lg:block absolute top-24 right-14 pointer-events-none select-none text-[#C9B8FF] animate-doodle-float-alt z-0" 
        aria-hidden="true"
      >
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <path d="M24 6L44 16L24 26L4 16L24 6Z" fill="#C9B8FF" stroke="#111827" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M12 20.5V32C12 32 17 38 24 38C31 38 36 32 36 32V20.5" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M40 18V30" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="40" cy="32" r="2.5" fill="#FFD93D" stroke="#111827" strokeWidth="2" />
        </svg>
      </div>

      {/* Pencil Doodle Bottom-Right */}
      <div 
        className="hidden lg:block absolute bottom-28 right-12 pointer-events-none select-none text-[#FFD93D] -rotate-45 z-0 opacity-80" 
        aria-hidden="true"
      >
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none">
          <rect x="18" y="4" width="10" height="26" rx="2" fill="#FFD93D" stroke="#111827" strokeWidth="2.5" />
          <path d="M18 30L23 40L28 30H18Z" fill="#FFFBF0" stroke="#111827" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 37L23 40L24 37H22Z" fill="#111827" />
          <rect x="18" y="4" width="10" height="6" fill="#FF6B6B" stroke="#111827" strokeWidth="2.5" />
        </svg>
      </div>

      {/* Small Star Bottom-Left */}
      <div 
        className="hidden lg:block absolute bottom-24 left-16 pointer-events-none select-none text-[#4DB6A0] animate-doodle-float z-0" 
        aria-hidden="true"
      >
        <svg width="32" height="32" viewBox="0 0 40 40" fill="none">
          <path d="M20 4L24 15L36 16L27 24L30 36L20 29L10 36L13 24L4 16L16 15L20 4Z" fill="#4DB6A0" stroke="#111827" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* ======================================================== */}
      {/* 1. HEADER BAR                                            */}
      {/* ======================================================== */}
      <header className="bg-[#FFFBF0] border-b-[3px] border-[#111827] py-3.5 px-4 sm:px-8 relative z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          
          {/* Logo Tile + Title with Marker Swipe */}
          <div 
            className="cursor-pointer flex items-center gap-3 group select-none" 
            onClick={() => onNavigate('home')}
          >
            <div className="w-10 h-10 bg-[#FFD93D] border-[2.5px] border-[#111827] shadow-[3px_3px_0px_#111827] rounded-xl flex items-center justify-center p-1 group-hover:translate-x-[1px] group-hover:translate-y-[1px] group-hover:shadow-[2px_2px_0px_#111827] transition-all">
              <BrandLogo iconOnly size="sm" variant="dark" />
            </div>
            
            <div className="flex flex-col leading-tight">
              <div className="flex items-center gap-1.5 font-display font-black text-base sm:text-lg text-[#111827]">
                <span>Descripto</span>
                <span className="relative inline-block px-1.5 py-0.5 rounded bg-[#FFD93D] border-[1.5px] border-[#111827] text-xs font-black -rotate-2 shadow-[1.5px_1.5px_0px_#111827]">
                  Pro
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 hidden sm:inline-block">
                Banking & regulatory exam simulator
              </span>
            </div>
          </div>

          {/* Return to Home Pill Button (Compact, One Line) */}
          <button
            onClick={() => onNavigate('home')}
            className="bg-white hover:bg-[#FFFBF0] text-[#111827] text-xs font-bold flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full border-[2px] border-[#111827] shadow-[2.5px_2.5px_0px_#111827] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1.5px_1.5px_0px_#111827] active:translate-x-[2.5px] active:translate-y-[2.5px] active:shadow-none transition-all cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#111827] stroke-[2.5]" />
            <span>Return to Home</span>
          </button>

        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. MAIN ADMIT CARD CONTAINER                             */}
      {/* ======================================================== */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-auto relative z-10">
        <div className="w-full max-w-[440px] relative">
          
          {/* Faint Yellow Offset Paper Behind */}
          <div 
            className="absolute inset-0 bg-[#FFD93D] rounded-[22px_18px_20px_16px] border-[3px] border-[#111827] translate-x-2.5 translate-y-2.5 -z-10" 
            aria-hidden="true" 
          />

          {/* Washi Tape across top-left corner */}
          <div 
            className="absolute -top-3.5 left-6 w-24 h-6 bg-[#C9B8FF]/85 border-[1.5px] border-[#111827]/40 -rotate-4 shadow-xs pointer-events-none z-30 flex items-center justify-center backdrop-blur-xs"
            style={{ clipPath: 'polygon(4% 0%, 100% 0%, 96% 100%, 0% 100%)' }}
            aria-hidden="true"
          >
            <div className="w-16 h-0.5 border-b border-dashed border-[#111827]/30" />
          </div>

          {/* "Candidate Pass" Sticker Tag on top-right */}
          <div 
            className="absolute -top-3 -right-2 bg-[#FFD93D] text-[#111827] border-[2px] border-[#111827] shadow-[2px_2px_0px_#111827] rotate-3 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider z-30 pointer-events-none select-none"
          >
            Candidate Pass
          </div>

          {/* The Main Admit Card Body */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full bg-[#FFFFFF] border-[3px] border-[#111827] rounded-[20px_16px_22px_18px] shadow-[6px_6px_0px_#111827] overflow-hidden relative"
          >
            
            {/* Header Strip with Soft Cream Background */}
            <div className="bg-[#FFFDF8] p-5 sm:p-6 pb-4 border-b border-[#111827]/10">
              
              {/* Mode Switcher Tabs (Chunky Folder Tabs with Ink Border) */}
              <div className="grid grid-cols-2 bg-[#FFFBF0] border-[2.5px] border-[#111827] rounded-2xl p-1 gap-1.5 shadow-[2px_2px_0px_#111827]">
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setError(null); setInfoMessage(null); setRegSuccessUser(null); }}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-display font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[46px] ${
                    authMode === 'login'
                      ? 'bg-[#FFD93D] text-[#111827] border-[2px] border-[#111827] shadow-[2px_2px_0px_#111827]'
                      : 'text-slate-600 hover:text-[#111827] hover:bg-white/80'
                  }`}
                >
                  <Lock className="w-4 h-4 stroke-[2.5]" />
                  <span>Candidate Sign In</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setAuthMode('register'); setError(null); setInfoMessage(null); }}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-display font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[46px] ${
                    authMode === 'register'
                      ? 'bg-[#FFD93D] text-[#111827] border-[2px] border-[#111827] shadow-[2px_2px_0px_#111827]'
                      : 'text-slate-600 hover:text-[#111827] hover:bg-white/80'
                  }`}
                >
                  <UserPlus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create Account</span>
                </button>
              </div>

            </div>

            {/* Perforated Ticket Edge with Half-Circle Cutouts */}
            <div className="relative my-0">
              <div className="border-b-[2.5px] border-dashed border-[#111827]/30 w-full" />
              {/* Left cutout notch */}
              <div 
                className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FFFBF0] border-r-[3px] border-t-[3px] border-b-[3px] border-[#111827] pointer-events-none" 
                aria-hidden="true"
              />
              {/* Right cutout notch */}
              <div 
                className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FFFBF0] border-l-[3px] border-t-[3px] border-b-[3px] border-[#111827] pointer-events-none" 
                aria-hidden="true"
              />
            </div>

            {/* Card Form Area */}
            <div className="p-6 sm:p-7 space-y-6">
              
              {/* ==================================================== */}
              {/* AUTH MODE: LOGIN                                     */}
              {/* ==================================================== */}
              {authMode === 'login' && (
                <>
                  {/* Form Header with Hand-Drawn Sticker & Wavy Underline */}
                  <div className="text-center space-y-2">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#C9B8FF] border-[2.5px] border-[#111827] shadow-[3px_3px_0px_#111827] text-[#111827] -rotate-2 mb-1">
                      <Lock className="w-5 h-5 stroke-[2.5]" />
                    </div>

                    <h2 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-[#111827]">
                      Candidate Terminal{' '}
                      <span className="relative inline-block whitespace-nowrap">
                        Sign In
                        <svg className="absolute -bottom-1 left-0 w-full h-2.5 pointer-events-none" viewBox="0 0 100 10" fill="none" preserveAspectRatio="none" aria-hidden="true">
                          <path d="M2 6C20 1 35 9 50 5C65 1 80 9 98 4" stroke="#FFD93D" strokeWidth="4" strokeLinecap="round" />
                        </svg>
                      </span>
                    </h2>
                    
                    <p className="text-xs sm:text-[13px] text-slate-600 max-w-sm mx-auto leading-relaxed font-sans">
                      Enter your authorized enrollment credentials to access the CBT examination environment.
                    </p>
                  </div>

                  {/* Form */}
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    
                    <AnimatePresence mode="wait">
                      {error && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          className="bg-[#FFDCE5] border-[2.5px] border-[#FF6B6B] text-[#9A2143] text-xs p-3.5 rounded-2xl flex gap-3 items-start shadow-[3px_3px_0px_#FF6B6B] animate-card-shake"
                        >
                          <ShieldAlert className="w-5 h-5 text-[#FF6B6B] shrink-0 mt-0.5 stroke-[2.5]" />
                          <div>
                            <span className="font-display font-extrabold text-[#9A2143] block mb-0.5">Authentication Notice</span>
                            <p className="leading-relaxed font-sans font-medium">{error}</p>
                          </div>
                        </motion.div>
                      )}

                      {infoMessage && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          className="bg-[#D8F3E6] border-[2.5px] border-[#4DB6A0] text-[#1E7048] text-xs p-3.5 rounded-2xl flex gap-3 items-start shadow-[3px_3px_0px_#4DB6A0]"
                        >
                          <Clock className="w-5 h-5 text-[#1E7048] shrink-0 mt-0.5 stroke-[2.5]" />
                          <div>
                            <span className="font-display font-extrabold text-[#1E7048] block mb-0.5">Account Activation Pending</span>
                            <p className="leading-relaxed font-sans font-medium">{infoMessage}</p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Username Input */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-display font-bold text-[#111827]">
                        Username / Enrollment ID
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                          <div className="w-7 h-7 rounded-full bg-[#FFFBF0] border-[1.5px] border-[#111827] flex items-center justify-center text-[#111827]">
                            <UserCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                          </div>
                        </span>
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Enrollment ID or username"
                          required
                          autoComplete="username"
                          className="w-full pl-12 pr-4 py-3 text-sm bg-white border-[2.5px] border-[#111827] rounded-2xl text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#2F5BEA] focus:ring-4 focus:ring-[#2F5BEA]/20 transition-all font-sans font-medium min-h-[52px]"
                          id="login-username-input"
                        />
                      </div>
                    </div>

                    {/* Password Input */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-display font-bold text-[#111827]">
                        Password
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                          <div className="w-7 h-7 rounded-full bg-[#FFFBF0] border-[1.5px] border-[#111827] flex items-center justify-center text-[#111827]">
                            <KeyRound className="w-3.5 h-3.5 stroke-[2.5]" />
                          </div>
                        </span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          autoComplete="current-password"
                          className="w-full pl-12 pr-12 py-3 text-sm bg-white border-[2.5px] border-[#111827] rounded-2xl text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#2F5BEA] focus:ring-4 focus:ring-[#2F5BEA]/20 transition-all font-sans font-medium min-h-[52px]"
                          id="login-password-input"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer min-w-[44px] min-h-[44px] justify-center"
                          title={showPassword ? "Hide password" : "Show password"}
                        >
                          <div className="w-8 h-8 rounded-full bg-[#FFFBF0] hover:bg-[#FFD93D] border-[2px] border-[#111827] shadow-[1px_1px_0px_#111827] flex items-center justify-center text-[#111827] transition-colors">
                            {showPassword ? <EyeOff className="w-4 h-4 stroke-[2.2]" /> : <Eye className="w-4 h-4 stroke-[2.2]" />}
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Options / Links */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <button
                        type="button"
                        onClick={() => setAuthMode('register')}
                        className="text-[#2F5BEA] hover:text-[#1e3fa8] font-bold text-xs underline decoration-2 decoration-[#2F5BEA]/40 hover:decoration-[#2F5BEA] cursor-pointer py-1 min-h-[44px] flex items-center transition-colors"
                      >
                        New candidate? Create account
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => alert("Candidate accounts are authorized by the Portal Administrator. To request expedited authorization or password assistance, contact @Aksofnight on Telegram or worksoheb@gmail.com.")}
                        className="text-slate-600 hover:text-[#111827] font-semibold text-xs cursor-pointer py-1 min-h-[44px] flex items-center transition-colors"
                      >
                        Need Help?
                      </button>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      id="login-submit-btn"
                      disabled={isSyncing}
                      className={`w-full bg-[#2F5BEA] hover:bg-[#254acc] text-white font-display font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-2xl border-[3px] border-[#111827] shadow-[4px_4px_0px_#111827] transition-all cursor-pointer min-h-[50px] flex items-center justify-center gap-2.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_#111827] mt-3 ${
                        isSyncing 
                          ? 'bg-slate-200 text-slate-400 border-[2px] border-dashed border-slate-400 cursor-not-allowed shadow-none' 
                          : ''
                      }`}
                    >
                      {isSyncing ? (
                        <>
                          {/* Doodle Spinner */}
                          <svg className="w-5 h-5 animate-spin text-[#111827]" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span className="text-[#111827] font-display font-bold">Verifying Credentials...</span>
                        </>
                      ) : (
                        <>
                          <Terminal className="w-4 h-4 text-white stroke-[2.5]" />
                          <span>Authorize CBT Terminal</span>
                        </>
                      )}
                    </button>

                  </form>
                </>
              )}

              {/* ==================================================== */}
              {/* AUTH MODE: REGISTER                                 */}
              {/* ==================================================== */}
              {authMode === 'register' && (
                <>
                  {regSuccessUser ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center space-y-4 py-2"
                    >
                      {/* Success Tile with Star Confetti */}
                      <div className="relative inline-block">
                        <div className="w-14 h-14 bg-[#D8F3E6] border-[2.5px] border-[#111827] shadow-[3px_3px_0px_#111827] rounded-2xl flex items-center justify-center mx-auto text-[#1E7048] -rotate-2">
                          <CheckCircle2 className="w-7 h-7 stroke-[2.5]" />
                        </div>
                        {/* Tiny decorative star doodles */}
                        <div className="absolute -top-2 -right-3 text-[#FFD93D] animate-doodle-float pointer-events-none">
                          <Sparkles className="w-4 h-4 fill-[#FFD93D] stroke-[#111827]" />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="inline-block px-3 py-1 bg-[#FFF6BF] border-[2px] border-[#111827] text-[#111827] rounded-full text-[11px] font-display font-black uppercase tracking-wider shadow-[1.5px_1.5px_0px_#111827]">
                          Account Activation Pending
                        </span>
                        
                        <h3 className="text-xl font-display font-black text-[#111827]">
                          Registration Request Submitted
                        </h3>
                        
                        <p className="text-xs sm:text-[13px] text-slate-700 max-w-sm mx-auto leading-relaxed">
                          Your account for <strong className="text-[#111827]">{regSuccessUser.name}</strong> (Username: <strong className="text-[#2F5BEA] font-mono">{regSuccessUser.username}</strong>) has been registered.
                        </p>
                      </div>

                      <div className="bg-[#FFFDF8] border-[2.5px] border-[#111827] p-4 rounded-2xl text-left text-xs space-y-2 shadow-[2px_2px_0px_#111827]">
                        <div className="flex items-center gap-2 text-[#1E7048] font-display font-bold">
                          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                          <span>Forwarded to Admin Panel</span>
                        </div>
                        <p className="text-slate-600 text-[11px] leading-relaxed">
                          To maintain security, new accounts require one-time approval from the Administrator. Once approved, you can log in instantly with your chosen username and password.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setUsername(regSuccessUser.username);
                          setAuthMode('login');
                          setRegSuccessUser(null);
                          setInfoMessage(`Account "${regSuccessUser.username}" is awaiting admin authorization.`);
                        }}
                        className="w-full bg-[#2F5BEA] hover:bg-[#254acc] text-white font-display font-extrabold py-3 px-6 rounded-2xl border-[3px] border-[#111827] shadow-[3px_3px_0px_#111827] text-xs sm:text-sm uppercase tracking-wider transition-all cursor-pointer active:translate-x-[2px] active:translate-y-[2px] active:shadow-none min-h-[46px]"
                      >
                        Return to Sign In
                      </button>
                    </motion.div>
                  ) : (
                    <>
                      {/* Registration Form Header */}
                      <div className="text-center space-y-2">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#D8F3E6] border-[2.5px] border-[#111827] shadow-[3px_3px_0px_#111827] text-[#111827] rotate-2 mb-1">
                          <UserPlus className="w-5 h-5 stroke-[2.5]" />
                        </div>

                        <h2 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-[#111827]">
                          Candidate{' '}
                          <span className="relative inline-block whitespace-nowrap">
                            Registration
                            <svg className="absolute -bottom-1 left-0 w-full h-2.5 pointer-events-none" viewBox="0 0 100 10" fill="none" preserveAspectRatio="none" aria-hidden="true">
                              <path d="M2 6C20 1 35 9 50 5C65 1 80 9 98 4" stroke="#FFD93D" strokeWidth="4" strokeLinecap="round" />
                            </svg>
                          </span>
                        </h2>
                        
                        <p className="text-xs sm:text-[13px] text-slate-600 max-w-sm mx-auto leading-relaxed">
                          Create your enrollment profile. Your account will be activated once approved by the Administrator.
                        </p>
                      </div>

                      <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                        
                        <AnimatePresence mode="wait">
                          {error && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.98 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.98 }}
                              className="bg-[#FFDCE5] border-[2.5px] border-[#FF6B6B] text-[#9A2143] text-xs p-3.5 rounded-2xl flex gap-3 items-start shadow-[3px_3px_0px_#FF6B6B] animate-card-shake"
                            >
                              <AlertCircle className="w-5 h-5 text-[#FF6B6B] shrink-0 mt-0.5 stroke-[2.5]" />
                              <div>
                                <span className="font-display font-extrabold text-[#9A2143] block mb-0.5">Registration Error</span>
                                <p className="leading-relaxed font-sans font-medium">{error}</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Full Name */}
                        <div className="space-y-1">
                          <label className="block text-xs font-display font-bold text-[#111827]">
                            Full Candidate Name
                          </label>
                          <input
                            type="text"
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="e.g. Ramesh Chandra"
                            required
                            autoComplete="name"
                            className="w-full px-4 py-2.5 text-sm bg-white border-[2.5px] border-[#111827] rounded-2xl text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#2F5BEA] focus:ring-4 focus:ring-[#2F5BEA]/20 transition-all font-sans font-medium min-h-[50px]"
                          />
                        </div>

                        {/* Username / ID */}
                        <div className="space-y-1">
                          <label className="block text-xs font-display font-bold text-[#111827]">
                            Username / Enrollment ID
                          </label>
                          <input
                            type="text"
                            value={regUsername}
                            onChange={(e) => setRegUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                            placeholder="e.g. ramesh2026"
                            required
                            autoComplete="username"
                            className="w-full px-4 py-2.5 text-sm bg-white border-[2.5px] border-[#111827] rounded-2xl text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#2F5BEA] focus:ring-4 focus:ring-[#2F5BEA]/20 transition-all font-sans font-medium min-h-[50px]"
                          />
                        </div>

                        {/* Password (Minimum 6 digit/char) with Live Sticker Pill Counter */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-display font-bold text-[#111827]">
                              Password (Min. 6 digits/characters)
                            </label>
                            
                            {/* Live Sticker Pill */}
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border transition-all ${
                              regPassword.length >= 6 
                                ? 'bg-[#D8F3E6] text-[#1E7048] border-[#4DB6A0] shadow-xs' 
                                : 'bg-[#FFDCE5] text-[#FF6B6B] border-[#FF6B6B]'
                            }`}>
                              {regPassword.length}/6 min {regPassword.length >= 6 ? '✓' : ''}
                            </span>
                          </div>

                          <div className="relative">
                            <input
                              type={showRegPassword ? 'text' : 'password'}
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder="Minimum 6 characters"
                              required
                              minLength={6}
                              autoComplete="new-password"
                              className="w-full px-4 pr-12 py-2.5 text-sm bg-white border-[2.5px] border-[#111827] rounded-2xl text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#2F5BEA] focus:ring-4 focus:ring-[#2F5BEA]/20 transition-all font-sans font-medium min-h-[50px]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword(!showRegPassword)}
                              className="absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer min-w-[44px] min-h-[44px] justify-center"
                              title={showRegPassword ? "Hide password" : "Show password"}
                            >
                              <div className="w-8 h-8 rounded-full bg-[#FFFBF0] hover:bg-[#FFD93D] border-[2px] border-[#111827] shadow-[1px_1px_0px_#111827] flex items-center justify-center text-[#111827] transition-colors">
                                {showRegPassword ? <EyeOff className="w-4 h-4 stroke-[2.2]" /> : <Eye className="w-4 h-4 stroke-[2.2]" />}
                              </div>
                            </button>
                          </div>
                        </div>

                        {/* Confirm Password with match indicator */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-display font-bold text-[#111827]">
                              Confirm Password
                            </label>
                            {regConfirmPassword && (
                              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                                regPassword === regConfirmPassword 
                                  ? 'bg-[#D8F3E6] text-[#1E7048] border-[#4DB6A0]' 
                                  : 'bg-[#FFDCE5] text-[#FF6B6B] border-[#FF6B6B]'
                              }`}>
                                {regPassword === regConfirmPassword ? 'Matches ✓' : 'Mismatch ✕'}
                              </span>
                            )}
                          </div>
                          <input
                            type={showRegPassword ? 'text' : 'password'}
                            value={regConfirmPassword}
                            onChange={(e) => setRegConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            required
                            autoComplete="new-password"
                            className="w-full px-4 py-2.5 text-sm bg-white border-[2.5px] border-[#111827] rounded-2xl text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#2F5BEA] focus:ring-4 focus:ring-[#2F5BEA]/20 transition-all font-sans font-medium min-h-[50px]"
                          />
                        </div>

                        {/* Approval Policy Note (Yellow Sticky Note with Pin/Tape) */}
                        <div className="relative mt-2">
                          <div 
                            className="bg-[#FFF6BF] border-[2px] border-[#111827] rounded-xl p-3.5 text-xs text-[#111827] -rotate-1 shadow-[2px_2px_0px_#111827] space-y-1 relative"
                          >
                            {/* Tape Sticker on top */}
                            <div 
                              className="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3.5 bg-[#FFD93D]/90 border border-[#111827]/40 rotate-1 shadow-2xs pointer-events-none" 
                              aria-hidden="true"
                            />

                            <span className="font-display font-extrabold text-[#111827] flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-white border border-[#111827] flex items-center justify-center">
                                <Clock className="w-3 h-3 text-[#111827] stroke-[2.5]" />
                              </div>
                              <span>Approval Policy</span>
                            </span>
                            
                            <p className="font-sans text-[11px] text-slate-800 leading-relaxed pt-0.5">
                              Your profile will be queued for Admin approval upon submission. You will be able to log in as soon as the Admin approves your account.
                            </p>
                          </div>
                        </div>

                        {/* Submit */}
                        <button
                          type="submit"
                          disabled={regLoading}
                          className={`w-full bg-[#2F5BEA] hover:bg-[#254acc] text-white font-display font-extrabold text-sm sm:text-base py-3.5 px-6 rounded-2xl border-[3px] border-[#111827] shadow-[4px_4px_0px_#111827] transition-all cursor-pointer min-h-[50px] flex items-center justify-center gap-2.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0px_#111827] mt-3 ${
                            regLoading 
                              ? 'bg-slate-200 text-slate-400 border-[2px] border-dashed border-slate-400 cursor-not-allowed shadow-none' 
                              : ''
                          }`}
                        >
                          {regLoading ? (
                            <>
                              <svg className="w-5 h-5 animate-spin text-[#111827]" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                              </svg>
                              <span className="text-[#111827] font-display font-bold">Submitting Registration...</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-4 h-4 text-white stroke-[2.5]" />
                              <span>Submit Account for Approval</span>
                            </>
                          )}
                        </button>

                        <div className="text-center pt-1">
                          <button
                            type="button"
                            onClick={() => setAuthMode('login')}
                            className="text-xs text-slate-600 hover:text-[#111827] cursor-pointer py-1 min-h-[44px] inline-flex items-center font-medium"
                          >
                            Already have an account?{' '}
                            <span className="text-[#2F5BEA] font-bold underline decoration-2 decoration-[#2F5BEA]/40 hover:decoration-[#2F5BEA] ml-1">
                              Sign in
                            </span>
                          </button>
                        </div>

                      </form>
                    </>
                  )}
                </>
              )}

              {/* Security Assurance Badges (Mint and Lavender Sticker Pills) */}
              <div className="pt-4 border-t-[2px] border-dashed border-[#111827]/15 flex items-center justify-center sm:justify-between flex-wrap gap-2 text-[11px] font-sans font-bold">
                <span className="bg-[#D8F3E6] text-[#1E7048] border-[1.5px] border-[#111827] shadow-[2px_2px_0px_#111827] rounded-full px-3 py-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>256-Bit SSL Encrypted</span>
                </span>
                
                <span className="bg-[#C9B8FF] text-[#3B3556] border-[1.5px] border-[#111827] shadow-[2px_2px_0px_#111827] rounded-full px-3 py-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Cloud Database Synced</span>
                </span>
              </div>

            </div>
          </motion.div>
        </div>
      </main>

      {/* ======================================================== */}
      {/* 3. FOOTER                                                */}
      {/* ======================================================== */}
      <footer className="bg-[#FFFBF0] border-t-[2px] border-dashed border-[#111827]/30 py-4 text-center px-4 space-y-1.5 relative z-20">
        <p className="text-[11px] text-slate-700 font-sans font-medium break-words">
          Descriptive Examination Terminal • Developer Contact:{' '}
          <a href="mailto:worksoheb@gmail.com" className="text-[#111827] font-bold underline hover:text-[#2F5BEA]">
            worksoheb@gmail.com
          </a>
        </p>
        
        <p className="text-xs sm:text-[13px] text-slate-800 font-display flex items-center justify-center gap-1.5 flex-wrap">
          <span>lets crack it together</span>
          <a 
            href="https://telegram.dog/precious_sou1" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-[#2F5BEA] font-extrabold underline hover:text-[#1e3fa8]"
          >
            @Aksofnight
          </a>
          <span className="text-[#FF6B6B] inline-block font-sans">♥</span>
        </p>
      </footer>

    </div>
  );
}
