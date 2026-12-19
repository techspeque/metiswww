import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import MarkdownIt from "markdown-it";
import GithubSlugger from "github-slugger";
import { renderMermaidSVG } from "beautiful-mermaid";
import { withBase } from "./consts";
import { source } from "./source";

const revision = execFileSync("git", ["-C", source, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const upstream = `https://github.com/techspeque/metis/blob/${revision}`;
const labels: Record<string,string> = {
  README: "Overview", quickstart: "Quick start", workflow: "Project workflow",
  routing: "Agents & models", protocol: "Session protocol", troubleshooting: "Troubleshooting",
  commands: "Command guide", cli: "CLI reference", configuration: "Configuration", templates: "Templates"
};
const files = readdirSync(`${source}/docs`).filter(file => file.endsWith(".md"));
const order = (file:string) => Object.keys(labels).indexOf(file.slice(0,-3)) + 1 || Infinity;
files.sort((a,b) => order(a)-order(b));
const route = (file:string) => withBase(file === "README.md" ? "docs/" : `docs/${file.slice(0,-3)}/`);

function href(value:string) {
  if (/^(#|[a-z]+:)/i.test(value)) return value;
  const [file, hash] = value.replace(/^\.\//,"").split("#");
  if (files.includes(file)) return route(file) + (hash ? `#${hash}` : "");
  if (value === "../README.md#install") return withBase("#install");
  if (value === "../README.md") return withBase("");
  return new URL(value, `${upstream}/docs/`).href;
}

// Keep raw HTML disabled. Only the renderer emits markup from upstream content.
const md = new MarkdownIt();
const rules = md.renderer.rules;
rules.link_open = (tokens,i,options,_,renderer) => {
  const link = href(String(tokens[i].attrGet("href")));
  tokens[i].attrSet("href", link);
  if (link.startsWith("http")) tokens[i].attrSet("rel","noopener");
  return renderer.renderToken(tokens,i,options);
};
rules.table_open = () => '<div class="scroll" tabindex="0"><table>';
rules.table_close = () => '</table></div>';
const fence = rules.fence!;
rules.fence = (tokens,i,options,env,renderer) => {
  if (tokens[i].info.trim() === "mermaid") {
    const diagram = renderMermaidSVG(tokens[i].content, {
      bg:"var(--color-bg)", fg:"var(--color-text)", line:"var(--color-muted)",
      font:"Space Grotesk", transparent:true
    }).replace(/@import[^)]*\);/g,"");
    return `<div class="diagram">${diagram}</div>`;
  }
  return `<div class="snippet">${fence(tokens,i,options,env,renderer)}</div>`;
};

export const docs = files.map(file => {
  const slug = file.slice(0,-3);
  const input = readFileSync(`${source}/docs/${file}`, "utf8").replace(/^<!--.*?-->\s*$/gm,"");
  const tokens = md.parse(input,{});
  const slugger = new GithubSlugger();
  const headings: {id:string; text:string; level:string}[] = [];
  for (const [i,token] of tokens.entries()) {
    // CLI commands live in table rows, so heading-only search misses e.g. `metis next`.
    if (slug === "cli" && token.type === "tr_open" && tokens[i+1]?.type === "td_open") {
      const text = tokens[i+2].children?.[0]?.content;
      if (text?.startsWith("metis ")) {
        const id = slugger.slug(`cmd-${text}`);
        token.attrSet("id",id);
        headings.push({id,text,level:"row"});
      }
    }
    if (token.type !== "heading_open") continue;
    const text = tokens[i+1].children!.map(child => child.content).join("");
    const id = slugger.slug(text);
    token.attrSet("id",id);
    headings.push({id,text,level:token.tag});
  }
  return {
    slug, url:route(file), title:headings[0].text, label:labels[slug] || headings[0].text,
    headings, github:`${upstream}/docs/${file}`, revision:revision.slice(0,7),
    html:md.renderer.render(tokens,md.options,{})
  };
});
