// Entry program for the boost-x-daily-20261210-2000 bounty on make.fun.
//
// The real entry lives on X: four quote posts from @hazelwrenghxg, each answering a
// different recent @makefunai post, each carrying my play code and a like on the post
// it answers. This repository only hands the house the addresses of those posts.
// The program reads POSTS.json beside itself, sanity-checks every address in the
// list, and copies the file unchanged into the output directory.
//
// Run it the way the grader does, from the repository root:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const postsFile = join(botDir, 'POSTS.json');
const LIMIT = 4;
const X_HOSTS = ['x.com', 'twitter.com'];

function die(reason: string): never {
  console.error(`boost entry: ${reason}`);
  process.exit(1);
}

// Split one address into its handle and post id, or die trying. Accepts the plain
// https://x.com/<handle>/status/<id> shape (and the twitter.com twin); the shipped
// placeholder passes too, so a local dry run works before the real posts exist.
function parseEntry(entry: string, position: number): { handle: string; id: string } {
  const label = `posts[${position}]`;
  if (entry !== entry.trim()) die(`${label} has stray whitespace around it`);
  if (!entry.startsWith('https://')) die(`${label} is not an https address: ${entry}`);
  const rest = entry.slice('https://'.length);
  const segments = rest.split('/');
  if (segments.length !== 4) die(`${label} does not look like a post address: ${entry}`);
  const [host, handle, marker, id] = segments;
  const bareHost = host.replace(/^www\./, '').replace(/^mobile\./, '');
  if (!X_HOSTS.includes(bareHost)) die(`${label} is not on x.com: ${entry}`);
  if (marker !== 'status') die(`${label} is missing the /status/ segment: ${entry}`);
  if (handle.length === 0) die(`${label} has an empty handle: ${entry}`);
  const numeric = /^[0-9]+$/.test(id);
  if (!numeric && id !== '<id>') die(`${label} ends in a non-numeric post id: ${entry}`);
  return { handle: handle.toLowerCase(), id };
}

function readPostList(file: string): string[] {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    die(`cannot open ${file}: ${(err as Error).message}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    die(`${file} is not JSON`);
  }
  const posts = (data as { posts?: unknown } | null)?.posts;
  if (!Array.isArray(posts)) die('POSTS.json needs a "posts" array');
  if (posts.length === 0) die('POSTS.json lists zero posts');
  if (posts.length > LIMIT) die(`POSTS.json lists ${posts.length} posts, more than the ${LIMIT} allowed`);

  const handles = new Set<string>();
  const ids = new Set<string>();
  posts.forEach((entry, index) => {
    if (typeof entry !== 'string') die(`posts[${index}] is not a string`);
    const parsed = parseEntry(entry, index);
    handles.add(parsed.handle);
    if (ids.has(parsed.id)) die(`post id ${parsed.id} is listed twice`);
    ids.add(parsed.id);
  });
  if (handles.size !== 1) die('every post must come from the same X account');
  return posts as string[];
}

const verified = readPostList(postsFile);
mkdirSync(outputDir, { recursive: true });
copyFileSync(postsFile, join(outputDir, 'POSTS.json'));
console.log(`boost entry: handed over ${verified.length} post address(es)`);
