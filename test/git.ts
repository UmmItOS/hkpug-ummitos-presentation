// The test's own view of the UmmItOS repo, read with git directly rather than through lib.ts.
import { ummitosRepo } from "../lib";

/* The raw text of file at rev, or a loud failure naming the repo it looked in. */
export function show(rev: string, file: string): string {
  const repo = ummitosRepo();
  const r = Bun.spawnSync(["git", "-C", repo, "show", `${rev}:${file}`]);
  if (r.exitCode !== 0) throw new Error(`git show ${rev}:${file} failed in ${repo}; set UMMITOS_REPO to the UmmItOS checkout. ${r.stderr.toString()}`);
  return r.stdout.toString();
}

/* Lines as wc -l counts them: a file that ends in a newline has no empty last line. */
export const linesOf = (text: string): string[] => text.replace(/\n$/, "").split("\n");
