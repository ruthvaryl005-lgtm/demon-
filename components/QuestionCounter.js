'use client';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Question Counter & Status Component             ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

export default function QuestionCounter({ remaining, isPremium }) {
  if (isPremium) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-[#ff2e63]/20 to-amber-500/20 border border-[#ff2e63]/30 rounded-full font-mono">
        <span className="text-yellow-400 text-xs">👑</span>
        <span className="text-[#ff2e63] text-xs font-bold tracking-wider">PREMIUM</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-black/50 border border-white/10 rounded-full font-mono">
      <span className="text-gray-300 text-xs">
        {remaining > 0 ? `📝 ${remaining} questions left` : '⚠️ Limit reached'}
      </span>
      {remaining <= 1 && (
        <span className="text-[#ff2e63] text-xs animate-pulse font-semibold">
          Upgrade for unlimited
        </span>
      )}
    </div>
  );
}
