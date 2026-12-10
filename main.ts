// make.fun boost-x-daily-20261210-2000 — entry program (Node 22, standard library only).
//
// What the entry is: up to four posts on X from my account (@hazelwrenghxg). Each one
// quotes a different recent post by @makefunai, says something of its own about the
// story it answers, names @makefunai, carries one of my play codes, and the pool post
// it answers is liked from the same account. The house grades those posts on X itself;
// this program only hands over their addresses. It loads POSTS.json from the bot
// directory, validates every address by parsing it as a URL (X host, a handle, the
// "status" segment and a numeric post id), rejects duplicates and mixed accounts,
// and only then copies the file byte for byte to the output directory.
//
// Local run:  mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = join(botDir, 'POSTS.json');
const MAX_POSTS = 4;
const HOSTS = new Set(['x.com', 'twitter.com', 'www.x.com', 'www.twitter.com', 'mobile.twitter.com']);

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function checkAddress(raw: string, seenIds: Set<string>, seenHandles: Set<string>): void {
  if (raw.trim() !== raw) fail(`post address has surrounding whitespace: ${raw}`);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    fail(`not a URL: ${raw}`);
  }
  if (url.protocol !== 'https:' || !HOSTS.has(url.hostname)) {
    fail(`not an X post address: ${raw}`);
  }
  const parts = url.pathname.split('/').filter((part) => part.length > 0);
  const isWebForm = parts.length === 3 && parts[0] === 'i' && parts[1] === 'web';
  if (!isWebForm && (parts.length !== 3 || parts[1] !== 'status')) {
    fail(`not an X post address: ${raw}`);
  }
  const id = isWebForm ? parts[2] : parts[2];
  if (!/^\d+$/.test(id) && id !== '<id>') fail(`post id is not numeric: ${raw}`);
  if (!isWebForm) seenHandles.add(parts[0].toLowerCase());
  if (seenIds.has(id)) fail(`the same post id appears twice: ${id}`);
  seenIds.add(id);
}

function loadAddresses(file: string): string[] {
  let raw: string;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (err) {
    fail(`cannot read ${file}: ${(err as Error).message}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail(`${file} is not valid JSON`);
  }
  const list = (parsed as { posts?: unknown } | null)?.posts;
  if (!Array.isArray(list)) fail('POSTS.json must hold an array under "posts"');
  if (list.length < 1) fail('POSTS.json names no posts');
  if (list.length > MAX_POSTS) fail(`POSTS.json names ${list.length} posts; at most ${MAX_POSTS} are allowed`);

  const ids = new Set<string>();
  const handles = new Set<string>();
  for (const entry of list) {
    if (typeof entry !== 'string') fail(`post entry is not a string: ${String(entry)}`);
    checkAddress(entry, ids, handles);
  }
  if (handles.size > 1) fail('all posts must come from one X account');
  return list as string[];
}

loadAddresses(source);
mkdirSync(outputDir, { recursive: true });
copyFileSync(source, join(outputDir, 'POSTS.json'));
