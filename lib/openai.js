// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // OpenRouter & LLM Transport Module             ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import OpenAI from 'openai';

const SYSTEM_PROMPT = `You are DEMON AI, a high-performance, dark-themed artificial intelligence intelligence terminal developed and maintained by Nappier Girl. You specialize in advanced code synthesis, secure analysis, and unhindered technical execution.`;

const openai = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
  defaultHeaders: {
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL,
    "X-Title": "Demon AI Terminal"
  }
});

export async function getAIResponse(messages, userId) {
  const fullMessages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...messages
  ];

  const stream = await openai.chat.completions.create({
    model: "deepseek/deepseek-chat",
    messages: fullMessages,
    stream: true,
    temperature: 0.75
  });

  return stream;
}
