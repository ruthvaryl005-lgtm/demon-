// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Rate Limiting & Protection Module             ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const rateLimitMap = new Map();

export function checkRateLimit(userId, limit = 10, windowMs = 60000) {
  const now = Date.now();
  const key = `${userId}`;
  
  if (!rateLimitMap.has(key)) {
    rateLimitMap.set(key, {
      count: 0,
      resetTime: now + windowMs
    });
  }

  const userLimit = rateLimitMap.get(key);

  // Reset if window has passed
  if (now > userLimit.resetTime) {
    userLimit.count = 0;
    userLimit.resetTime = now + windowMs;
  }

  // Check if limit exceeded
  if (userLimit.count >= limit) {
    const timeLeft = Math.ceil((userLimit.resetTime - now) / 1000);
    return {
      allowed: false,
      timeLeft,
      limit
    };
  }

  // Increment count
  userLimit.count++;
  return {
    allowed: true,
    remaining: limit - userLimit.count,
    limit
  };
}

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 300000);
