import path from 'path';
import fs from 'fs/promises';
import { uploadRoot } from '../config/uploads.js';

export const safeUploadPath = (filePath) => {
  const resolved = path.resolve(filePath);
  if (resolved !== uploadRoot && !resolved.startsWith(uploadRoot + path.sep)) throw new Error('Invalid file path');
  return resolved;
};

export const deleteUpload = async (filePath) => {
  try {
    await fs.unlink(safeUploadPath(filePath));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
};
