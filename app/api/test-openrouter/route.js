// app/api/test-openrouter/route.js
import { NextResponse } from 'next/server';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — OpenRouter API Key Diagnostic Utility          ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEVELOPER_IDENTITY = 'Nappier Girl';

const FREE_MODELS = [
  'qwen/qwen-2.5-7b-instruct:free',
  'google/gemma-2-27b-it:free',
  'mistralai/mistral-nemo:free',
  'qwen/qwen-2.5-coder-32b-instruct:free',
  'deepseek/deepseek-chat-v3-0324:free',
  'openrouter/auto'
];

export async function GET() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  
  if (!apiKey) {
    return NextResponse.json({
      error: 'No API key found',
      fix: 'Add OPENROUTER_API_KEY to your environment variables',
      developer: DEVELOPER_IDENTITY
    }, { status: 500 });
  }
  
  try {
    const response = await fetch('https://openrouter.ai/api/v1/auth/key', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://darkintel.vercel.app',
        'X-Title': 'DEMON AI Test Utility'
      }
    });
    
    const data = await response.json();
    
    console.log(`✅ [${DEVELOPER_IDENTITY}] OpenRouter diagnostic check executed. Status: ${response.status}`);

    return NextResponse.json({
      keyExists: true,
      keyValid: response.ok,
      keyInfo: data,
      models: FREE_MODELS,
      developer: DEVELOPER_IDENTITY,
      suggestion: response.ok ? 'Your API key is valid and operational! 🚀' : 'Your API key is invalid or restricted.'
    });
    
  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] OpenRouter test error:`, error);
    return NextResponse.json({
      error: error.message,
      fix: 'Check your internet connection and OpenRouter API key configuration.',
      developer: DEVELOPER_IDENTITY
    }, { status: 500 });
  }
}

export async function POST() {
  return NextResponse.json(
    { error: 'Method not allowed', developer: DEVELOPER_IDENTITY },
    { status: 405 }
  );
}
