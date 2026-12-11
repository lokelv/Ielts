
const assets = new URL('../../vendor/ocr/', import.meta.url);
let engine;

function loadEngine() {
  if (engine) return engine;
  engine = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('tesseract.min.js', assets).href;
    script.onload = () => globalThis.Tesseract?.createWorker
      ? resolve(globalThis.Tesseract)
      : reject(new Error('The text reader did not load.'));
    script.onerror = () => reject(new Error('The text reader could not download. Try again or paste the answer key.'));
    document.head.append(script);
  }).catch(error => {
    engine = null;
    throw error;
  });
  return engine;
}

export async function readAnswerImages(files, { signal, onPage, mode = 'answers' }) {
  const tesseract = await loadEngine();
  signal.throwIfAborted();
  const worker = await tesseract.createWorker('eng', 1, {
    workerPath: new URL('worker.min.js', assets).href,
    corePath: new URL('tesseract-core-lstm.wasm.js', assets).href,
    langPath: assets.href.replace(/\/$/, ''),
    workerBlobURL: false
  });
  const abort = () => worker.terminate().catch(() => {});
  signal.addEventListener('abort', abort, { once: true });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: mode === 'questions' ? tesseract.PSM.AUTO : tesseract.PSM.SPARSE_TEXT });
    const pages = [];
    for (const [i, file] of files.entries()) {
      signal.throwIfAborted();
      onPage(i + 1);
      const { data } = await worker.recognize(file);
      pages.push(data.text);
    }
    signal.throwIfAborted();
    return pages.join('\n');
  } finally {
    signal.removeEventListener('abort', abort);
    if (!signal.aborted) await worker.terminate();
  }
}

export function numberedAnswers(text, count, firstQuestion = 1) {
  const answers = new Map();
  const ambiguous = new Set();
  const lines = text.normalize('NFKC').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*(\d{1,2})(?:\s*[.):–—-]\s*|[ \t]+)(\S.*?)\s*$/);
    if (!match) continue;
    const number = Number(match[1]);
    if (number < firstQuestion || number >= firstQuestion + count || ambiguous.has(number)) continue;
    const answer = match[2].trim();
    if (answers.has(number) && answers.get(number).toLowerCase() !== answer.toLowerCase()) {
      answers.delete(number);
      ambiguous.add(number);
    } else {
      answers.set(number, answer);
    }
  }
  return answers;
}
