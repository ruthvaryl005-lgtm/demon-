'use client';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Firebase Analytics Initializer                  ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { useEffect } from 'react';
import { getFirebaseAnalytics } from '@/lib/firebase';

export default function FirebaseAnalytics() {
  useEffect(() => {
    getFirebaseAnalytics().catch((error) => {
      console.warn('Demon AI Analytics telemetry could not be initialized:', error);
    });
  }, []);

  return null;
}
