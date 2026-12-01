'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function PremiumModal({ onClose, userId, phone }) {
  const [step, setStep] = useState(1);
  const [premiumUsername, setPremiumUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, 'use client';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Premium Access & Upgrade Modal                  ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function PremiumModal({ onClose, userId, phone }) {
  const [step, setStep] = useState(1);
  const [premiumUsername, setPremiumUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  const handleRequestPremium = async () => {
    if (!premiumUsername.trim()) {
      setMessage('Please enter a username');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const { error } = await supabase
        .from('premium_requests')
        .insert({
          user_id: userId,
          phone: phone,
          requested_username: premiumUsername.trim(),
          status: 'pending'
        });

      if (error) throw error;

      setMessage('Request sent! Admin will review and approve via email. Check back soon.');
      setMessageType('success');
      
      setTimeout(() => {
        onClose();
      }, 3000);

    } catch (error) {
      setMessage('Failed to send request. Try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-mono">
      <div className="bg-[#0f0f11] border border-[#ff2e63]/30 rounded-2xl p-6 max-w-sm w-full max-h-[90vh] overflow-y-auto shadow-[0_0_30px_rgba(0,0,0,0.8)]">
        
        {step === 1 ? (
          <>
            <div className="text-center mb-6">
              <div className="text-5xl mb-4">👑</div>
              <h2 className="text-2xl font-bold text-yellow-400">DEMON PREMIUM</h2>
              <p className="text-gray-400 mt-2 text-sm">
                Unlimited AI access with Nappier Intelligence
              </p>
            </div>

            {/* Features */}
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Unlimited questions forever</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Premium operator handle</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Encrypted chat history</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Priority edge-node responses</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Zero rate-limiting</span>
              </div>
            </div>

            {/* Pricing */}
            <div className="bg-gradient-to-r from-[#ff2e63]/20 to-amber-500/20 border border-[#ff2e63]/30 rounded-xl p-4 mb-6">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-white">Lifetime License</p>
                  <p className="text-xs text-gray-400">One-time payment</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-[#ff2e63]">KSH 500</p>
                  <p className="text-xs text-gray-500">≈ $3.50</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
'use client';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Premium Access & Upgrade Modal                  ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function PremiumModal({ onClose, userId, phone }) {
  const [step, setStep] = useState(1);
  const [premiumUsername, setPremiumUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  const handleRequestPremium = async () => {
    if (!premiumUsername.trim()) {
      setMessage('Please enter a username');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const { error } = await supabase
        .from('premium_requests')
        .insert({
          user_id: userId,
          phone: phone,
          requested_username: premiumUsername.trim(),
          status: 'pending'
        });

      if (error) throw error;

      setMessage('Request sent! Admin will review and approve via email. Check back soon.');
      setMessageType('success');
      
      setTimeout(() => {
        onClose();
      }, 3000);

    } catch (error) {
      setMessage('Failed to send request. Try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-mono">
      <div className="bg-[#0f0f11] border border-[#ff2e63]/30 rounded-2xl p-6 max-w-sm w-full max-h-[90vh] overflow-y-auto shadow-[0_0_30px_rgba(0,0,0,0.8)]">
        
        {step === 1 ? (
          <>
            <div className="text-center mb-6">
              <div className="text-5xl mb-4">👑</div>
              <h2 className="text-2xl font-bold text-yellow-400">DEMON PREMIUM</h2>
              <p className="text-gray-400 mt-2 text-sm">
                Unlimited AI access with Nappier Intelligence
              </p>
            </div>

            {/* Features */}
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Unlimited questions forever</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Premium operator handle</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Encrypted chat history</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Priority edge-node responses</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#ff2e63]">✓</span>
                <span className="text-gray-300">Zero rate-limiting</span>
              </div>
            </div>

            {/* Pricing */}
            <div className="bg-gradient-to-r from-[#ff2e63]/20 to-amber-500/20 border border-[#ff2e63]/30 rounded-xl p-4 mb-6">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-white">Lifetime License</p>
                  <p className="text-xs text-gray-400">One-time payment</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-[#ff2e63]">KSH 500</p>
                  <p className="text-xs text-gray-500">≈ $3.50</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full bg-[#ff2e63] text-white rounded-xl py-4 font-bold text-sm tracking-wider uppercase hover:bg-[#ff2e63]/80 transition-all shadow-[0_0_20px_rgba(255,46,99,0.3)]"
              >
                Get Premium Access
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full text-gray-500 py-2 text-xs hover:text-gray-400 transition-all"
              >
                Maybe Later
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">📧</div>
              <h3 className="text-xl font-bold text-white">Request Authorization</h3>
              <p className="text-gray-400 text-xs mt-2">
                Choose a handle. Admin will approve via nappierbug@gmail.com
              </p>
            </div>

            {/* Username Input */}
            <div className="mb-4">
              <label className="text-gray-400 text-xs mb-2 block">
                Choose Premium Alias
              </label>
              <input
                type="text"
                value={premiumUsername}
                onChange={(e) => setPremiumUsername(e.target.value)}
                placeholder="e.g. lycifer"
                className="w-full bg-black/50 border border-[#ff2e63]/30 rounded-xl px-4 py-3 
                         text-white placeholder-gray-600 focus:outline-none focus:border-[#ff2e63]
                         text-base"
                autoFocus
              />
              <p className="text-gray-600 text-xs mt-1">
                Your designated operator identifier
              </p>
            </div>

            {/* Payment Info */}
            <div className="bg-black/50 rounded-xl p-4 mb-4 text-xs">
              <p className="text-gray-400 mb-3 font-semibold">Payment Instructions:</p>
              
              <div className="bg-gray-900 border border-white/5 rounded-lg p-3 mb-2">
                <p className="text-gray-400">1. Send KSH 500 via M-Pesa</p>
                <p className="text-[#ff2e63] mt-1 font-bold">Till: 1234567 (Nappier AI)</p>
              </div>
              
              <div className="bg-gray-900 border border-white/5 rounded-lg p-3 mb-2">
                <p className="text-gray-400">2. Email confirmation to:</p>
                <p className="text-[#ff2e63] mt-1 font-bold">nappierbug@gmail.com</p>
                <p className="text-gray-500 mt-1">Include M-Pesa code + chosen handle</p>
              </div>
              
              <div className="bg-gray-900 border border-white/5 rounded-lg p-3">
                <p className="text-gray-400">3. Await activation</p>
                <p className="text-gray-500 mt-1">Processed within 1-24 hours</p>
              </div>
            </div>

            {/* Message */}
            {message && (
              <div className={`rounded-xl p-3 mb-4 text-xs text-center ${
                messageType === 'success' 
                  ? 'bg-emerald-950/60 border border-emerald-500/50 text-emerald-200'
                  : 'bg-red-950/60 border border-red-500/50 text-red-200'
              }`}>
                {message}
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleRequestPremium}
                disabled={loading || !premiumUsername.trim()}
                className="w-full bg-[#ff2e63] text-white rounded-xl py-3.5 font-bold text-xs tracking-wider uppercase hover:bg-[#ff2e63]/80 transition-all shadow-[0_0_20px_rgba(255,46,99,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Transmitting Request...' : 'Submit Request'}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-gray-500 py-2 text-xs hover:text-gray-400 transition-all"
              >
                ← Back
              </button>
            </div>
          </>
        )}

        <div className="text-center text-gray-600 text-[10px] mt-6 space-y-0.5">
          <p>DEMON AI // Contact: nappierbug@gmail.com</p>
          <p className="text-[#ff2e63]">Developed & Maintained by Nappier Girl</p>
        </div>
      </div>
    </div>
  );
}
