import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const dataDirectory = path.resolve(
  process.env.DATA_DIR || path.join(process.cwd(), 'data')
);

function resolveStoreFile(fileName: string): string {
  if (
    !fileName ||
    fileName === '.' ||
    fileName === '..' ||
    path.isAbsolute(fileName) ||
    fileName.includes('/') ||
    fileName.includes('\\') ||
    fileName.includes('\0')
  ) {
    throw new Error('Nombre de archivo de almacenamiento inválido.');
  }
  return path.join(dataDirectory, fileName);
}

async function ensureDirectory() {
  await fs.mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  if (process.platform !== 'win32') {
    await fs.chmod(dataDirectory, 0o700);
  }
}

export async function readJsonStore<T>(fileName: string, fallback: T): Promise<T> {
  await ensureDirectory();
  const filePath = resolveStoreFile(fileName);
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
  const filePath = resolveStoreFile(fileName);
  const temporaryPath = `${filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.writeFile(temporaryPath, JSON.stringify(value, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx',
    });
    await fs.rename(temporaryPath, filePath);
    if (process.platform !== 'win32') {
      await fs.chmod(filePath, 0o600);
    }
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => undefined);
    throw error;
  }
}
