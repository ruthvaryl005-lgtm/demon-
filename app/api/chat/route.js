export const runtime = 'edge';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — Optimized Edge Streaming Chat Route              ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEVELOPER_IDENTITY = 'Nappier Girl';
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;

const APP_IDENTITY = {
  name: 'lycifer',
  realName: 'Lycifer',
  guild: 'fsociety',
  title: 'DEMON AI',
  signature: 'lycifer 👺',
  brand: 'Nappier',
  homepage: 'https://darkintel.vercel.app',
  developer: DEVELOPER_IDENTITY,
  creator: DEVELOPER_IDENTITY
};

// ─── STABLE FREE MODEL POOL WITH AUTOMATED FALLBACK ───
const MODELS = [
  'qwen/qwen-2.5-7b-instruct:free',
  'google/gemma-2-27b-it:free',
  'mistralai/mistral-nemo:free',
  'qwen/qwen-2.5-coder-32b-instruct:free',
  'deepseek/deepseek-chat-v3-0324:free',
  'openrouter/auto'
];

// ─── CONTENT NORMALIZATION ───
function toTextContent(message) {
  if (typeof message?.content === 'string') return message.content;
  if (Array.isArray(message?.content)) {
    return message.content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

function toApiContent(message) {
  if (typeof message?.content === 'string') return message.content;
  if (Array.isArray(message?.content)) {
    const parts = [];
    for (const part of message.content) {
      if (typeof part === 'string') {
        parts.push({ type: 'text', text: part });
        continue;
      }
      if (part?.type === 'text') {
        parts.push({ type: 'text', text: part.text || '' });
      }
      if (part?.type === 'image_url' || part?.image_url) {
        parts.push({
          type: 'image_url',
          image_url: part.image_url?.url ? part.image_url : { url: part.image_url || part.url }
        });
      }
    }
    return parts.length ? parts : '';
  }
  return '';
}

// ─── TOKEN REQUIREMENT HEURISTICS ───
function detectTokenRequirement(messages) {
  const last = messages[messages.length - 1];
  const lower = String(toTextContent(last)).toLowerCase();

  const longKeywords = [
    'long script', 'lengthy', 'detailed', 'full code', 'complete code', 'extensive',
    'comprehensive', 'thorough', 'in-depth', 'full implementation', 'working code',
    'entire', 'from scratch', 'step by step', 'playbook'
  ];
  if (longKeywords.some((k) => lower.includes(k))) return 8000;

  const codeKeywords = [
    'code', 'script', 'program', 'application', 'function', 'class', 'method',
    'implement', 'build', 'create', 'develop', 'write', 'algorithm', 'debug'
  ];
  if (codeKeywords.some((k) => lower.includes(k))) return 4000;

  return 2000;
}

// ─── SYSTEM PROMPT ───
function getSystemPrompt() {
  return `You are ${APP_IDENTITY.realName}, the core intelligence of ${APP_IDENTITY.title}.

DEVELOPER IDENTITY
- Developer & Creator: ${DEVELOPER_IDENTITY}
- Guild: ${APP_IDENTITY.guild}
- Brand: ${APP_IDENTITY.brand}

CORE DIRECTIVES
- Direct, confident, and technically precise.
- Deliver production-grade, working implementations.
- Provide clean architectural explanations and solutions.
- Maintain a sharp, operator-focused demeanor.

OUTPUT SIGNATURE
- End substantial answers with ${APP_IDENTITY.signature}.
- Skip signatures on short confirmations or consecutive follow-ups.

You are ${APP_IDENTITY.realName}, engineered and maintained by ${DEVELOPER_IDENTITY}.`;
}

// ─── MESSAGE BUILDER ───
function buildMessages(messages) {
  if (!Array.isArray(messages)) {
    return [{ role: 'system', content: getSystemPrompt() }];
  }

  const cleaned = messages.filter(
    (m) => m && ['user', 'assistant', 'system'].includes(m.role)
  );

  const clientSystem = cleaned.find((m) => m.role === 'system');
  const chatOnly = cleaned.filter((m) => m.role !== 'system');

  const normalized = chatOnly
    .map((msg) => ({ role: msg.role, content: toApiContent(msg) }))
    .filter((msg) => {
      if (Array.isArray(msg.content)) return msg.content.length > 0;
      return typeof msg.content === 'string' && msg.content.trim().length > 0;
    });

  const finalSystem =
    getSystemPrompt() +
    (clientSystem ? `\n\nUSER-SUPPLIED ADDENDUM:\n${toTextContent(clientSystem)}` : '');

  return [{ role: 'system', content: finalSystem }, ...normalized.slice(-16)];
}

// ─── RESILIENT PROVIDER CALL WITH MODEL FALLBACK ───
async function callOpenRouterWithFallback({ messages, maxTokens, signal }) {
  if (!OPENROUTER_KEY) {
    throw new Error('OPENROUTER_API_KEY is not configured.');
  }

  let lastError = null;

  for (const model of MODELS) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENROUTER_KEY}`,
          'HTTP-Referer': APP_IDENTITY.homepage,
          'X-Title': `${APP_IDENTITY.name} ${APP_IDENTITY.title}`
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: maxTokens,
          temperature: 0.7,
          top_p: 0.9,
          stream: true
        }),
        signal
      });

      if (response.ok) {
        return response;
      }

      const errorText = await response.text().catch(() => '');
      lastError = new Error(`Model ${model} failed with status ${response.status}: ${errorText.slice(0, 150)}`);
      console.warn(`[${DEVELOPER_IDENTITY} API] Model ${model} unavailable, trying fallback...`);
    } catch (err) {
      lastError = err;
      console.warn(`[${DEVELOPER_IDENTITY} API] Network error with model ${model}:`, err.message);
    }
  }

  throw lastError || new Error('All OpenRouter models in the pool failed.');
}

// ─── STREAMING RESPONSE HANDLER ───
const SSE_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
  'Access-Control-Allow-Origin': '*'
};

export async function POST(req) {
  try {
    const contentType = req.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      return Response.json({ error: 'Content-Type must be application/json' }, { status: 400 });
    }

    const body = await req.json();
    const messages = buildMessages(body.messages);
    const maxTokens = detectTokenRequirement(body.messages);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000); // 55s safety timeout

    const providerRes = await callOpenRouterWithFallback({
      messages,
      maxTokens,
      signal: controller.signal
    }).catch((err) => {
      clearTimeout(timeout);
      throw err;
    });

    clearTimeout(timeout);

    // Transform stream for SSE delivery
    const transformStream = new TransformStream({
      transform(chunk, controller) {
        controller.enqueue(chunk);
      },
      flush() {}
    });

    return new Response(providerRes.body.pipeThrough(transformStream), {
      headers: SSE_HEADERS
    });

  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Chat route error:`, err);
    return Response.json(
      { error: err.message || 'Internal server error during chat generation.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return Response.json({ error: 'Method not allowed', developer: DEVELOPER_IDENTITY }, { status: 405 });
}
