const https = require('https');

class GeminiClient {
  constructor() {
    this.apiKey     = process.env.GEMINI_API_KEY || '';
    this.embedModel = 'text-embedding-004';
    this.genModel   = 'gemini-1.5-flash';
    this.baseHost   = 'generativelanguage.googleapis.com';
    this.basePath   = '/v1beta/models';
  }

  _request(path, body, timeoutMs = 30000) {
    return new Promise((resolve) => {
      const payload = JSON.stringify(body);
      const opts = {
        hostname: this.baseHost,
        path: `${this.basePath}/${path}?key=${this.apiKey}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        },
        timeout: timeoutMs
      };

      const req = https.request(opts, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try { resolve(JSON.parse(data)); }
          catch { resolve(null); }
        });
      });

      req.on('error', () => resolve(null));
      req.on('timeout', () => { req.destroy(); resolve(null); });
      req.write(payload);
      req.end();
    });
  }

  async isAvailable() {
    if (!this.apiKey) return false;
    const result = await this._request(
      `${this.embedModel}:embedContent`,
      { content: { parts: [{ text: 'ping' }] } },
      5000
    );
    return result !== null && !result.error;
  }

  async embed(text) {
    const result = await this._request(
      `${this.embedModel}:embedContent`,
      { content: { parts: [{ text }] } }
    );
    if (!result || !result.embedding || !result.embedding.values) return [];
    return result.embedding.values;
  }

  async generate(prompt) {
    const result = await this._request(
      `${this.genModel}:generateContent`,
      { contents: [{ parts: [{ text: prompt }] }] },
      60000
    );
    if (!result || !result.candidates || !result.candidates[0]) {
      return 'ERROR: Gemini unavailable. Check your GEMINI_API_KEY on Render.';
    }
    return result.candidates[0].content.parts[0].text;
  }
}

module.exports = { GeminiClient };
