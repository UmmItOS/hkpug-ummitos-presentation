// node render.mjs <outDir> <scale> name=scene:beat ...
// Bundles entry.tsx once, then renders one PNG per moment to <outDir>/<name>.png. FastfetchStill:0 is the fastfetch frame;
// <Name>:0 is stills/surfaces/<Name>.tsx over its base moment.
// Env: VIDEO (the Video repo, whose node_modules and src/ it uses), PUBLIC (the public dir to serve), BROWSER (a Chrome
// headless shell). stills.sh sets all three.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { VIDEO, PUBLIC, BROWSER } = process.env;
if (!VIDEO || !PUBLIC || !BROWSER) throw new Error("render.mjs needs VIDEO, PUBLIC and BROWSER: run it through stills.sh");
const require = createRequire(path.join(VIDEO, "package.json"));
const { bundle } = require("@remotion/bundler");
const { renderStill, selectComposition } = require("@remotion/renderer");

const [outDir, scale, ...moments] = process.argv.slice(2);
const serveUrl = await bundle({
  entryPoint: path.join(path.dirname(fileURLToPath(import.meta.url)), "entry.tsx"),
  rootDir: VIDEO,
  publicDir: PUBLIC,
  webpackOverride: (c) => ({
    ...c,
    resolve: { ...c.resolve, alias: { ...c.resolve?.alias, "@video": path.join(VIDEO, "src") }, modules: [path.join(VIDEO, "node_modules"), "node_modules"] },
  }),
});
for (const m of moments) {
  const [name, moment] = m.split("=");
  const [scene, beat] = moment.split(":");
  // A film scene is lower case; an upper-case name is a surface in stills/surfaces/.
  const id = scene === "FastfetchStill" ? "Fetch" : /^[A-Z]/.test(scene) ? scene : "Screen";
  const inputProps = { scene, beat: Number(beat) };
  const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable: BROWSER });
  await renderStill({ serveUrl, composition, frame: 0, inputProps, output: path.resolve(outDir, `${name}.png`), scale: Number(scale), browserExecutable: BROWSER, imageFormat: "png" });
  console.log("rendered", name, moment);
}
