import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Dossier } from "./types.ts";
import { slugify } from "./text.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const dossierDir = path.join(root, "data", "dossiers");

export function dossierPath(company: string, role: string): string {
  return path.join(dossierDir, `${slugify(company, role)}.json`);
}

export function loadDossier(company: string, role: string): Dossier | null {
  try {
    return JSON.parse(readFileSync(dossierPath(company, role), "utf8")) as Dossier;
  } catch {
    return null;
  }
}

export function saveDossier(dossier: Dossier): void {
  mkdirSync(dossierDir, { recursive: true });
  writeFileSync(path.join(dossierDir, `${dossier.slug}.json`), JSON.stringify(dossier, null, 2));
}

export function requireDossier(company: string, role: string): { ok: true; dossier: Dossier } | { ok: false; error: string } {
  const dossier = loadDossier(company, role);
  if (!dossier) return { ok: false, error: "No dossier for that company and role. Call save_seed first." };
  return { ok: true, dossier };
}
