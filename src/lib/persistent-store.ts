import fs from 'node:fs/promises';
import path from 'node:path';

const dataDirectory = path.resolve(
  process.env.DATA_DIR || path.join(process.cwd(), 'data')
);

async function ensureDirectory() {
  await fs.mkdir(dataDirectory, { recursive: true });
}

export async function readJsonStore<T>(fileName: string, fallback: T): Promise<T> {
  await ensureDirectory();
  const filePath = path.join(dataDirectory, fileName);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    await writeJsonStore(fileName, fallback);
    return fallback;
  }
}

export async function writeJsonStore<T>(fileName: string, value: T): Promise<void> {
  await ensureDirectory();
  const filePath = path.join(dataDirectory, fileName);
  const temporaryPath = `${filePath}.tmp`;
  await fs.writeFile(temporaryPath, JSON.stringify(value, null, 2), 'utf8');
  await fs.rename(temporaryPath, filePath);
}
