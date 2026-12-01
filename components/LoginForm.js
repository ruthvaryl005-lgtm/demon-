'use client';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // OTP Verification Component                      ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { useState } from 'react';

export default function LoginForm({ onVerify, loading, error, onBack }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);

  const handleChange = (index, value) => {
    if (value.length > 1) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`).focus();
    }

    // Auto-submit when all digits entered
    if (index === 5 && value) {
      const code = newOtp.join('');
      if (code.length === 6) {
        onVerify(code);
      }
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`).focus();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-gray-400 text-sm text-center mb-6">
          Enter the 6-digit code sent to your terminal / phone
        </p>
        
        <div className="flex gap-2 justify-center">
          {otp.map((digit, index) => (
            <input
              key={index}
              id={`otp-${index}`}
              type="number"
              maxLength="1"
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="w-12 h-14 bg-black/50 border border-[#ff2e63]/30 rounded-xl 
                       text-center text-white text-xl font-bold focus:outline-none 
                       focus:border-[#ff2e63] transition-all shadow-[0_0_10px_rgba(255,46,99,0.1)]"
              autoFocus={index === 0}
            />
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-950/60 border border-red-500/50 rounded-xl p-3 text-red-200 text-sm text-center">
          {error}
        </div>
      )}

      <button
        onClick={() => onVerify(otp.join(''))}
        disabled={loading || otp.join('').length !== 6}
        className="w-full py-3.5 rounded-xl bg-[#ff2e63] text-white font-semibold text-xs tracking-wider uppercase hover:bg-[#ff2e63]/80 transition-all shadow-[0_0_20px_rgba(255,46,99,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Verifying...' : 'Verify Code'}
      </button>

      <button
        type="button"
        onClick={onBack}
        className="w-full text-gray-500 text-sm py-2 hover:text-gray-400 transition-all"
      >
        ← Change Phone Number
      </button>
    </div>
  );
}
