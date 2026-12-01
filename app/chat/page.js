// ─────────────────────────────────────────────────────
// 4. UTILITIES (CONTINUED)
// ─────────────────────────────────────────────────────

function sanitizeInput(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>]/g, '')
    .replace(/[&]/g, '&amp;')
    .replace(/["]/g, '&quot;')
    .slice(0, 50000)
    .trim();
}

function generateSecureId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// ╔══════════════════════════════════════════════════════════════╗
// ║  LYCIFER INTERFACE UTILITIES & METADATA                      ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝
export const LyciferMetadata = {
  developer: 'Nappier Girl',
  version: '3.5.0',
  architecture: 'Edge-Ready React Chat System with Multiple Theme Engines'
};
