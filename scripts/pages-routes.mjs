// GitHub Pages serves the Angular root at each supported deep link with HTTP 200.
// The CLI sets an absolute base href, including the repository subdirectory.
import { copyFile, mkdir } from 'node:fs/promises';
const root = new URL('../dist/nexuspsa-model-builder/browser/', import.meta.url);
for (const path of [
  'model-builder/hydraulic',
  'model-builder/electrical',
  'model-builder/ic',
  'model-builder/hvac',
  'knowledge-base',
  'knowledge-base/rules',
  'generation',
  'generated-ft'
]) {
  const folder = new URL(path + '/', root);
  await mkdir(folder, { recursive: true });
  await copyFile(new URL('index.html', root), new URL('index.html', folder));
}
