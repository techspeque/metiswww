import { resolve } from "node:path";
import { existsSync } from "node:fs";

export const source = resolve(process.env.METIS_SOURCE || "../metis");
if (!existsSync(`${source}/docs/README.md`)) {
  throw new Error("Missing Metis docs. Clone techspeque/metis into ../metis or set METIS_SOURCE to its checkout.");
}
