// =====================================================================
//  DEMO DATA  (16D categorical vectors)
// =====================================================================

const { getDistFn } = require('./distance');

function loadDemo(db) {
  const dist = getDistFn('cosine');
  // Dims 0-3: CS | Dims 4-7: Math | Dims 8-11: Food | Dims 12-15: Sports

  db.insert('Linked List: nodes connected by pointers', 'cs',
    [0.90,0.85,0.72,0.68,0.12,0.08,0.15,0.10,0.05,0.08,0.06,0.09,0.07,0.11,0.08,0.06], dist);
  db.insert('Binary Search Tree: O(log n) search and insert', 'cs',
    [0.88,0.82,0.78,0.74,0.15,0.10,0.08,0.12,0.06,0.07,0.08,0.05,0.09,0.06,0.07,0.10], dist);
  db.insert('Dynamic Programming: memoization overlapping subproblems', 'cs',
    [0.82,0.76,0.88,0.80,0.20,0.18,0.12,0.09,0.07,0.06,0.08,0.07,0.08,0.09,0.06,0.07], dist);
  db.insert('Graph BFS and DFS: breadth and depth first traversal', 'cs',
    [0.85,0.80,0.75,0.82,0.18,0.14,0.10,0.08,0.06,0.09,0.07,0.06,0.10,0.08,0.09,0.07], dist);
  db.insert('Hash Table: O(1) lookup with collision chaining', 'cs',
    [0.87,0.78,0.70,0.76,0.13,0.11,0.09,0.14,0.08,0.07,0.06,0.08,0.07,0.10,0.08,0.09], dist);

  db.insert('Calculus: derivatives integrals and limits', 'math',
    [0.12,0.15,0.18,0.10,0.91,0.86,0.78,0.72,0.08,0.06,0.07,0.09,0.07,0.08,0.06,0.10], dist);
  db.insert('Linear Algebra: matrices eigenvalues eigenvectors', 'math',
    [0.20,0.18,0.15,0.12,0.88,0.90,0.82,0.76,0.09,0.07,0.08,0.06,0.10,0.07,0.08,0.09], dist);
  db.insert('Probability: distributions random variables Bayes theorem', 'math',
    [0.15,0.12,0.20,0.18,0.84,0.80,0.88,0.82,0.07,0.08,0.06,0.10,0.09,0.06,0.09,0.08], dist);
  db.insert('Number Theory: primes modular arithmetic RSA cryptography', 'math',
    [0.22,0.16,0.14,0.20,0.80,0.85,0.76,0.90,0.08,0.09,0.07,0.06,0.08,0.10,0.07,0.06], dist);
  db.insert('Combinatorics: permutations combinations generating functions', 'math',
    [0.18,0.20,0.16,0.14,0.86,0.78,0.84,0.80,0.06,0.07,0.09,0.08,0.06,0.09,0.10,0.07], dist);

  db.insert('Neapolitan Pizza: wood-fired dough San Marzano tomatoes', 'food',
    [0.08,0.06,0.09,0.07,0.07,0.08,0.06,0.09,0.90,0.86,0.78,0.72,0.08,0.06,0.09,0.07], dist);
  db.insert('Sushi: vinegared rice raw fish and nori rolls', 'food',
    [0.06,0.08,0.07,0.09,0.09,0.06,0.08,0.07,0.86,0.90,0.82,0.76,0.07,0.09,0.06,0.08], dist);
  db.insert('Ramen: noodle soup with chashu pork and soft-boiled eggs', 'food',
    [0.09,0.07,0.06,0.08,0.08,0.09,0.07,0.06,0.82,0.78,0.90,0.84,0.09,0.07,0.08,0.06], dist);
  db.insert('Tacos: corn tortillas with carnitas salsa and cilantro', 'food',
    [0.07,0.09,0.08,0.06,0.06,0.07,0.09,0.08,0.78,0.82,0.86,0.90,0.06,0.08,0.07,0.09], dist);
  db.insert('Croissant: laminated pastry with buttery flaky layers', 'food',
    [0.06,0.07,0.10,0.09,0.10,0.06,0.07,0.10,0.85,0.80,0.76,0.82,0.09,0.07,0.10,0.06], dist);

  db.insert('Basketball: fast-paced shooting dribbling slam dunks', 'sports',
    [0.09,0.07,0.08,0.10,0.08,0.09,0.07,0.06,0.08,0.07,0.09,0.06,0.91,0.85,0.78,0.72], dist);
  db.insert('Football: tackles touchdowns field goals and strategy', 'sports',
    [0.07,0.09,0.06,0.08,0.09,0.07,0.10,0.08,0.07,0.09,0.08,0.07,0.87,0.89,0.82,0.76], dist);
  db.insert('Tennis: racket volleys groundstrokes and Wimbledon serves', 'sports',
    [0.08,0.06,0.09,0.07,0.07,0.08,0.06,0.09,0.09,0.06,0.07,0.08,0.83,0.80,0.88,0.82], dist);
  db.insert('Chess: openings endgames tactics strategic board game', 'sports',
    [0.25,0.20,0.22,0.18,0.22,0.18,0.20,0.15,0.06,0.08,0.07,0.09,0.80,0.84,0.78,0.90], dist);
  db.insert('Swimming: butterfly freestyle backstroke Olympic competition', 'sports',
    [0.06,0.08,0.07,0.09,0.08,0.06,0.09,0.07,0.10,0.08,0.06,0.07,0.85,0.82,0.86,0.80], dist);
}

module.exports = { loadDemo };
