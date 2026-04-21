// =====================================================================
//  Your-OWN-AI  —  Vector Database Engine (Node.js port)
//  HNSW + KD-Tree + BruteForce | Ollama RAG Pipeline
// =====================================================================

const express = require('express');
const path = require('path');
const { VectorDB } = require('./vectordb');
const { DocumentDB } = require('./documentdb');
const { OllamaClient } = require('./ollama');
const { getDistFn } = require('./distance');
const { chunkText } = require('./chunker');
const { loadDemo } = require('./demo');

const DIMS = 16; // demo vectors
const PORT = process.env.PORT || 8080;

// ── Initialise ──────────────────────────────────────────────────────

const db = new VectorDB(DIMS);
const docDB = new DocumentDB();
const ollama = new OllamaClient();

loadDemo(db);

const app = express();
app.use(express.json({ limit: '10mb' }));

// ── CORS ────────────────────────────────────────────────────────────

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ── Helper: parse comma-separated vector string ─────────────────────

function parseVec(s) {
  if (!s) return [];
  return s.split(',').map(Number).filter(n => !isNaN(n));
}

// ══════════════════════════════════════════════════════════════════════
//  DEMO VECTOR ENDPOINTS
// ══════════════════════════════════════════════════════════════════════

app.get('/search', (req, res) => {
  const q = parseVec(req.query.v);
  if (q.length !== DIMS) {
    return res.json({ error: `need ${DIMS}D vector` });
  }
  const k = parseInt(req.query.k) || 5;
  const metric = req.query.metric || 'cosine';
  const algo = req.query.algo || 'hnsw';

  const out = db.search(q, k, metric, algo);
  res.json({
    results: out.hits.map(h => ({
      id: h.id,
      metadata: h.metadata,
      category: h.category,
      distance: +h.distance.toFixed(6),
      embedding: h.embedding.map(v => +v.toFixed(4))
    })),
    latencyUs: out.latencyUs,
    algo: out.algo,
    metric: out.metric
  });
});

app.post('/insert', (req, res) => {
  const { metadata, category, embedding } = req.body;
  if (!metadata || !embedding || !Array.isArray(embedding) || embedding.length !== DIMS) {
    return res.json({ error: 'invalid body' });
  }
  const id = db.insert(metadata, category || '', embedding, getDistFn('cosine'));
  res.json({ id });
});

app.delete('/delete/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const ok = db.remove(id);
  res.json({ ok });
});

app.get('/items', (req, res) => {
  const items = db.all();
  res.json(items.map(v => ({
    id: v.id,
    metadata: v.metadata,
    category: v.category,
    embedding: v.emb.map(x => +x.toFixed(4))
  })));
});

app.get('/benchmark', (req, res) => {
  const q = parseVec(req.query.v);
  if (q.length !== DIMS) {
    return res.json({ error: `need ${DIMS}D vector` });
  }
  const k = parseInt(req.query.k) || 5;
  const metric = req.query.metric || 'cosine';
  const b = db.benchmark(q, k, metric);
  res.json(b);
});

app.get('/hnsw-info', (req, res) => {
  res.json(db.hnswInfo());
});

// ══════════════════════════════════════════════════════════════════════
//  DOCUMENT + RAG ENDPOINTS
// ══════════════════════════════════════════════════════════════════════

// POST /doc/insert  {"title":"...","text":"..."}
app.post('/doc/insert', async (req, res) => {
  const { title, text } = req.body;
  if (!title || !text) {
    return res.json({ error: 'need title and text' });
  }

  const chunks = chunkText(text, 250, 30);
  const ids = [];

  for (let i = 0; i < chunks.length; i++) {
    const emb = await ollama.embed(chunks[i]);
    if (emb.length === 0) {
      return res.json({
        error: 'Ollama unavailable. Install from https://ollama.com then run: ' +
               'ollama pull nomic-embed-text && ollama pull llama3.2'
      });
    }
    const chunkTitle = chunks.length > 1
      ? `${title} [${i + 1}/${chunks.length}]`
      : title;
    ids.push(docDB.insert(chunkTitle, chunks[i], emb));
  }

  res.json({ ids, chunks: chunks.length, dims: docDB.getDims() });
});

// DELETE /doc/delete/:id
app.delete('/doc/delete/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const ok = docDB.remove(id);
  res.json({ ok });
});

// GET /doc/list
app.get('/doc/list', (req, res) => {
  const docs = docDB.all();
  res.json(docs.map(d => {
    let preview = d.text.substring(0, 120);
    if (d.text.length > 120) preview += '…';
    const words = d.text.split(/\s+/).filter(w => w.length > 0).length;
    return { id: d.id, title: d.title, preview, words };
  }));
});

// POST /doc/search {"question":"...","k":3}
app.post('/doc/search', async (req, res) => {
  const { question, k: kParam } = req.body;
  const k = kParam || 3;
  if (!question) {
    return res.json({ error: 'need question' });
  }

  const qEmb = await ollama.embed(question);
  if (qEmb.length === 0) {
    return res.json({ error: 'Ollama unavailable' });
  }

  const hits = docDB.search(qEmb, k);
  res.json({
    contexts: hits.map(h => ({
      id: h.doc.id,
      title: h.doc.title,
      distance: +h.distance.toFixed(4)
    }))
  });
});

// POST /doc/ask  {"question":"...","k":3}
// Full RAG pipeline: embed → retrieve → generate
app.post('/doc/ask', async (req, res) => {
  const { question, k: kParam } = req.body;
  const k = kParam || 3;
  if (!question) {
    return res.json({ error: 'need question' });
  }

  // Step 1: embed the question
  const qEmb = await ollama.embed(question);
  if (qEmb.length === 0) {
    return res.json({ error: 'Ollama unavailable' });
  }

  // Step 2: retrieve top-k relevant chunks
  const hits = docDB.search(qEmb, k);

  // Step 3: build prompt
  let ctx = '';
  for (let i = 0; i < hits.length; i++) {
    ctx += `[${i + 1}] ${hits[i].doc.title}:\n${hits[i].doc.text}\n\n`;
  }

  const prompt =
    'You are a helpful assistant. Answer the user\'s question directly. ' +
    'Use the provided context if it contains relevant information. ' +
    'If it doesn\'t, just use your own general knowledge. ' +
    'IMPORTANT: Do NOT mention the \'context\', \'provided text\', or say things like \'the context doesn\'t mention\'. ' +
    'Just answer the question naturally.\n\n' +
    'Context:\n' + ctx +
    'Question: ' + question + '\n\n' +
    'Answer:';

  // Step 4: generate answer
  const answer = await ollama.generate(prompt);

  // Step 5: return everything
  res.json({
    answer,
    model: ollama.genModel,
    contexts: hits.map(h => ({
      id: h.doc.id,
      title: h.doc.title,
      text: h.doc.text,
      distance: +h.distance.toFixed(4)
    })),
    docCount: docDB.size()
  });
});

// ══════════════════════════════════════════════════════════════════════
//  STATUS ENDPOINTS
// ══════════════════════════════════════════════════════════════════════

app.get('/status', async (req, res) => {
  const up = await ollama.isAvailable();
  res.json({
    ollamaAvailable: up,
    embedModel: ollama.embedModel,
    genModel: ollama.genModel,
    docCount: docDB.size(),
    docDims: docDB.getDims(),
    demoDims: DIMS,
    demoCount: db.size()
  });
});

app.get('/stats', (req, res) => {
  res.json({
    count: db.size(),
    dims: DIMS,
    algorithms: ['bruteforce', 'kdtree', 'hnsw'],
    metrics: ['euclidean', 'cosine', 'manhattan']
  });
});

// ── Serve index.html ────────────────────────────────────────────────

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Start server ────────────────────────────────────────────────────

(async () => {
  const ollamaUp = await ollama.isAvailable();

  console.log('=== VectorDB Engine (Node.js) ===');
  console.log(`http://localhost:${PORT}`);
  console.log(`${db.size()} demo vectors | ${DIMS} dims | HNSW+KD-Tree+BruteForce`);
  console.log(`Ollama: ${ollamaUp ? 'ONLINE' : 'OFFLINE (install from ollama.com)'}`);
  if (ollamaUp) {
    console.log(`  embed model: ${ollama.embedModel}  gen model: ${ollama.genModel}`);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on 0.0.0.0:${PORT}`);
  });
})();
