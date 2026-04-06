import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

export interface Config {
  apiToken: string;
}

function findEnvFile(): string {
  // Try relative to the working directory first, then relative to this file
  const candidates = [
    resolve(process.cwd(), ".env"),
    resolve(dirname(fileURLToPath(import.meta.url)), "..", ".env"),
  ];
  for (const candidate of candidates) {
    try {
      readFileSync(candidate, "utf-8");
      return candidate;
    } catch {
      // continue
    }
  }
  throw new Error(
    "Could not find .env file. Ensure it exists in the project root."
  );
}

function parseEnvFile(path: string): Record<string, string> {
  const content = readFileSync(path, "utf-8");
  const vars: Record<string, string> = {};
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    // Strip optional "export " prefix
    const withoutExport = trimmed.startsWith("export ")
      ? trimmed.slice(7)
      : trimmed;
    const eqIndex = withoutExport.indexOf("=");
    if (eqIndex === -1) continue;
    const key = withoutExport.slice(0, eqIndex).trim();
    const value = withoutExport.slice(eqIndex + 1).trim();
    vars[key] = value;
  }
  return vars;
}

export function loadConfig(): Config {
  // Environment variable override takes priority
  const envToken = process.env.FIKEN_API_TOKEN;
  if (envToken) {
    return { apiToken: envToken };
  }

  const envPath = findEnvFile();
  const vars = parseEnvFile(envPath);
  const token = vars["api-token"] || vars["FIKEN_API_TOKEN"];

  if (!token) {
    throw new Error(
      'No API token found. Set FIKEN_API_TOKEN env var or add "api-token=<token>" to .env'
    );
  }

  return { apiToken: token };
}
