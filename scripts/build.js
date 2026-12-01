const fs = require("node:fs");
const path = require("node:path");
const pug = require("pug");

const root = path.join(__dirname, "..");
const html = pug.renderFile(path.join(root, "templates", "index.pug"));
fs.writeFileSync(path.join(root, "public", "index.html"), html);
