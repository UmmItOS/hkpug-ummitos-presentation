import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { REV, slides } from "../slides";
import { linesOf, show } from "./git";

test("every code range exists at REV", () => {
  for (const s of slides) {
    if (s.kind !== "content" || !s.visual || !("code" in s.visual)) continue;
    const { code, from, to } = s.visual;
    const count = linesOf(show(REV, code)).length;
    expect({ code, from, to, ok: 1 <= from && from <= to && to <= count }).toEqual({ code, from, to, ok: true });
  }
});

test("every picture is in assets/", () => {
  const shots = slides.flatMap((s) => (s.kind === "content" ? (s.visual && "shot" in s.visual ? [s.visual.shot] : []) : [s.shot]));
  for (const shot of shots) expect({ shot, exists: existsSync(join(import.meta.dir, "../assets", shot)) }).toEqual({ shot, exists: true });
});

test("every slide has notes, content slides have 1 to 5 points, titles are unique", () => {
  for (const s of slides) {
    expect({ title: s.title, notes: s.notes.trim().length > 0 }).toEqual({ title: s.title, notes: true });
    if (s.kind === "content") expect({ title: s.title, points: s.points.length >= 1 && s.points.length <= 5 }).toEqual({ title: s.title, points: true });
  }
  const titles = slides.map((s) => s.title);
  expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
});
