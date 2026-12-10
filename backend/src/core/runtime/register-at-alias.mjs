// RESPONSIBILITY: Node 22 ESM loader resolving TypeScript '@/*' path alias to './src/*' at runtime.
import fs from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(currentDir, '../..');

const loaderSource = `
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const srcRoot = ${JSON.stringify(srcRoot)};

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const rel = specifier.slice(2);
    const candidate = path.resolve(srcRoot, rel);
    if (fs.existsSync(candidate)) {
      return nextResolve(pathToFileURL(candidate).href, context);
    }
    if (candidate.endsWith('.js')) {
      const tsCandidate = candidate.slice(0, -3) + '.ts';
      if (fs.existsSync(tsCandidate)) {
        return nextResolve(pathToFileURL(tsCandidate).href, context);
      }
    }
    if (!path.extname(candidate)) {
      for (const ext of ['.ts', '.js', '.mjs']) {
        if (fs.existsSync(candidate + ext)) {
          return nextResolve(pathToFileURL(candidate + ext).href, context);
        }
      }
    }
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript;base64,${Buffer.from(loaderSource).toString('base64')}`, pathToFileURL(import.meta.filename));
