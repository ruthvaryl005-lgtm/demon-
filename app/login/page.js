'use client';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // SECURE AUTHENTICATION TERMINAL                ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { useState, useEffect, useRef, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Supabase environment variables are missing!');
}

const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');

const APP_NAME = 'DEMON AI';
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 30;
const SESSION_DURATION = 7;
const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'nappierai@gmail.com';

const setAuthCookies = (email, role, name, userId, rememberMe = false) => {
  const expiryDays = rememberMe ? SESSION_DURATION : 1;
  const sessionToken = `bearer_${Date.now()}_${Math.random().toString(36).substring(2, 16)}`;
  
  const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const cookieOptions = `path=/; max-age=${expiryDays * 86400}; SameSite=Lax${secureFlag}`;

  document.cookie = `nappier_session_token=${sessionToken}; ${cookieOptions}`;
  document.cookie = `nappier_user_email=${encodeURIComponent(email)}; ${cookieOptions}`;
  document.cookie = `nappier_user_role=${role}; ${cookieOptions}`;
  document.cookie = `nappier_user_name=${encodeURIComponent(name)}; ${cookieOptions}`;
  document.cookie = `nappier_user_id=${userId}; ${cookieOptions}`;
  
  localStorage.setItem('nappier_user_email', email);
  localStorage.setItem('nappier_user_role', role);
  localStorage.setItem('nappier_user_name', name);
  localStorage.setItem('nappier_user_id', userId);
  
  if (rememberMe) {
    localStorage.setItem('nappier_remembered_email', email);
    localStorage.setItem('nappier_remember_me', 'true');
  } else {
    localStorage.removeItem('nappier_remembered_email');
    localStorage.removeItem('nappier_remember_me');
  }
  
  localStorage.setItem('nappier_session_active', 'true');
  localStorage.setItem('nappier_session_start', Date.now().toString());
};

const getSessionData = () => {
  if (typeof window === 'undefined') return null;
  
  const email = localStorage.getItem('nappier_user_email');
  const role = localStorage.getItem('nappier_user_role');
  const name = localStorage.getItem('nappier_user_name');
  const userId = localStorage.getItem('nappier_user_id');
  const sessionActive = localStorage.getItem('nappier_session_active') === 'true';
  const sessionStart = parseInt(localStorage.getItem('nappier_session_start') || '0');
  
  if (sessionActive && sessionStart) {
    const daysSinceStart = (Date.now() - sessionStart) / (1000 * 60 * 60 * 24);
    if (daysSinceStart < SESSION_DURATION) {
      return { email, role, name, userId, isValid: true };
    }
  }
  return null;
};

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimer, setLockTimer] = useState(0);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [particles, setParticles] = useState([]);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [terminalLines, setTerminalLines] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const [glitchEffect, setGlitchEffect] = useState(false);
  const [isClient, setIsClient] = useState(false);

  const messagesEndRef = useRef(null);
  const accentColors = ['#ff2e63', '#58a6ff', '#3fb950', '#a371f7', '#d29922'];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!isClient) return;
    const particleCount = isMobile ? 20 : 40;
    const newParticles = Array.from({ length: particleCount }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * (isMobile ? 1.5 : 2.5) + 0.5,
      speedX: (Math.random() - 0.5) * 0.08,
      speedY: (Math.random() - 0.5) * 0.08,
      opacity: Math.random() * 0.4 + 0.1,
      color: accentColors[Math.floor(Math.random() * accentColors.length)],
    }));
    setParticles(newParticles);

    const particleInterval = setInterval(() => {
      setParticles(prev => prev.map(p => ({
        ...p,
        x: ((p.x + p.speedX + 100) % 100),
        y: ((p.y + p.speedY + 100) % 100),
      })));
    }, 60);

    return () => clearInterval(particleInterval);
  }, [isMobile, isClient]);

  useEffect(() => {
    if (!isClient) return;
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { 
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false 
      }));
    };
    updateTime();
    const timeInterval = setInterval(updateTime, 1000);
    return () => clearInterval(timeInterval);
  }, [isClient]);

  useEffect(() => {
    if (!isClient) return;
    const bootLines = [
      '> INITIALIZING SECURE PROTOCOL',
      '> ENCRYPTION LAYER: AES-256',
      '> CONNECTION ESTABLISHED',
      '> AWAITING CREDENTIALS...'
    ];
    bootLines.forEach((line, i) => {
      setTimeout(() => {
        setTerminalLines(prev => [...prev, line]);
        scrollToBottom();
      }, (i + 1) * 250);
    });
  }, [isClient]);

  useEffect(() => {
    if (!isClient) return;
    const handleCapsLock = (e) => {
      if (e.getModifierState) {
        setCapsLockOn(e.getModifierState('CapsLock'));
      }
    };
    window.addEventListener('keydown', handleCapsLock);
    window.addEventListener('keyup', handleCapsLock);
    return () => {
      window.removeEventListener('keydown', handleCapsLock);
      window.removeEventListener('keyup', handleCapsLock);
    };
  }, [isClient]);

  useEffect(() => {
    if (!isClient) return;
    const sessionData = getSessionData();
    if (sessionData?.isValid) {
      window.location.href = sessionData.role === 'admin' ? '/dashboard' : '/chat';
      return;
    }

    const rememberedEmail = localStorage.getItem('nappier_remembered_email');
    const rememberMeCheck = localStorage.getItem('nappier_remember_me') === 'true';
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(rememberMeCheck);
    }
  }, [isClient]);

  useEffect(() => {
    if (!password) {
      setPasswordStrength(0);
      return;
    }
    let strength = 0;
    if (password.length >= 8) strength += 25;
    if (password.match(/[A-Z]/)) strength += 25;
    if (password.match(/[0-9]/)) strength += 25;
    if (password.match(/[^A-Za-z0-9]/)) strength += 25;
    setPasswordStrength(strength);
  }, [password]);

  const triggerShake = () => {
    setShakeScreen(true);
    setGlitchEffect(true);
    setTimeout(() => {
      setShakeScreen(false);
      setGlitchEffect(false);
    }, 500);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isLocked) return;

    if (!email || !password) {
      setError('Please enter both email and password.');
      triggerShake();
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (authError) throw new Error(authError.message);
      if (!data?.user) throw new Error('Authentication failed - no user returned.');

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      const isAdminUser = email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() || profile?.is_king === true;
      const userRole = isAdminUser ? 'admin' : (profile?.is_premium ? 'premium' : 'user');
      const userName = profile?.username || email.split('@')[0];

      setAuthCookies(email.trim(), userRole, userName, data.user.id);

      router.push("/dashboard");
    } catch (error) {
      console.error("Login error:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
      <div className="max-w-md w-full bg-gray-800 p-8 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-6 text-center">Login</h2>
        {error && <div className="bg-red-500/20 text-red-400 p-3 rounded mb-4 text-sm">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 rounded font-medium transition disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

