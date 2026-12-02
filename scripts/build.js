const fs = require("node:fs");
const path = require("node:path");
const pug = require("pug");

const root = path.join(__dirname, "..");

const indexHtml = pug.renderFile(path.join(root, "templates", "index.pug"));
fs.writeFileSync(path.join(root, "public", "index.html"), indexHtml);

const aboutHtml = pug.renderFile(path.join(root, "templates", "about.pug"));
fs.writeFileSync(path.join(root, "public", "about.html"), aboutHtml);

const profileHtml = pug.renderFile(path.join(root, "templates", "profile.pug"));
fs.writeFileSync(path.join(root, "public", "profile.html"), profileHtml);

const cartHtml = pug.renderFile(path.join(root, "templates", "cart.pug"));
fs.writeFileSync(path.join(root, "public", "cart.html"), cartHtml);

const specimensHtml= pug.renderFile(path.join(root, "templates", "specimens.pug"));
fs.writeFileSync(path.join(root, "public", "specimens.html"), specimensHtml);