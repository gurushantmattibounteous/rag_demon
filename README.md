# Your-OWN-AI — Node.js Port

A vector database engine with **HNSW**, **KD-Tree**, and **BruteForce** search algorithms, plus a full RAG pipeline powered by [Ollama](https://ollama.com).

This is a JavaScript/Node.js port of the original C++ project.

## Quick Start

```bash
npm install
npm start
```

Then open **http://localhost:8080** in your browser.

## For RAG / Document Q&A

Install Ollama from https://ollama.com, then:

```bash
ollama pull nomic-embed-text
ollama pull llama3.2
```

The demo vector search works without Ollama. The document/RAG features require it.

## Project Structure

| File            | Description                                      |
|-----------------|--------------------------------------------------|
| `main.js`       | Express HTTP server + all API routes             |
| `vectordb.js`   | VectorDB class (wraps BF + KDTree + HNSW)       |
| `documentdb.js` | DocumentDB class (HNSW over Ollama embeddings)   |
| `hnsw.js`       | Hierarchical Navigable Small World graph         |
| `kdtree.js`     | KD-Tree spatial index                            |
| `bruteforce.js` | Brute-force linear scan                          |
| `distance.js`   | Euclidean, Cosine, Manhattan distance metrics    |
| `ollama.js`     | Ollama REST API client (embed + generate)        |
| `chunker.js`    | Text chunker with overlap for RAG                |
| `demo.js`       | 20 pre-loaded demo vectors (4 categories × 5)   |
| `index.html`    | Full frontend UI                                 |

## API Endpoints

### Demo Vectors (16D)
- `GET  /search?v=...&k=5&metric=cosine&algo=hnsw`
- `POST /insert` — `{"metadata":"...","category":"...","embedding":[...]}`
- `DELETE /delete/:id`
- `GET  /items`
- `GET  /benchmark?v=...&k=5&metric=cosine`
- `GET  /hnsw-info`

### Documents / RAG
- `POST /doc/insert` — `{"title":"...","text":"..."}`
- `DELETE /doc/delete/:id`
- `GET  /doc/list`
- `POST /doc/search` — `{"question":"...","k":3}`
- `POST /doc/ask` — `{"question":"...","k":3}` (full RAG)

### Status
- `GET /status`
- `GET /stats`
