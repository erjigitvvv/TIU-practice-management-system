import { Injectable } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly baseDir = path.resolve(process.cwd(), 'uploads');

  async saveFile(
    folder: 'contracts' | 'reports',
    filename: string,
    buffer: Buffer,
  ): Promise<string> {
    const dir = path.join(this.baseDir, folder);
    await fs.mkdir(dir, { recursive: true });
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fullPath = path.join(dir, safeName);
    await fs.writeFile(fullPath, buffer);
    return `${folder}/${safeName}`;
  }

  async readFile(relativePath: string): Promise<Buffer> {
    const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(this.baseDir, normalized);
    return fs.readFile(fullPath);
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
      await fs.access(path.join(this.baseDir, normalized));
      return true;
    } catch {
      return false;
    }
  }
}
