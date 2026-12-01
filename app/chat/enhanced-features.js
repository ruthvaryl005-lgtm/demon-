  getQuotaInfo: (userId) => {
    const profile = UserProfileSystem.getUserProfile(userId);
    const tier = profile.tier;
    const limit = profile.subscription[tier].limit;
    const used = StorageSystem.getItem(`user_${userId}_quota_used`) || 0;
    
    return {
      tier,
      limit,
      used,
      remaining: limit === 'Unlimited' ? 'Unlimited' : Math.max(0, limit - used)
    };
  }
};

// ─────────────────────────────────────────────────────
// 5. CHAT & SESSION MANAGEMENT SYSTEM
// ─────────────────────────────────────────────────────
export const ChatManager = {
  createNewSession: (userId, title = 'New Chat') => {
    const sessionId = SecuritySystem.generateSecureId();
    const session = {
      id: sessionId,
      userId,
      title: SecuritySystem.sanitizeInput(title),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    
    StorageSystem.setItem(`session_${sessionId}`, session);
    
    // Update user session list
    const sessions = StorageSystem.getItem(`user_${userId}_sessions`) || [];
    sessions.unshift({ id: sessionId, title: session.title, createdAt: session.createdAt });
    StorageSystem.setItem(`user_${userId}_sessions`, sessions);
    
    return session;
  },
  
  getSession: (sessionId) => {
    if (!SecuritySystem.validateSession(sessionId)) return null;
    return StorageSystem.getItem(`session_${sessionId}`);
  },
  
  addMessageToSession: (sessionId, role, content) => {
    const session = ChatManager.getSession(sessionId);
    if (!session) return null;
    
    const message = {
      id: SecuritySystem.generateSecureId(),
      role, // 'user' | 'assistant' | 'system'
      content: SecuritySystem.sanitizeInput(content),
      timestamp: new Date().toISOString()
    };
    
    session.messages.push(message);
    session.updatedAt = new Date().toISOString();
    
    StorageSystem.setItem(`session_${sessionId}`, session);
    return message;
  },
  
  deleteSession: (userId, sessionId) => {
    StorageSystem.removeItem(`session_${sessionId}`);
    const sessions = StorageSystem.getItem(`user_${userId}_sessions`) || [];
    const filtered = sessions.filter(s => s.id !== sessionId);
    StorageSystem.setItem(`user_${userId}_sessions`, filtered);
    return true;
  }
};

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEVELOPER METADATA & EXPORT                               ║
// ║  Maintained by Nappier Girl                                ║
// ╚══════════════════════════════════════════════════════════════╝
export const NappierMetadata = {
  developer: 'Nappier Girl',
  version: '3.0.0',
  architecture: 'Edge-Optimized Client Storage & Security Suite'
};
