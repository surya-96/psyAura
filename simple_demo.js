// Simple demo server for PsyAura new features - IMPROVED VERSION
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 4000;

// Middleware
// Allow localhost and LAN (e.g., http://192.168.x.x:3000) to access API during development
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const allowedOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ];
    const lanRegex = /^http:\/\/192\.168\.\d+\.\d+:3000$/;
    if (allowedOrigins.includes(origin) || lanRegex.test(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true
}));
app.use(express.json());

// Ollama API integration
async function callOllama(prompt, timeoutMs = 2500) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gemma:2b',
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 80,
          top_p: 0.9,
          repeat_penalty: 1.1
        }
      }),
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    return data.response || "I'm here to support you. How are you feeling today?";
  } catch (error) {
    console.log('Ollama API failed or timed out, using fallback:', error.message);
    return null; // Will trigger fallback responses
  }
}

// Sample motivational quotes
const quotes = [
  {
    quote: "The only way to do great work is to love what you do.",
    author: "Steve Jobs",
    category: "motivation"
  },
  {
    quote: "Life is what happens to you while you're busy making other plans.",
    author: "John Lennon",
    category: "life"
  },
  {
    quote: "The future belongs to those who believe in the beauty of their dreams.",
    author: "Eleanor Roosevelt",
    category: "dreams"
  },
  {
    quote: "It is during our darkest moments that we must focus to see the light.",
    author: "Aristotle",
    category: "hope"
  },
  {
    quote: "Believe you can and you're halfway there.",
    author: "Theodore Roosevelt",
    category: "confidence"
  }
];

// Sample mood data
const sampleMoodData = {
  timeline: [
    { date: '2024-10-01', emotion: 'joy', count: 3 },
    { date: '2024-10-02', emotion: 'neutral', count: 2 },
    { date: '2024-10-03', emotion: 'sadness', count: 1 },
    { date: '2024-10-04', emotion: 'anxiety', count: 2 },
    { date: '2024-10-05', emotion: 'joy', count: 4 },
    { date: '2024-10-06', emotion: 'neutral', count: 1 },
    { date: '2024-10-07', emotion: 'joy', count: 2 }
  ],
  distribution: [
    { emotion: 'joy', count: 9 },
    { emotion: 'neutral', count: 3 },
    { emotion: 'anxiety', count: 2 },
    { emotion: 'sadness', count: 1 }
  ]
};

// Simple file-based user persistence for demo
const USERS_FILE = path.join(__dirname, 'demo_users.json');

function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const raw = fs.readFileSync(USERS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}
  // default seed user
  return [
    {
      id: 'user123',
      email: 'demo@psyaura.com',
      name: 'Demo User',
      password: 'password'
    }
  ];
}

function saveUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save users:', e.message);
  }
}

let demoUsers = loadUsers();

// Conversation context storage (in-memory for demo)
const conversationContexts = {};
// Per-user current mood and simple mood history (in-memory for demo)
const userMoodState = {};
// Token -> user session map (in-memory for demo)
const sessions = new Map();
// Per-user journal entries (in-memory for demo)
const userJournals = new Map();

// Authentication endpoints
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const emailNorm = (email || '').trim().toLowerCase();
  const pwd = (password || '').trim();

  const user = demoUsers.find(u => (u.email || '').toLowerCase() === emailNorm && (u.password || '') === pwd);
  
  if (user) {
    const token = 'demo_token_' + Date.now();
    sessions.set(token, { id: user.id, email: user.email, name: user.name });
    res.json({ success: true, token, user: { id: user.id, email: user.email, name: user.name } });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }
});

app.post('/auth/register', (req, res) => {
  const { email, password, name } = req.body || {};
  const emailNorm = (email || '').trim().toLowerCase();
  if (!emailNorm || !password || !name) {
    return res.status(400).json({ success: false, message: 'Email, password, and name are required' });
  }
  const exists = demoUsers.some(u => (u.email || '').toLowerCase() === emailNorm);
  if (exists) {
    return res.status(400).json({ success: false, message: 'User with this email already exists' });
  }
  const newUser = {
    id: 'user' + Date.now(),
    email: emailNorm,
    name,
    password: String(password)
  };
  demoUsers.push(newUser);
  saveUsers(demoUsers);
  const token = 'demo_token_' + Date.now();
  sessions.set(token, { id: newUser.id, email: newUser.email, name: newUser.name });
  res.json({ success: true, token, user: { id: newUser.id, email: newUser.email, name: newUser.name } });
});

app.post('/auth/signup', (req, res) => {
  const { email, password, name, age, gender, stressTags, preferences } = req.body || {};
  
  // Basic validation
  if (!email || !password || !name) {
    return res.status(400).json({
      success: false,
      message: 'Email, password, and name are required'
    });
  }
  
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long'
    });
  }
  
  // Check if user already exists
  const emailNorm = String(email).trim().toLowerCase();
  const existingUser = demoUsers.find(u => (u.email || '').toLowerCase() === emailNorm);
  
  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: 'User with this email already exists'
    });
  }
  
  // Create new user (for demo, we'll add them to our in-memory array)
  const newUser = {
    id: 'user' + Date.now(),
    email: emailNorm,
    name,
    password: String(password),
    age: age || null,
    gender: gender || null,
    stress_tags: stressTags || [],
    preferences: preferences || {}
  };
  
  // Add to demo users array and persist
  demoUsers.push(newUser);
  saveUsers(demoUsers);
  
  console.log(`👤 New user registered: ${name} (${email})`);
  
  const token = 'demo_token_' + Date.now();
  sessions.set(token, { id: newUser.id, email: newUser.email, name: newUser.name });
  res.json({ success: true, token, user: { id: newUser.id, email: newUser.email, name: newUser.name } });
});

// Routes
app.get('/health', (req, res) => {
  res.json({ 
    ok: true, 
    service: 'psyaura-demo', 
    time: new Date().toISOString(),
    message: 'PsyAura demo server running!' 
  });
});

app.get('/daily_quote', (req, res) => {
  const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
  res.json(randomQuote);
});

app.get('/mood_history/:userId', (req, res) => {
  const { userId } = req.params;
  // If we have dynamic history for this user, return that; otherwise fallback to sample
  const state = userMoodState[userId];
  if (!state || !state.history) {
    return res.json({ user_id: userId, mood_history: sampleMoodData });
  }

  // Build distribution from history
  const distMap = {};
  state.history.forEach(h => { distMap[h.emotion] = (distMap[h.emotion] || 0) + 1; });
  const distribution = Object.keys(distMap).map(k => ({ emotion: k, count: distMap[k] }));
  
  res.json({
    user_id: userId,
    mood_history: {
      timeline: state.history,
      distribution
    }
  });
});

// IMPROVED CHAT ENDPOINT WITH OLLAMA INTEGRATION
app.post('/chat', async (req, res) => {
  const { message, persona = 'friendly', user_id = 'user123' } = req.body;
  
  // Get conversation context
  const context = getConversationContext(user_id, message);
  
  // Build persona-specific system prompt
  let systemPrompt = '';
  if (persona === 'friendly') {
    systemPrompt = `You are a normal, friendly person having a casual conversation. Talk naturally like you're texting a friend. Keep it simple, genuine, and relaxed. Don't be overly dramatic or use too many emojis. Just be real and helpful. If someone is sad, be understanding without making it a big deal. If they're happy, be happy for them casually. Keep responses short (1-3 sentences) and conversational, like how real people actually talk.`;
  } else if (persona === 'professional') {
    systemPrompt = `You are a helpful, understanding professional having a calm conversation. Speak clearly and supportively without being overly formal or dramatic. Offer practical advice when helpful. Keep responses concise and professional but approachable (2-3 sentences).`;
  } else if (persona === 'motivator') {
    systemPrompt = `You are a supportive friend who's positive but not over-the-top. Encourage them naturally without being too dramatic. Be realistic and helpful. Keep responses casual and motivating (2-3 sentences).`;
  } else {
    systemPrompt = `You are a normal, friendly person chatting with someone. Be genuine, helpful, and keep it natural. Don't be dramatic - just talk like a regular person would. Keep responses casual and conversational (1-3 sentences).`;
  }
  
  // Analyze the message content for emotion detection
  const lowerMessage = message.toLowerCase();
  let emotionCategory = 'default';
  let emotion = 'neutral';
  
  // Enhanced emotion detection
  if (lowerMessage.includes('sad') || lowerMessage.includes('down') || lowerMessage.includes('depressed') || lowerMessage.includes('blue') || lowerMessage.includes('crying') || lowerMessage.includes('upset')) {
    emotionCategory = 'sad';
    emotion = 'sadness';
  } else if (lowerMessage.includes('happy') || lowerMessage.includes('good') || lowerMessage.includes('great') || lowerMessage.includes('excited') || lowerMessage.includes('amazing') || lowerMessage.includes('awesome') || lowerMessage.includes('wonderful')) {
    emotionCategory = 'happy';
    emotion = 'joy';
  } else if (lowerMessage.includes('anxious') || lowerMessage.includes('worried') || lowerMessage.includes('nervous') || lowerMessage.includes('panic') || lowerMessage.includes('scared') || lowerMessage.includes('afraid')) {
    emotionCategory = 'anxious';
    emotion = 'anxiety';
  } else if (lowerMessage.includes('stressed') || lowerMessage.includes('overwhelmed') || lowerMessage.includes('pressure') || lowerMessage.includes('stress') || lowerMessage.includes('tired') || lowerMessage.includes('exhausted')) {
    emotionCategory = 'stressed';
    emotion = 'stress';
  } else if (lowerMessage.includes('lonely') || lowerMessage.includes('alone') || lowerMessage.includes('isolated') || lowerMessage.includes('empty') || lowerMessage.includes('disconnected')) {
    emotionCategory = 'lonely';
    emotion = 'loneliness';
  } else if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey') || lowerMessage.includes('greetings')) {
    emotionCategory = 'greeting';
    emotion = 'neutral';
  }

  // Build conversation context string
  let contextString = '';
  if (context && context.length > 0) {
    contextString = 'Recent conversation:\n';
    context.slice(-3).forEach(exchange => {
      contextString += `User: ${exchange.user_message}\nAI: ${exchange.ai_response}\n`;
    });
    contextString += '\n';
  }

  // Create the full prompt for Ollama
  const fullPrompt = `${systemPrompt}

${contextString}User: "${message}"

Respond naturally like a real person chatting. Don't be dramatic or use too many emojis. Just talk normally and be helpful. Keep it casual and conversational.`;

  // Try Ollama first
  let response = await callOllama(fullPrompt);
  
  // Fallback responses if Ollama fails
  if (!response) {
    const fallbackResponses = {
      friendly: {
        sad: [
          "That sounds really tough. I'm here if you want to talk about it. What's going on?",
          "Sorry to hear you're feeling down. Want to tell me what's bothering you?",
          "That must be hard. I'm listening if you want to share more."
        ],
        happy: [
          "That's great to hear! What's got you feeling good?",
          "Nice! I'm happy for you. What happened?",
          "That's awesome. Tell me more about what's going well."
        ],
        anxious: [
          "Anxiety can be rough. What's got you worried?",
          "I get that feeling. What's on your mind that's making you anxious?",
          "That sounds stressful. Want to talk through what's bothering you?"
        ],
        stressed: [
          "Stress is the worst. What's weighing on you?",
          "That sounds overwhelming. What's causing most of the stress?",
          "I hear you. Sometimes talking it out helps. What's going on?"
        ],
        lonely: [
          "Loneliness is hard. Is there something specific making you feel that way?",
          "I'm sorry you're feeling alone. Want to chat about it?",
          "That's a tough feeling. What do you think would help you feel more connected?"
        ],
        default: [
          "Thanks for sharing. What's on your mind?",
          "I'm listening. Tell me more.",
          "Got it. Anything else you want to talk about?"
        ]
      },
      professional: {
        sad: [
          "I understand you're going through a difficult time. What's on your mind?",
          "That sounds challenging. Would it help to talk through what you're feeling?",
          "I'm here to listen. What's been the hardest part of this?"
        ],
        happy: [
          "That's great to hear. What's contributing to feeling good today?",
          "I'm glad you're in a positive space. What's working well for you?",
          "Good to hear. What would you like to explore about this?"
        ],
        anxious: [
          "I understand anxiety can be overwhelming. What's causing most of your worry?",
          "That sounds stressful. What specific concerns are on your mind?",
          "Anxiety is tough. What would help you feel more grounded?"
        ],
        stressed: [
          "Stress can really wear you down. What's contributing to it most?",
          "That sounds like a lot. What areas are feeling most challenging?",
          "I hear you're under stress. What would help you manage this better?"
        ],
        lonely: [
          "Loneliness is difficult. What do you think would help you feel more connected?",
          "I understand that feeling. What aspects of connection matter most to you?",
          "That's a tough experience. Want to talk about what might help?"
        ],
        default: [
          "Thanks for sharing. What would be most helpful to discuss?",
          "I'm listening. What would you like to focus on?",
          "Got it. What's on your mind?"
        ]
      },
      motivator: {
        sad: [
          "I know it's tough, but you've handled hard things before. What can we focus on that would help?",
          "That sounds really difficult. What's one small thing that could make a difference?",
          "I believe you can get through this. What would help you feel a bit better?"
        ],
        happy: [
          "That's awesome! What's got you feeling this good?",
          "I love hearing that. Keep that positive energy going. What happened?",
          "Great to hear! What's contributing to this feeling?"
        ],
        anxious: [
          "Anxiety is tough, but you've managed it before. What's worrying you most right now?",
          "I get that feeling. Sometimes focusing on what we can control helps. What's on your mind?",
          "Anxiety can feel overwhelming. What's one thing that might help right now?"
        ],
        stressed: [
          "Stress is exhausting, but you're handling it. What's the biggest source of stress?",
          "That sounds like a lot to manage. What would help you feel more in control?",
          "I hear you're stressed. Sometimes breaking things down helps. What's weighing on you?"
        ],
        lonely: [
          "Loneliness is hard. What do you think would help you feel more connected?",
          "That's a tough feeling to have. Is there something specific that might help?",
          "I understand. What kind of connection are you looking for?"
        ],
        default: [
          "You've got this. What's next for you?",
          "What are you working on that excites you?",
          "What would make today better for you?"
        ]
      }
    };

    const personaResponses = fallbackResponses[persona] || fallbackResponses.friendly;
    const categoryResponses = personaResponses[emotionCategory] || personaResponses.default;
    response = categoryResponses[Math.floor(Math.random() * categoryResponses.length)];
  }

  // Store conversation context
  storeConversationContext(user_id, message, response, emotion);

  // Update current mood and history for dashboard to reflect conversation
  updateUserMood(user_id, emotion);

  console.log(`🤖 ${persona} persona responding to ${emotionCategory}: ${message.substring(0, 50)}...`);

  res.json({
    response,
    emotion,
    persona_used: persona,
    timestamp: new Date().toISOString()
  });
});

// Helper functions for conversation context
function getConversationContext(userId, currentMessage) {
  if (!conversationContexts[userId]) {
    return [];
  }
  
  // Return last 3-5 exchanges
  const context = conversationContexts[userId];
  return context.slice(-5);
}

function storeConversationContext(userId, userMessage, aiResponse, emotion) {
  if (!conversationContexts[userId]) {
    conversationContexts[userId] = [];
  }
  
  const exchange = {
    user_message: userMessage,
    ai_response: aiResponse,
    emotion: emotion,
    timestamp: new Date().toISOString()
  };
  
  conversationContexts[userId].push(exchange);
  
  // Keep only last 10 exchanges to manage memory
  if (conversationContexts[userId].length > 10) {
    conversationContexts[userId] = conversationContexts[userId].slice(-10);
  }
}

function updateUserMood(userId, emotion) {
  if (!userMoodState[userId]) {
    userMoodState[userId] = { current: 'neutral', history: [] };
  }
  const now = new Date();
  const dateStr = now.toISOString().slice(0,10);
  userMoodState[userId].current = emotion;
  // Append/aggregate per day simple history row
  userMoodState[userId].history.push({ date: dateStr, emotion, count: 1 });
  // Keep only last 14 entries for demo
  if (userMoodState[userId].history.length > 14) {
    userMoodState[userId].history = userMoodState[userId].history.slice(-14);
  }
}

// Recommendation endpoint - ENHANCED with conversation context
app.get('/recommend/:userId', (req, res) => {
  const { userId } = req.params;
  const state = userMoodState[userId] || { current: 'neutral' };
  const mood = state.current || 'neutral';
  
  // Get conversation context for more personalized tips
  const context = conversationContexts[userId] || [];
  const recentMessages = context.slice(-3).map(exchange => exchange.user_message.toLowerCase());
  
  // Enhanced tips based on mood and conversation context
  const tipsByMood = {
    sadness: [
      'Text a friend you trust and share one feeling',
      'Step outside for 5 minutes of daylight',
      'Pick a small, kind thing to do for yourself today',
      'Write down 3 things you\'re grateful for',
      'Listen to your favorite uplifting song',
      'Take a warm shower or bath to comfort yourself',
      'Call someone who makes you laugh',
      'Do one small act of self-care (like brushing your hair)',
      'Watch a funny video or movie',
      'Practice the 5-4-3-2-1 grounding technique'
    ],
    anxiety: [
      'Try a 4-4-6 breathing cycle for 2 minutes',
      'Write down your top 3 worries and one action for each',
      'Take a short walk and notice 5 things you see',
      'Practice progressive muscle relaxation',
      'Use the "box breathing" technique (4 counts in, hold, out, hold)',
      'Write a worry list and set it aside for later',
      'Try the 5-4-3-2-1 sensory technique',
      'Listen to calming music or nature sounds',
      'Do gentle stretching or yoga poses',
      'Practice positive self-talk: "I am safe right now"'
    ],
    stress: [
      'List tasks, pick the easiest 5-minute one and do it',
      'Stretch your shoulders and neck for 60 seconds',
      'Drink a glass of water and take 5 slow breaths',
      'Take a 10-minute break from screens',
      'Do a quick body scan meditation',
      'Organize one small area of your space',
      'Practice the STOP technique: Stop, Take a breath, Observe, Proceed',
      'Listen to instrumental music for 5 minutes',
      'Do some gentle neck and shoulder rolls',
      'Write down what\'s stressing you and one small step to address it'
    ],
    joy: [
      'Capture a gratitude note about today',
      'Share your good news with someone you care about',
      'Do one small act of kindness to spread the good vibe',
      'Plan something fun for this weekend',
      'Write down what made you happy today',
      'Call someone you love and tell them you appreciate them',
      'Do something creative (draw, write, sing)',
      'Take a photo of something beautiful around you',
      'Share a positive memory with a friend',
      'Plan a small celebration for your recent success'
    ],
    loneliness: [
      'Send a "just checking in" message to someone',
      'Join an online community around a hobby you like',
      'Plan a short call with a supportive person',
      'Write a letter to someone you miss',
      'Join a virtual event or class',
      'Volunteer for a cause you care about',
      'Reach out to an old friend you haven\'t talked to',
      'Join a book club or discussion group',
      'Plan a video call with family or friends',
      'Write in a journal about your feelings'
    ],
    neutral: [
      'Try a 2-minute breathing break',
      'Organize your space for 5 minutes',
      'Drink water and stretch briefly',
      'Take a short walk around your area',
      'Listen to a podcast or audiobook',
      'Do a quick mindfulness check-in',
      'Plan one thing you\'re looking forward to',
      'Write down how you\'re feeling right now',
      'Do some light stretching or movement',
      'Take a moment to appreciate something around you'
    ]
  };

  // Context-aware tip selection
  let personalizedTips = [];
  const baseTips = tipsByMood[mood] || tipsByMood.neutral;
  
  // Add context-specific tips based on recent conversations
  if (recentMessages.some(msg => msg.includes('school') || msg.includes('exam') || msg.includes('study'))) {
    personalizedTips.push('Take a 15-minute study break and do something you enjoy');
    personalizedTips.push('Create a study schedule with built-in breaks');
    personalizedTips.push('Try the Pomodoro technique: 25 minutes study, 5 minutes break');
  }
  
  if (recentMessages.some(msg => msg.includes('family') || msg.includes('parents') || msg.includes('home'))) {
    personalizedTips.push('Write down your feelings about family situations');
    personalizedTips.push('Practice assertive communication techniques');
    personalizedTips.push('Set healthy boundaries with family members');
  }
  
  if (recentMessages.some(msg => msg.includes('work') || msg.includes('job') || msg.includes('career'))) {
    personalizedTips.push('Take a proper lunch break away from your workspace');
    personalizedTips.push('Practice time management techniques');
    personalizedTips.push('Set realistic daily goals and celebrate small wins');
  }
  
  if (recentMessages.some(msg => msg.includes('friend') || msg.includes('social') || msg.includes('people'))) {
    personalizedTips.push('Reach out to a friend you haven\'t talked to recently');
    personalizedTips.push('Plan a social activity that makes you comfortable');
    personalizedTips.push('Practice active listening in your conversations');
  }

  // Combine base tips with personalized tips
  const allTips = [...baseTips, ...personalizedTips];
  
  // Select 3 unique tips
  const selectedTips = [];
  const usedTips = new Set();
  
  while (selectedTips.length < 3 && selectedTips.length < allTips.length) {
    const randomTip = allTips[Math.floor(Math.random() * allTips.length)];
    if (!usedTips.has(randomTip)) {
      selectedTips.push(randomTip);
      usedTips.add(randomTip);
    }
  }

  res.json({ 
    recommendations: selectedTips, 
    recentMood: mood,
    contextAware: personalizedTips.length > 0,
    tipCount: selectedTips.length
  });
});

// Weekly Analysis endpoint - provides 7-day mood trends and insights
app.get('/weekly_analysis/:userId', (req, res) => {
  const { userId } = req.params;
  const state = userMoodState[userId] || { current: 'neutral', history: [] };
  
  // Get last 7 days of data
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  const weeklyData = state.history.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= sevenDaysAgo;
  });
  
  // Calculate statistics
  const emotionCounts = {};
  const dayEmotions = {};
  
  weeklyData.forEach(entry => {
    emotionCounts[entry.emotion] = (emotionCounts[entry.emotion] || 0) + entry.count;
    if (!dayEmotions[entry.date]) {
      dayEmotions[entry.date] = [];
    }
    dayEmotions[entry.date].push(entry.emotion);
  });
  
  // Find dominant emotion
  let dominantEmotion = 'neutral';
  let maxCount = 0;
  Object.keys(emotionCounts).forEach(emotion => {
    if (emotionCounts[emotion] > maxCount) {
      maxCount = emotionCounts[emotion];
      dominantEmotion = emotion;
    }
  });
  
  // Calculate trends (comparing first 3 days vs last 3 days)
  const sortedData = [...weeklyData].sort((a, b) => a.date.localeCompare(b.date));
  const firstHalf = sortedData.slice(0, Math.ceil(sortedData.length / 2));
  const secondHalf = sortedData.slice(Math.ceil(sortedData.length / 2));
  
  const firstHalfCounts = {};
  const secondHalfCounts = {};
  
  firstHalf.forEach(entry => {
    firstHalfCounts[entry.emotion] = (firstHalfCounts[entry.emotion] || 0) + entry.count;
  });
  
  secondHalf.forEach(entry => {
    secondHalfCounts[entry.emotion] = (secondHalfCounts[entry.emotion] || 0) + entry.count;
  });
  
  // Determine trend direction
  const positiveEmotions = ['joy', 'love', 'excitement'];
  const negativeEmotions = ['sadness', 'anxiety', 'stress', 'loneliness', 'anger'];
  
  let trendDirection = 'stable';
  let firstHalfPositive = 0, secondHalfPositive = 0;
  let firstHalfNegative = 0, secondHalfNegative = 0;
  
  Object.keys(firstHalfCounts).forEach(emotion => {
    if (positiveEmotions.includes(emotion)) firstHalfPositive += firstHalfCounts[emotion];
    if (negativeEmotions.includes(emotion)) firstHalfNegative += firstHalfCounts[emotion];
  });
  
  Object.keys(secondHalfCounts).forEach(emotion => {
    if (positiveEmotions.includes(emotion)) secondHalfPositive += secondHalfCounts[emotion];
    if (negativeEmotions.includes(emotion)) secondHalfNegative += secondHalfCounts[emotion];
  });
  
  if (secondHalfPositive > firstHalfPositive || secondHalfNegative < firstHalfNegative) {
    trendDirection = 'improving';
  } else if (secondHalfPositive < firstHalfPositive || secondHalfNegative > firstHalfNegative) {
    trendDirection = 'declining';
  }
  
  // Generate insights
  const insights = [];
  if (weeklyData.length === 0) {
    insights.push('Start tracking your mood by chatting with the bot!');
  } else {
    insights.push(`You've logged ${weeklyData.length} mood entries this week.`);
    
    if (dominantEmotion === 'joy') {
      insights.push('Great job! Joy has been your dominant emotion this week.');
    } else if (negativeEmotions.includes(dominantEmotion)) {
      insights.push(`You've experienced ${dominantEmotion} more frequently. Consider trying relaxation techniques or talking to someone.`);
    }
    
    if (trendDirection === 'improving') {
      insights.push('Your mood has been improving over the week - keep up the positive momentum!');
    } else if (trendDirection === 'declining') {
      insights.push('Your mood has been declining. Remember to take care of yourself and reach out for support if needed.');
    }
  }
  
  // Calculate active days (days with at least one entry)
  const activeDays = new Set(weeklyData.map(entry => entry.date)).size;
  
  res.json({
    userId,
    period: '7 days',
    totalEntries: weeklyData.length,
    activeDays,
    dominantEmotion,
    emotionDistribution: emotionCounts,
    trendDirection,
    insights,
    dailyBreakdown: Object.keys(dayEmotions).map(date => ({
      date,
      emotions: dayEmotions[date],
      count: dayEmotions[date].length
    })).sort((a, b) => a.date.localeCompare(b.date)),
    summary: {
      mostCommon: dominantEmotion,
      trend: trendDirection,
      engagement: activeDays >= 5 ? 'high' : activeDays >= 3 ? 'moderate' : 'low'
    }
  });
});

// Journal endpoints
// New: addJournal endpoint used by frontend
app.post('/journal/addJournal', (req, res) => {
  const { user_id, userId, content, mood } = req.body || {};
  const uid = user_id || userId || 'user123';

  if (!content || typeof content !== 'string') {
    return res.status(400).json({ success: false, message: 'content is required' });
  }

  if (!userJournals.has(uid)) userJournals.set(uid, []);
  const entries = userJournals.get(uid);
  const entry = {
    id: String(Date.now()),
    date: new Date().toISOString(),
    content,
    mood: mood || (userMoodState[uid]?.current || 'neutral')
  };
  entries.unshift(entry);
  userJournals.set(uid, entries);

  // also gently reflect journal mood into dashboard state (optional)
  if (entry.mood) {
    updateUserMood(uid, entry.mood);
  }

  return res.json({ success: true, message: 'Journal entry saved successfully', entry });
});

app.get('/journal/:userId', (req, res) => {
  const { userId } = req.params;
  const entries = userJournals.get(userId) || [];
  if (entries.length > 0) {
    return res.json({ entries });
  }
  // default demo entries if user has none yet
  return res.json({
    entries: [
      { id: '1', date: '2024-10-01T10:00:00Z', content: 'Had a great day today! Feeling optimistic.', mood: 'happy' },
      { id: '2', date: '2024-10-02T15:30:00Z', content: 'Working through some stressful situations.', mood: 'neutral' }
    ]
  });
});

// Profile endpoints
app.get('/profile/:userId', (req, res) => {
  res.json({
    id: req.params.userId,
    name: ' Demo User',
    email: 'demo@psyaura.com',
    joinDate: '2024-01-01',
    moodStreak: 5,
    totalJournalEntries: 12
  });
});

app.put('/profile/:userId', (req, res) => {
  res.json({
    success: true,
    message: 'Profile updated successfully'
  });
});

// Auth profile endpoint (needed for token validation)
app.get('/auth/profile', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }
  const sessionUser = sessions.get(token);
  if (!sessionUser) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
  res.json({ success: true, user: sessionUser });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 PsyAura Demo Server running on http://localhost:${PORT}`);
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
  console.log(`🌞 Daily quote: http://localhost:${PORT}/daily_quote`);
  console.log(`🔐 Login: http://localhost:${PORT}/auth/login`);
  console.log(`📝 Signup: http://localhost:${PORT}/auth/signup`);
  console.log(`📋 Demo Login Credentials:`);
  console.log(`   Email: demo@psyaura.com`);
  console.log(`   Password: password`);
  console.log(`📊 Ready for frontend connection!`);
  console.log(`🤖 IMPROVED: Now using Ollama for dynamic responses!`);
});

module.exports = app;
