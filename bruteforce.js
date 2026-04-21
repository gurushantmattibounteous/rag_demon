// =====================================================================
//  BRUTE FORCE
// =====================================================================

class BruteForce {
  constructor() {
    this.items = [];
  }

  insert(item) {
    this.items.push(item);
  }

  knn(query, k, distFn) {
    const results = this.items.map(v => [distFn(query, v.emb), v.id]);
    results.sort((a, b) => a[0] - b[0]);
    return results.slice(0, k);
  }

  remove(id) {
    this.items = this.items.filter(v => v.id !== id);
  }
}

module.exports = { BruteForce };
