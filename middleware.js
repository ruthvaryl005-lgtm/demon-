// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Open-Access Routing Middleware                  ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { NextResponse } from 'next/server'

export function middleware(request) {
  // Allow all requests without any authentication checks
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
}
