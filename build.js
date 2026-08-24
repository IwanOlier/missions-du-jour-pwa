// Rebuild the app before deploying:  node build.js
// - Compiles app.jsx -> app.js (plain JS, no runtime Babel on the phone).
// - Regenerates sw.js from sw.template.js with a fresh cache-busting hash,
//   so an installed phone app actually picks up the new version instead of
//   silently serving the old cached files forever.
global.window = global;
const Babel = require("./tools/babel.min.js");
const fs = require("fs");
const crypto = require("crypto");

const jsxSrc = fs.readFileSync("app.jsx", "utf8");
const appJs = Babel.transform(jsxSrc, { presets: [["react", { runtime: "classic" }]] }).code;
fs.writeFileSync("app.js", appJs);

const hashInput = [appJs, fs.readFileSync("index.html", "utf8"), fs.readFileSync("manifest.json", "utf8")].join("\n");
const hash = crypto.createHash("sha256").update(hashInput).digest("hex").slice(0, 10);

const swTemplate = fs.readFileSync("sw.template.js", "utf8");
fs.writeFileSync("sw.js", swTemplate.replace("__BUILD_HASH__", hash));

console.log(`app.js rebuilt (${appJs.length} chars), sw.js cache bumped to "missions-du-jour-${hash}"`);
