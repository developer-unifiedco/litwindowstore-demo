import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const output = 'dist';
const storefrontFiles = [
  'index.html',
  'storefront.js',
  'styles/storefront.css',
  'assets/brand',
  'assets/fonts',
  'assets/storefront',
];

rmSync(output, { recursive: true, force: true });
for (const file of storefrontFiles) {
  cpSync(file, join(output, file), { recursive: true });
}
