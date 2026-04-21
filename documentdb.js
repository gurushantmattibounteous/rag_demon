// =====================================================================
//  DOCUMENT DATABASE  — HNSW over real Ollama embeddings
// =====================================================================

const { BruteForce } = require('./bruteforce');
const { HNSW } = require('./hnsw');
const { cosine } = require('./distance');

class DocumentDB {
  constructor() {
    this.store = new Map();
    this.hnsw = new HNSW(16, 200);
    this.bf = new BruteForce();
    this.nextId = 1;
    this.dims = 0;
  }

  insert(title, text, emb) {
    if (this.dims === 0) this.dims = emb.length;
    const item = { id: this.nextId++, title, text, emb };
    this.store.set(item.id, item);
    const vi = { id: item.id, metadata: title, category: 'doc', emb };
    this.hnsw.insert(vi, cosine);
    this.bf.insert(vi);
    return item.id;
  }

  search(query, k, maxDist = 0.7) {
    if (this.store.size === 0) return [];
    const raw = this.store.size < 10
      ? this.bf.knn(query, k, cosine)
      : this.hnsw.knn(query, k, 50, cosine);

    const out = [];
    for (const [dist, id] of raw) {
      if (this.store.has(id) && dist <= maxDist) {
        out.push({ distance: dist, doc: this.store.get(id) });
      }
    }
    return out;
  }

  remove(id) {
    if (!this.store.has(id)) return false;
    this.store.delete(id);
    this.hnsw.remove(id);
    this.bf.remove(id);
    return true;
  }

  all() {
    return [...this.store.values()];
  }

  size() {
    return this.store.size;
  }

  getDims() {
    return this.dims;
  }
}

module.exports = { DocumentDB };
