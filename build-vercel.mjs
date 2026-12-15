import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const output = new URL('./dist/', import.meta.url);
await mkdir(output, { recursive: true });
for (const directory of ['adventure', 'assets/adventure', 'vendor']) {
  await cp(new URL(directory, import.meta.url), new URL(directory, output), {
    recursive: true,
    filter: (source) => !/\.(md|json)$/.test(source),
  });
}
await copyFile(new URL('./data.mjs', import.meta.url), new URL('data.mjs', output));
const entry = new URL('adventure/index.html', output);
const html = await readFile(entry, 'utf8');
await writeFile(entry, html.replace(/<a href="\/index\.html\?camp">[^<]*<\/a>/, ''));
