// Recompile app.jsx -> app.js (plain JS, no runtime Babel needed on the phone).
// Run after editing app.jsx:   node build.js
global.window = global;
const Babel = require("./tools/babel.min.js");
const fs = require("fs");

const src = fs.readFileSync("app.jsx", "utf8");
const out = Babel.transform(src, { presets: [["react", { runtime: "classic" }]] }).code;
fs.writeFileSync("app.js", out);
console.log("app.js rebuilt (" + out.length + " chars)");
