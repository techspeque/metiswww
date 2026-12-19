import { readdirSync, readFileSync } from "node:fs";
import { parse } from "parse5";
import config from "../astro.config.mjs";

const pages = new Map();
for (const file of readdirSync("dist", { recursive: true }).filter(f => f.endsWith(".html"))) {
  const path = `${config.base}/${file.replace(/index\.html$/, "")}`;
  const ids = new Set(), links = [];
  function visit(node) {
    for (const {name,value} of node.attrs ?? []) {
      if (name === "id") ids.add(value);
      if (node.tagName === "a" && name === "href") links.push(value);
    }
    node.childNodes?.forEach(visit);
  }
  visit(parse(readFileSync(`dist/${file}`, "utf8")));
  pages.set(path, {ids,links});
}
const broken = new Set();
for (const [path,{links}] of pages) {
  for (const link of links) {
    const url = new URL(link, config.site + path);
    if (url.origin !== config.site) continue;
    const target = pages.get(url.pathname);
    if (!target || (url.hash && !target.ids.has(decodeURIComponent(url.hash.slice(1))))) {
      broken.add(`${path} → ${link}`);
    }
  }
}
if (broken.size) throw new Error(`Broken links:\n${[...broken].join("\n")}`);
console.log(`Checked internal links and fragments across ${pages.size} pages.`);
