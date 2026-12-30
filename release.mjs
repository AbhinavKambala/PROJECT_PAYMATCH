import { readFileSync, writeFileSync, cpSync, mkdirSync } from "node:fs";
const pkgs = [
  "@fontsource-variable/inter",
  "lucide-react",
  "papaparse",
  "react",
  "react-dom",
  "scheduler",
];
const licenses = pkgs
  .map(
    (name) =>
      name + "\n\n" + readFileSync("node_modules/" + name + "/LICENSE", "utf8"),
  )
  .join("\n\n");
writeFileSync("dist/THIRD-PARTY.txt", licenses);
if (!process.argv.includes("--dist-only")) {
  // Keep a ready-to-publish build for GitHub Pages branch deployment.
  mkdirSync("docs", { recursive: true });
  cpSync("dist", "docs", { recursive: true });
}
