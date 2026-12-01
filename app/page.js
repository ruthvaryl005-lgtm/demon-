// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // ROOT REDIRECT PAGE                            ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect directly to chat workspace
    router.push('/chat');
  }, [router]);

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#070707',
      color: '#e0e0e0',
      flexDirection: 'column',
      gap: '16px'
    }}>
      <div style={{
        fontSize: '36px',
        fontWeight: 'bold',
        color: '#ff2e63',
        animation: 'pulse 2s ease-in-out infinite'
      }}>
        👺 Nappier AI
      </div>
      <div style={{ fontSize: '14px', color: '#888' }}>
        Initializing secure terminal...
      </div>
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
