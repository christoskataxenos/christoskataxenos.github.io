import { readFileSync, writeFileSync } from 'node:fs';

const worker = 'out/prompt-engineering-sw.js';
const page = readFileSync('out/prompt-engineering.html', 'utf8');
const build = page.match(/data-pe-build="([a-zA-Z0-9-]+)"/)?.[1];
if (!build) throw new Error('Missing prompt build identifier');
writeFileSync(worker, readFileSync('public/prompt-engineering-sw.js', 'utf8').replace('__PE_BUILD__', build));
