import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { build } from 'esbuild';

const result = await build({
  entryPoints: ['src/model.js'],
  bundle: true,
  minify: true,
  legalComments: 'eof',
  write: false,
  target: 'es2022',
});
const script = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const template = await readFile('src/index.html', 'utf8');
await mkdir('docs', { recursive: true });
await writeFile('docs/index.html', template.replace('/* MODEL_SCRIPT */', () => script));
await writeFile('docs/.nojekyll', '');
await copyFile('node_modules/three/LICENSE', 'docs/three-LICENSE.txt');
