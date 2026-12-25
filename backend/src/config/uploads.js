import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');
const configuredDir = process.env.UPLOAD_DIR || 'uploads';

export const uploadRoot = path.isAbsolute(configuredDir)
  ? configuredDir
  : path.resolve(backendRoot, configuredDir);
