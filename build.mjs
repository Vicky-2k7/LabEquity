import { build } from "esbuild";
import fs from "node:fs";
const js = (
  await build({
    entryPoints: ["app.tsx"],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
fs.writeFileSync(
  "LabEquity.html",
  fs
    .readFileSync("index.html", "utf8")
    .replace(
      /<script[^>]*>[^<]*<\/script>/,
      () => "<script>" + js + "</script>",
    ),
);
fs.mkdirSync("dist", { recursive: true });
fs.copyFileSync("LabEquity.html", "dist/index.html");

fs.copyFileSync('model.js','dist/model.js')
