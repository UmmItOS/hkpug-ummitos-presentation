import { expect, test } from "bun:test";
import { gitShow, ummitosRepo } from "../lib";
import { REV } from "../slides";
import { show } from "./git";

test("gitShow gives one entry per line of the file, as wc -l counts them", () => {
  const file = "configs/quickshell/shell.qml";
  const text = show(REV, file);
  expect(text.endsWith("\n")).toBe(true);
  expect(gitShow(ummitosRepo(), REV, file).length).toBe(text.split("\n").length - 1);
});

test("gitShow names the repo and UMMITOS_REPO when it cannot read", () => {
  expect(() => gitShow(ummitosRepo(), REV, "no/such/file")).toThrow(/UMMITOS_REPO/);
});
