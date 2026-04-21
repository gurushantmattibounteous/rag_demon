// =====================================================================
//  KD-TREE
// =====================================================================

class KDNode {
  constructor(item) {
    this.item = item;
    this.left = null;
    this.right = null;
  }
}

class KDTree {
  constructor(dims) {
    this.root = null;
    this.dims = dims;
  }

  _insert(node, item, depth) {
    if (!node) return new KDNode(item);
    const ax = depth % this.dims;
    if (item.emb[ax] < node.item.emb[ax]) {
      node.left = this._insert(node.left, item, depth + 1);
    } else {
      node.right = this._insert(node.right, item, depth + 1);
    }
    return node;
  }

  insert(item) {
    this.root = this._insert(this.root, item, 0);
  }

  _knn(node, query, k, depth, distFn, heap) {
    if (!node) return;
    const dn = distFn(query, node.item.emb);

    if (heap.length < k || dn < heap[0][0]) {
      heap.push([dn, node.item.id]);
      heap.sort((a, b) => b[0] - a[0]); // max-heap: largest first
      if (heap.length > k) heap.shift();
    }

    const ax = depth % this.dims;
    const diff = query[ax] - node.item.emb[ax];
    const closer = diff < 0 ? node.left : node.right;
    const farther = diff < 0 ? node.right : node.left;

    this._knn(closer, query, k, depth + 1, distFn, heap);
    if (heap.length < k || Math.abs(diff) < heap[0][0]) {
      this._knn(farther, query, k, depth + 1, distFn, heap);
    }
  }

  knn(query, k, distFn) {
    const heap = [];
    this._knn(this.root, query, k, 0, distFn, heap);
    heap.sort((a, b) => a[0] - b[0]); // sort ascending by distance
    return heap;
  }

  rebuild(items) {
    this.root = null;
    for (const item of items) this.insert(item);
  }
}

module.exports = { KDTree };
