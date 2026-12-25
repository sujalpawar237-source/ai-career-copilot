import fs from 'fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { ApiError } from '../utils/apiError.js';

export const extractPdfText = async (filePath) => {
  const buffer = await fs.readFile(filePath);
  if (buffer.length < 5 || buffer.subarray(0, 5).toString() !== '%PDF-') {
    throw new ApiError(400, 'Uploaded file is not a valid PDF');
  }

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    useSystemFonts: true
  });

  try {
    const pdf = await loadingTask.promise;
    const pageTexts = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => item.str || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageText) pageTexts.push(pageText);
    }

    const text = pageTexts.join(' ').replace(/\s+/g, ' ').trim();
    if (text.length < 40) {
      throw new ApiError(422, 'Could not extract enough text from this PDF. Scanned/image PDFs are not supported yet.');
    }
    return text;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(422, 'Could not extract text from this PDF. The file may be scanned, corrupted, or password-protected.');
  } finally {
    await loadingTask.destroy().catch(() => {});
  }
};
