import {retailProducts} from './retail.js';
import {findProduct} from './feeding.js';

export function productByBarcode(code) {
  return findProduct(code) ?? retailProducts.find(product => product.gtin === code || '0'+product.gtin === code);
}

export function readLabel(text, confidence) {
  if (confidence < 65) return null;
  const words = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  if (/\b(?:infant|baby|starter)\s+formula\b/i.test(words) || /\bnan\s+comfort\s+1\b/i.test(words)) {
    const product = /\bnan\s+comfort\s+1\b/i.test(words) && /\b800\s*g\b/i.test(words)
      ? retailProducts.find(row=>row.id==='nan-comfort-1') : null;
    return {kind:'formula', product};
  }
  if (/\b(?:scy900\s*\/\s*02)\b/i.test(words) && /\b125\s*m\s*l\b/i.test(words)) {
    return {kind:'bottle', marks:[125], product:retailProducts.find(row=>row.id==='avent-125-twin')};
  }
  const marks = [...new Set([...words.matchAll(/\b(\d{1,3})\s*m\s*l\b/gi)]
    .map(match=>Number(match[1])).filter(ml=>ml>=5&&ml<=500))].sort((a,b)=>a-b);
  // Exclude nutrition columns, mixing directions, and unrelated weight units.
  if (marks.length && !/per\s+\d|prepared|nutrition|powder|scoop/i.test(words)) {
    return {kind:'bottle', marks};
  }
  return null;
}

export async function createLabelReader() {
  const {createWorker, PSM} = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    workerPath:'/ocr/worker.min.js', corePath:'/ocr/tesseract-core-lstm.wasm.js',
    langPath:'/ocr', cacheMethod:'none', workerBlobURL:false,
  });
  try {
    await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
  } catch (error) {
    await worker.terminate();
    throw error;
  }
  return worker;
}
