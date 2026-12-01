const { OpenAI } = require('openai');

let _tokenCache = null;

async function fetchAICoreToken() {
  const now = Date.now();
  if (_tokenCache && now < _tokenCache.expiresAt) return _tokenCache.token;

  const params = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.AICORE_CLIENT_ID,
    client_secret: process.env.AICORE_CLIENT_SECRET,
  });
  const res = await fetch(process.env.AICORE_AUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`AI Core token fetch failed (${res.status}): ${body}`);
  }
  const { access_token, expires_in } = await res.json();
  _tokenCache = { token: access_token, expiresAt: now + (expires_in - 60) * 1000 };
  return access_token;
}

async function getOpenAIClient() {
  const mode = process.env.AI_ACCESS_MODE || 'proxy';
  if (mode === 'aicore_remote') {
    const token = await fetchAICoreToken();
    return new OpenAI({
      baseURL: process.env.AICORE_BASE_URL,
      apiKey: token,
      defaultHeaders: { 'AI-Resource-Group': process.env.AICORE_RESOURCE_GROUP },
    });
  }
  return new OpenAI({
    baseURL: process.env.PROXY_BASE_URL,
    apiKey: process.env.PROXY_API_KEY,
  });
}

function getModelName(chatOrEmbedding) {
  if ((process.env.AI_ACCESS_MODE || 'proxy') === 'aicore_remote') {
    return chatOrEmbedding === 'chat'
      ? process.env.AICORE_CHAT_DEPLOYMENT_ID
      : process.env.AICORE_EMBEDDING_DEPLOYMENT_ID;
  }
  return chatOrEmbedding === 'chat'
    ? (process.env.CHAT_MODEL || 'gpt-4o')
    : (process.env.EMBEDDING_MODEL || 'text-embedding-3-large');
}

module.exports = { getOpenAIClient, getModelName };
