const fs = require("node:fs");
const path = require("node:path");
const pug = require("pug");

const root = path.join(__dirname, "..");

const indexHtml = pug.renderFile(path.join(root, "templates", "index.pug"));
fs.writeFileSync(path.join(root, "public", "index.html"), indexHtml);

const aboutHtml = pug.renderFile(path.join(root, "templates", "about.pug"));
fs.writeFileSync(path.join(root, "public", "about.html"), aboutHtml);
