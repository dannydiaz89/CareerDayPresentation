import { existsSync } from "node:fs";
import { join } from "node:path";
import { config as loadDotenv } from "dotenv";

const envFileCandidates = [join(process.cwd(), ".env"), join(process.cwd(), "..", ".env")];

for (const path of envFileCandidates) {
  if (existsSync(path)) {
    loadDotenv({ path, override: false });
  }
}
