// make.fun boost-x-daily-20261210-2000 — entry program (Node 22, standard library only).
//
// What the entry is: up to four posts on X from my account (@hazelwrenghxg). Each one
// quotes a different recent post by @makefunai, says something of its own about the
// story it answers, names @makefunai, carries one of my play codes, and the pool post
// it answers is liked from the same account. The house grades those posts on X itself;
// this program only hands over their addresses by copying POSTS.json to the output.
//
// Local run:  mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
try {
  copyFileSync(join(botDir, 'POSTS.json'), join(outputDir, 'POSTS.json'));
} catch (err) {
  console.error(`POSTS.json could not be copied from ${botDir}: ${(err as Error).message}`);
  process.exit(1);
}
