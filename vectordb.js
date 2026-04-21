// =====================================================================
//  VECTOR DATABASE  (demo 16D index)
// =====================================================================

const { BruteForce } = require('./bruteforce');
const { KDTree } = require('./kdtree');
const { HNSW } = require('./hnsw');
const { getDistFn } = require('./distance');

class VectorDB {
  constructor(dims) {
    this.dims = dims;
    this.store = new Map();
    this.bf = new BruteForce();
    this.kdt = new KDTree(dims);
    this.hnsw = new HNSW(16, 200);
    this.nextId = 1;
  }

  insert(metadata, category, emb, distFn) {
    const item = { id: this.nextId++, metadata, category, emb };
    this.store.set(item.id, item);
    this.bf.insert(item);
    this.kdt.insert(item);
    this.hnsw.insert(item, distFn);
    return item.id;
  }

  remove(id) {
    if (!this.store.has(id)) return false;
    this.store.delete(id);
    this.bf.remove(id);
    this.hnsw.remove(id);
    const remaining = [...this.store.values()];
    this.kdt.rebuild(remaining);
    return true;
  }

  search(query, k, metric, algo) {
    const dfn = getDistFn(metric);
    const t0 = process.hrtime.bigint();

    let raw;
    if (algo === 'bruteforce') raw = this.bf.knn(query, k, dfn);
    else if (algo === 'kdtree') raw = this.kdt.knn(query, k, dfn);
    else raw = this.hnsw.knn(query, k, 50, dfn);

    const us = Number(process.hrtime.bigint() - t0) / 1000;

    const hits = [];
    for (const [dist, id] of raw) {
      const item = this.store.get(id);
      if (item) {
        hits.push({
          id: item.id,
          metadata: item.metadata,
          category: item.category,
          embedding: item.emb,
          distance: dist
        });
      }
    }

    return { hits, latencyUs: Math.round(us), algo, metric };
  }

  benchmark(query, k, metric) {
    const dfn = getDistFn(metric);
    const time = (fn) => {
      const t = process.hrtime.bigint();
      fn();
      return Number(process.hrtime.bigint() - t) / 1000;
    };

    return {
      bruteforceUs: Math.round(time(() => this.bf.knn(query, k, dfn))),
      kdtreeUs: Math.round(time(() => this.kdt.knn(query, k, dfn))),
      hnswUs: Math.round(time(() => this.hnsw.knn(query, k, 50, dfn))),
      itemCount: this.store.size
    };
  }

  all() {
    return [...this.store.values()];
  }

  hnswInfo() {
    return this.hnsw.getInfo();
  }

  size() {
    return this.store.size;
  }
}

module.exports = { VectorDB };
