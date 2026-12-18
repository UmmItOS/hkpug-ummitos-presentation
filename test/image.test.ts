import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "../lib";

test("PNG size from its header: assets/menu.png is 330 x 575", () => {
  expect(imageSize(readFileSync(join(import.meta.dir, "../assets/menu.png")))).toEqual({ w: 330, h: 575 });
});

test("JPEG size from its SOF segment, after other segments", () => {
  const app0 = [0xff, 0xe0, 0x00, 0x10, ...Array(14).fill(0)];
  const dht = [0xff, 0xc4, 0x00, 0x04, 0x00, 0x00];
  const sof2 = [0xff, 0xc2, 0x00, 0x11, 0x08, 0x01, 0x2c, 0x02, 0x80, 0x03, ...Array(9).fill(0)]; // 300 high, 640 wide
  expect(imageSize(Buffer.from([0xff, 0xd8, ...app0, ...dht, ...sof2]))).toEqual({ w: 640, h: 300 });
});

test("anything else throws", () => {
  expect(() => imageSize(Buffer.from("GIF89a and more bytes here"))).toThrow();
});
