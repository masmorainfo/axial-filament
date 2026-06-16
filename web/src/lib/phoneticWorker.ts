function normalizePhonetics(text: string): string {
  let normalized = text.toLowerCase();
  
  // Substituições comuns inglês/português
  normalized = normalized.replace(/sh/g, "x");
  normalized = normalized.replace(/ch/g, "x");
  normalized = normalized.replace(/oo/g, "u");
  normalized = normalized.replace(/ee/g, "i");
  normalized = normalized.replace(/ph/g, "f");
  normalized = normalized.replace(/y/g, "i");
  
  // Consoantes
  normalized = normalized.replace(/z/g, "s");
  normalized = normalized.replace(/ss/g, "s");
  normalized = normalized.replace(/ç/g, "s");
  normalized = normalized.replace(/c(?=[e|i])/g, "s");
  normalized = normalized.replace(/k/g, "c");
  
  // Acentos
  normalized = normalized.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  return normalized;
}

function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));

  for (let i = 0; i <= a.length; i += 1) {
    matrix[0][i] = i;
  }
  for (let j = 0; j <= b.length; j += 1) {
    matrix[j][0] = j;
  }

  for (let j = 1; j <= b.length; j += 1) {
    for (let i = 1; i <= a.length; i += 1) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[b.length][a.length];
}

self.onmessage = (e) => {
  const { expectedWords, transcriptBuffer } = e.data;
  if (!expectedWords || !transcriptBuffer) return;

  const transcriptWords = transcriptBuffer
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
    .split(/\s+/)
    .filter((w: string) => w.length > 0);

  let matches = 0;

  expectedWords.forEach((expectedWord: string) => {
    if (transcriptBuffer.includes(expectedWord)) {
      matches++;
      return;
    }

    const normExpected = normalizePhonetics(expectedWord);
    const maxDistance = expectedWord.length <= 4 ? 1 : Math.floor(expectedWord.length * 0.35);
    
    let bestMatchDistance = Infinity;

    for (const tWord of transcriptWords) {
      const normTWord = normalizePhonetics(tWord);
      const dist = levenshteinDistance(normExpected, normTWord);
      if (dist < bestMatchDistance) {
        bestMatchDistance = dist;
      }
      if (bestMatchDistance === 0) break;
    }

    if (bestMatchDistance <= maxDistance) {
      matches++;
    }
  });

  const matchPercentage = matches / expectedWords.length;
  self.postMessage({ matchPercentage });
};
