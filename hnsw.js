// =====================================================================
//  HNSW — Hierarchical Navigable Small World
// =====================================================================

class HNSW {
  constructor(M = 16, efBuild = 200) {
    this.G = new Map();        // id -> { item, maxLyr, nbrs: [[]] }
    this.M = M;
    this.M0 = 2 * M;
    this.efBuild = efBuild;
    this.mL = 1.0 / Math.log(M);
    this.topLayer = -1;
    this.entryPt = -1;
  }

  _randLevel() {
    return Math.floor(-Math.log(Math.random()) * this.mL);
  }

  _searchLayer(query, ep, ef, lyr, distFn) {
    const visited = new Set();
    // min-heap candidates (ascending)
    const cands = [];
    // max-heap found (descending)
    const found = [];

    const d0 = distFn(query, this.G.get(ep).item.emb);
    visited.add(ep);
    cands.push([d0, ep]);
    found.push([d0, ep]);

    while (cands.length > 0) {
      // pop smallest candidate
      cands.sort((a, b) => a[0] - b[0]);
      const [cd, cid] = cands.shift();

      // check termination
      found.sort((a, b) => b[0] - a[0]); // max first
      if (found.length >= ef && cd > found[0][0]) break;

      const node = this.G.get(cid);
      if (!node || lyr >= node.nbrs.length) continue;

      for (const nid of node.nbrs[lyr]) {
        if (visited.has(nid) || !this.G.has(nid)) continue;
        visited.add(nid);
        const nd = distFn(query, this.G.get(nid).item.emb);
        found.sort((a, b) => b[0] - a[0]);
        if (found.length < ef || nd < found[0][0]) {
          cands.push([nd, nid]);
          found.push([nd, nid]);
          found.sort((a, b) => b[0] - a[0]);
          if (found.length > ef) found.shift();
        }
      }
    }

    found.sort((a, b) => a[0] - b[0]);
    return found;
  }

  _selectNbrs(cands, maxM) {
    const result = [];
    for (let i = 0; i < Math.min(cands.length, maxM); i++) {
      result.push(cands[i][1]);
    }
    return result;
  }

  insert(item, distFn) {
    const id = item.id;
    const lvl = this._randLevel();
    const nbrs = [];
    for (let i = 0; i <= lvl; i++) nbrs.push([]);
    this.G.set(id, { item, maxLyr: lvl, nbrs });

    if (this.entryPt === -1) {
      this.entryPt = id;
      this.topLayer = lvl;
      return;
    }

    let ep = this.entryPt;

    // Traverse from top layer down to lvl+1
    for (let lc = this.topLayer; lc > lvl; lc--) {
      const epNode = this.G.get(ep);
      if (epNode && lc < epNode.nbrs.length) {
        const W = this._searchLayer(item.emb, ep, 1, lc, distFn);
        if (W.length > 0) ep = W[0][1];
      }
    }

    // Insert at layers min(topLayer, lvl) down to 0
    for (let lc = Math.min(this.topLayer, lvl); lc >= 0; lc--) {
      const W = this._searchLayer(item.emb, ep, this.efBuild, lc, distFn);
      const maxM = lc === 0 ? this.M0 : this.M;
      const sel = this._selectNbrs(W, maxM);
      this.G.get(id).nbrs[lc] = sel;

      for (const nid of sel) {
        if (!this.G.has(nid)) continue;
        const nNode = this.G.get(nid);
        while (nNode.nbrs.length <= lc) nNode.nbrs.push([]);
        nNode.nbrs[lc].push(id);

        if (nNode.nbrs[lc].length > maxM) {
          // Prune: keep closest maxM neighbors
          const ds = [];
          for (const c of nNode.nbrs[lc]) {
            if (this.G.has(c)) {
              ds.push([distFn(nNode.item.emb, this.G.get(c).item.emb), c]);
            }
          }
          ds.sort((a, b) => a[0] - b[0]);
          nNode.nbrs[lc] = ds.slice(0, maxM).map(d => d[1]);
        }
      }

      if (W.length > 0) ep = W[0][1];
    }

    if (lvl > this.topLayer) {
      this.topLayer = lvl;
      this.entryPt = id;
    }
  }

  knn(query, k, ef, distFn) {
    if (this.entryPt === -1) return [];
    let ep = this.entryPt;

    for (let lc = this.topLayer; lc > 0; lc--) {
      const epNode = this.G.get(ep);
      if (epNode && lc < epNode.nbrs.length) {
        const W = this._searchLayer(query, ep, 1, lc, distFn);
        if (W.length > 0) ep = W[0][1];
      }
    }

    const W = this._searchLayer(query, ep, Math.max(ef, k), 0, distFn);
    return W.slice(0, k);
  }

  remove(id) {
    if (!this.G.has(id)) return;
    // Remove id from all neighbor lists
    for (const [nid, node] of this.G) {
      for (let i = 0; i < node.nbrs.length; i++) {
        node.nbrs[i] = node.nbrs[i].filter(n => n !== id);
      }
    }
    if (this.entryPt === id) {
      this.entryPt = -1;
      for (const [nid] of this.G) {
        if (nid !== id) { this.entryPt = nid; break; }
      }
    }
    this.G.delete(id);
  }

  getInfo() {
    const gi = {
      topLayer: this.topLayer,
      nodeCount: this.G.size,
      nodesPerLayer: [],
      edgesPerLayer: [],
      nodes: [],
      edges: []
    };

    const maxL = Math.max(this.topLayer + 1, 1);
    gi.nodesPerLayer = new Array(maxL).fill(0);
    gi.edgesPerLayer = new Array(maxL).fill(0);

    for (const [id, node] of this.G) {
      gi.nodes.push({
        id,
        metadata: node.item.metadata,
        category: node.item.category,
        maxLyr: node.maxLyr
      });
      for (let lc = 0; lc <= node.maxLyr && lc < maxL; lc++) {
        gi.nodesPerLayer[lc]++;
        if (lc < node.nbrs.length) {
          for (const nid of node.nbrs[lc]) {
            if (id < nid) {
              gi.edgesPerLayer[lc]++;
              gi.edges.push({ src: id, dst: nid, lyr: lc });
            }
          }
        }
      }
    }
    return gi;
  }

  size() {
    return this.G.size;
  }
}

module.exports = { HNSW };
