// =====================================================================
//  OLLAMA CLIENT  — wraps local Ollama REST API
//  Install:  https://ollama.com
//  Models:   ollama pull nomic-embed-text
//            ollama pull llama3.2
// =====================================================================

const http = require('http');

class OllamaClient {
  constructor(host = '127.0.0.1', port = 11434) {
    this.host = host;
    this.port = port;
    this.embedModel = 'nomic-embed-text';
    this.genModel = 'llama3.2';
  }

  _request(method, path, body = null, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const opts = {
        hostname: this.host,
        port: this.port,
        path,
        method,
        headers: { 'Content-Type': 'application/json' },
        timeout: timeoutMs
      };

      const req = http.request(opts, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode !== 200) {
            resolve(null);
          } else {
            try { resolve(JSON.parse(data)); }
            catch { resolve(null); }
          }
        });
      });

      req.on('error', () => resolve(null));
      req.on('timeout', () => { req.destroy(); resolve(null); });

      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  async isAvailable() {
    const result = await this._request('GET', '/api/tags', null, 2000);
    return result !== null;
  }

  async embed(text) {
    const result = await this._request('POST', '/api/embeddings', {
      model: this.embedModel,
      prompt: text
    }, 30000);

    if (!result || !result.embedding) return [];
    return result.embedding;
  }

  async generate(prompt) {
    const result = await this._request('POST', '/api/generate', {
      model: this.genModel,
      prompt,
      stream: false
    }, 180000);

    if (!result || !result.response) {
      return 'ERROR: Ollama unavailable. Run: ollama serve';
    }
    return result.response;
  }
}

module.exports = { OllamaClient };
