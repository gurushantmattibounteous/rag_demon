// =====================================================================
//  TEXT CHUNKER
// =====================================================================

function chunkText(text, chunkWords = 250, overlapWords = 30) {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  if (words.length === 0) return [];
  if (words.length <= chunkWords) return [text];

  const chunks = [];
  const step = chunkWords - overlapWords;

  for (let i = 0; i < words.length; i += step) {
    const end = Math.min(i + chunkWords, words.length);
    chunks.push(words.slice(i, end).join(' '));
    if (end === words.length) break;
  }
  return chunks;
}

module.exports = { chunkText };
