// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // API Client & Network Transport Utility          ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { createClient } from '@supabase/supabase-js';

class APIClient {
  constructor() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    this.supabase =
      supabaseUrl && supabaseAnonKey
        ? createClient(supabaseUrl, supabaseAnonKey, {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
            },
          })
        : null;
  }

  async getToken() {
    if (!this.supabase) {
      throw new Error('Supabase is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
    }

    const {
      data: { session },
      error,
    } = await this.supabase.auth.getSession();

    if (error) {
      throw error;
    }

    if (!session?.access_token) {
      throw new Error('No authenticated agent session');
    }

    return session.access_token;
  }

  async chat(messages, options = {}) {
    try {
      const token = await this.getToken();

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages,
          max_tokens: options.maxTokens || 4000,
          temperature: options.temperature || 0.85,
        }),
      });

      if (response.status === 401) {
        const { error } = await this.supabase.auth.refreshSession();
        if (error) throw error;
        return this.chat(messages, options);
      }

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Demon AI request failed');
      }

      return response;
    } catch (error) {
      console.error('API Client Error:', error);
      throw error;
    }
  }

  async chatStream(messages, onChunk, onComplete, onError, options = {}) {
    try {
      const token = await this.getToken();

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages,
          max_tokens: options.maxTokens || 4000,
          temperature: options.temperature || 0.85,
        }),
      });

      if (response.status === 401) {
        const { error } = await this.supabase.auth.refreshSession();
        if (error) throw error;
        return this.chatStream(messages, onChunk, onComplete, onError, options);
      }

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Demon AI request failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed && trimmed !== 'data: [DONE]' && trimmed.startsWith('data: ')) {
            try {
              const data = JSON.parse(trimmed.slice(6));
              if (data.content) {
                onChunk(data.content);
              }
            } catch (e) {
              console.error('Stream parse error:', e);
            }
          }
        }
      }

      onComplete();
    } catch (error) {
      console.error('Stream error:', error);
      onError(error);
    }
  }
}

export const apiClient = new APIClient();
