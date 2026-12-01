'use client';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Chat Interface Component                      ║
// ║  Messages, Code Blocks, Tools, Streaming                   ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';

const TOOL_DEFS = {
  search: { name: 'Web Search', icon: '🔍', color: '#58a6ff', desc: 'Searching the web...' },
  code: { name: 'Code Execution', icon: '⚡', color: '#3fb950', desc: 'Running code...' },
  file: { name: 'File Reading', icon: '📄', color: '#d29922', desc: 'Reading file...' },
  image: { name: 'Image Generation', icon: '🎨', color: '#a371f7', desc: 'Generating image...' },
  data: { name: 'Data Analysis', icon: '📊', color: '#f78166', desc: 'Analyzing data...' },
  research: { name: 'Research', icon: '🔬', color: '#58a6ff', desc: 'Researching...' },
};

const CODE_EXTENSIONS = {
  javascript: 'js', js: 'js', python: 'py', py: 'py', html: 'html',
  css: 'css', php: 'php', sql: 'sql', bash: 'sh', sh: 'sh',
  json: 'json', typescript: 'ts', ts: 'ts', jsx: 'jsx', tsx: 'tsx',
  java: 'java', cpp: 'cpp', c: 'c', ruby: 'rb', go: 'go',
  rust: 'rs', swift: 'swift', kotlin: 'kt', markdown: 'md',
  yaml: 'yml', xml: 'xml', text: 'txt'
};

export default function ChatInterface({
  messages = [],
  loading = false,
  streamingContent = '',
  showStreaming = false,
  activeTools = [],
  onSend,
  onNewChat,
  onExport,
  onModelChange,
  selectedModel = 'deepseek/deepseek-chat',
  models = [],
  userName = 'User',
  isKing = false,
  fontSize = 15,
  onFontIncrease,
  onFontDecrease,
  theme = 'dark',
  accentColor = '#ff2e63',
  onThemeToggle,
  onSettingsOpen,
}) {
  const [input, setInput] = useState('');
  const [localLoading, setLocalLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [downloadedId, setDownloadedId] = useState(null);
  const [hoveredMessageId, setHoveredMessageId] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

  const inputRef = useRef(null);
  const textareaRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const emojis = useMemo(() => [
    '💀','🔥','⚡','💻','🔐','🎯','💰','🔑','📁','🌐',
    '🛡️','👾','🎮','📱','💾','🔒','📊','🗂️','⚙️','🔧',
    '💉','🧬','🔬','📡','🕶️','💎','🏴‍☠️','🦠','🎭','🧿'
  ], []);

  useEffect(() => {
    if (autoScroll && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, streamingContent, autoScroll]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const dist = container.scrollHeight - container.scrollTop - container.clientHeight;
      setShowScrollBtn(dist > 150);
      setAutoScroll(dist < 80);
    };
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 150) + 'px';
    }
  }, [input]);

  const extractCodeBlocks = useCallback((content) => {
    if (!content) return [];
    const regex = /```(\w+)?\n?([\s\S]*?)```/g;
    const blocks = [];
    let match;
    while ((match = regex.exec(content)) !== null) {
      blocks.push({
        language: match[1] || 'text',
        code: match[2].trim(),
        fullMatch: match[0],
        index: match.index,
        lines: match[2].trim().split('\n').length
      });
    }
    return blocks;
  }, []);

  const handleCopyCode = useCallback(async (code, id) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  }, []);

  const handleDownloadCode = useCallback((code, language, id) => {
    const ext = CODE_EXTENSIONS[language?.toLowerCase()] || 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demon-code-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadedId(id);
    setTimeout(() => setDownloadedId(null), 2000);
  }, []);

  const handleFileUpload = useCallback((e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const newFiles = files.map(f => ({
      id: Date.now() + Math.random().toString(36),
      name: f.name,
      size: f.size,
      type: f.type,
      url: URL.createObjectURL(f)
    }));
    setUploadedFiles(prev => [...prev, ...newFiles]);
    const names = newFiles.map(f => f.name).join(', ');
    setInput(prev => prev + (prev ? '\n' : '') + `[📎 ${names}]`);
  }, []);

  const removeFile = useCallback((id) => {
    setUploadedFiles(prev => {
      const file = prev.find(f => f.id === id);
      if (file?.url) URL.revokeObjectURL(file.url);
      return prev.filter(f => f.id !== id);
    });
  }, []);

  const formatFileSize = useCallback((bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }, []);

  const handleSendMessage = useCallback(async (e) => {
    if (e) e.preventDefault();
    if (!input.trim() || localLoading) return;

    const messageContent = input.trim();
    const files = uploadedFiles.length > 0 ? [...uploadedFiles] : [];

    setInput('');
    setUploadedFiles([]);
    setLocalLoading(true);

    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    files.forEach(f => { if (f.url) URL.revokeObjectURL(f.url); });

    if (onSend) {
      await onSend(messageContent, files);
    }

    setLocalLoading(false);
    inputRef.current?.focus();
  }, [input, localLoading, uploadedFiles, onSend]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  }, [handleSendMessage]);

  const scrollToBottom = useCallback(() => {
    setAutoScroll(true);
    setShowScrollBtn(false);
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, []);

  const renderMessageContent = useCallback((content, msgId) => {
    if (!content) return null;
    const blocks = extractCodeBlocks(content);

    if (!blocks.length) {
      return <div className="msg-plain-text">{content}</div>;
    }

    const parts = [];
    let lastIndex = 0;

    blocks.forEach((block, i) => {
      if (block.index > lastIndex) {
        parts.push(
          <div key={`txt-${msgId}-${i}`} className="msg-plain-text">
            {content.slice(lastIndex, block.index)}
          </div>
        );
      }

      const codeId = `${msgId}-code-${i}`;
      parts.push(
        <div key={`code-${msgId}-${i}`} className="code-block-wrapper">
          <div className="code-block-header">
            <div className="code-block-header-left">
              <span className="code-icon">📄</span>
              <span className="code-language">{block.language}</span>
              <span className="code-line-count">{block.lines} lines</span>
            </div>
            <div className="code-block-actions">
              <button
                onClick={() => handleCopyCode(block.code, codeId)}
                className={`code-action-btn ${copiedId === codeId ? 'active copied' : ''}`}
                title="Copy code"
              >
                <span>{copiedId === codeId ? 'Copied!' : 'Copy'}</span>
              </button>
              <button
                onClick={() => handleDownloadCode(block.code, block.language, codeId)}
                className={`code-action-btn ${downloadedId === codeId ? 'active downloaded' : ''}`}
                title="Download file"
              >
                <span>{downloadedId === codeId ? 'Saved!' : 'Download'}</span>
              </button>
            </div>
          </div>
          <pre className="code-block-pre">
            <code>{block.code}</code>
          </pre>
        </div>
      );

      lastIndex = block.index + block.fullMatch.length;
    });

    if (lastIndex < content.length) {
      parts.push(
        <div key={`txt-${msgId}-end`} className="msg-plain-text">
          {content.slice(lastIndex)}
        </div>
      );
    }

    return <div className="msg-content-wrapper">{parts}</div>;
  }, [extractCodeBlocks, handleCopyCode, handleDownloadCode, copiedId, downloadedId]);

  return (
    <div className={`chat-layout ${theme}`}>
      <header className="chat-header">
        <div className="header-left">
          <div className="header-logo-icon">👺</div>
          <div>
            <h1 className="header-title">DEMON AI</h1>
            <p className="header-subtitle">Nappier Intelligence Terminal</p>
          </div>
        </div>
        <div className="header-right">
          <button onClick={onNewChat} className="header-action-btn" title="New Chat">
            <span>➕</span> New Chat
          </button>
          <button onClick={onExport} className="header-action-btn" title="Export Chat">
            <span>📥</span> Export
          </button>
          <button onClick={onSettingsOpen} className="header-action-btn icon-only" title="Settings">
            <span>⚙️</span>
          </button>
        </div>
      </header>

      <div ref={m
