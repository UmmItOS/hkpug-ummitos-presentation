import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { REV, short, slides } from "../slides";
import { linesOf, show } from "./git";

const LISTS = [["slides", slides], ["short", short]] as const;

test.each(LISTS)("every code range in %s exists at REV", (_, list) => {
  for (const s of list) {
    if (s.kind !== "content" || !s.code) continue;
    const { file: code, from, to } = s.code;
    const count = linesOf(show(REV, code)).length;
    expect({ code, from, to, ok: 1 <= from && from <= to && to <= count }).toEqual({ code, from, to, ok: true });
  }
});

test.each(LISTS)("every picture in %s is in assets/", (_, list) => {
  const shots = list.flatMap((s) => [s.shot]);
  for (const shot of shots) expect({ shot, exists: existsSync(join(import.meta.dir, "../assets", shot)) }).toEqual({ shot, exists: true });
});

test.each(LISTS)("in %s every slide has notes, content slides have 1 to 5 points, titles are unique", (_, list) => {
  for (const s of list) {
    expect({ title: s.title, notes: s.notes.trim().length > 0 }).toEqual({ title: s.title, notes: true });
    if (s.kind === "content") expect({ title: s.title, points: s.points.length >= 1 && s.points.length <= 5 }).toEqual({ title: s.title, points: true });
  }
  const titles = list.map((s) => s.title);
  expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
});
