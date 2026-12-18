// The built deck as a presentation app reads it: parts of the zip, shapes by name, their place on the slide, and slides in show order.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import JSZip from "jszip";
import { build, type Panel } from "../build";
import type { Slide } from "../slides";

export type Box = { x: number; y: number; w: number; h: number }; // EMU, 914400 to the inch
export type Deck = { panels: Panel[]; part: (name: string) => Promise<string> };

/* Builds list into a temp file and opens it; the file is gone when this returns. */
export async function buildDeck(list: readonly Slide[]): Promise<Deck> {
  const dir = mkdtempSync(join(tmpdir(), "deck-test-"));
  try {
    const out = join(dir, "deck.pptx");
    const panels = await build(out, list);
    const zip = await JSZip.loadAsync(readFileSync(out));
    const part = async (name: string) => {
      const f = zip.file(name);
      if (!f) throw new Error("no " + name + " in the deck");
      return f.async("string");
    };
    return { panels, part };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* The shape or picture element named name on a slide. */
export function shape(xml: string, name: string): string {
  const el = xml.split(/<p:sp>|<p:pic>/).find((sp) => sp.includes(`name="${escape(name)}"`));
  if (!el) throw new Error(`no shape named ${name}`);
  return el;
}

/* Where an element sits on the slide, from its first offset and extent. */
export function box(el: string): Box {
  const off = /<a:off x="(-?\d+)" y="(-?\d+)"\/>/.exec(el), ext = /<a:ext cx="(\d+)" cy="(\d+)"\/>/.exec(el);
  if (!off || !ext) throw new Error("no offset and extent in " + el.slice(0, 80));
  return { x: Number(off[1]), y: Number(off[2]), w: Number(ext[1]), h: Number(ext[2]) };
}

/* The text of each paragraph in an element. */
export const paragraphs = (el: string): string[] =>
  [...el.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(([, p]) => decode([...(p ?? "").matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(([, t]) => t).join("")));

/* The part a relationship of part points to, by type ("notesSlide", "slide", ...) or by id. */
export async function related(deck: Deck, part: string, by: { type: string } | { id: string }): Promise<string> {
  const rels = await deck.part(posix.join(posix.dirname(part), "_rels", posix.basename(part) + ".rels"));
  const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map(([r]) => r)
    .find((r) => ("id" in by ? r.includes(`Id="${by.id}"`) : r.includes(`/relationships/${by.type}"`)));
  const target = rel && /Target="([^"]+)"/.exec(rel)?.[1];
  if (!target) throw new Error(`no ${JSON.stringify(by)} relationship from ${part}`);
  return posix.normalize(posix.join(posix.dirname(part), target));
}

/* The slides in show order: their id in presentation.xml and their part. */
export async function slideOrder(deck: Deck): Promise<{ id: string; part: string }[]> {
  const pres = await deck.part("ppt/presentation.xml");
  return Promise.all([...pres.matchAll(/<p:sldId id="(\d+)" r:id="(\w+)"\/>/g)].map(async ([, id, rid]) =>
    ({ id: id ?? "", part: await related(deck, "ppt/presentation.xml", { id: rid ?? "" }) })));
}
