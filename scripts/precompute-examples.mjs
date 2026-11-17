/*
 * Turns each example PDF into the parser's output, so the demo's examples
 * work whether or not the parser is up.
 *
 *   node scripts/precompute-examples.mjs <pdf-dir>
 *
 * Reads src/data/examples.json, finds each example's PDF in <pdf-dir>, checks
 * it is the file the credit was written for, and asks the parser for the JATS
 * archive (the XML with its figures beside it). Writes the archives to
 * public/examples/<key>.jats.zip, and src/data/example-results.json saying which
 * parser profile made each one.
 *
 * The parser is at PARSER_BASE_URL, default http://localhost:8080/api. It is
 * asked for PARSER_PROFILE, default `recommended`: a name that tracks whichever
 * profile the parser currently recommends, so the results record both the name
 * asked for and the profile it resolved to.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const EXAMPLES_PATH = path.join(ROOT, "src/data/examples.json");
const RESULTS_PATH = path.join(ROOT, "src/data/example-results.json");
const OUTPUT_DIR = path.join(ROOT, "public/examples");

const PARSER_BASE_URL = (
  process.env.PARSER_BASE_URL || "http://localhost:8080/api"
).replace(/\/$/, "");

const PARSER_PROFILE = process.env.PARSER_PROFILE || "recommended";

const JATS_ZIP_MEDIA_TYPE = "application/vnd.jats+xml+zip";
const PROFILE_HEADER = "x-sciencebeam-profile";
const PROFILE_DIGEST_HEADER = "x-sciencebeam-profile-digest";
const PROFILE_REQUESTED_HEADER = "x-sciencebeam-profile-requested";

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function convert(pdfBytes, fileName) {
  const body = new FormData();
  body.append(
    "input",
    new Blob([pdfBytes], { type: "application/pdf" }),
    fileName,
  );
  const url = new URL(`${PARSER_BASE_URL}/convert`);
  url.searchParams.set("profile", PARSER_PROFILE);
  const response = await fetch(url, {
    method: "POST",
    headers: { Accept: JATS_ZIP_MEDIA_TYPE },
    body,
  });
  if (!response.ok) {
    throw new Error(
      `${fileName}: the parser answered ${response.status}: ${await response.text()}`,
    );
  }
  return {
    bytes: Buffer.from(await response.arrayBuffer()),
    profileRequested: response.headers.get(PROFILE_REQUESTED_HEADER),
    profile: response.headers.get(PROFILE_HEADER),
    profileDigest: response.headers.get(PROFILE_DIGEST_HEADER),
  };
}

async function main() {
  const pdfDir = process.argv[2];
  if (!pdfDir) {
    throw new Error("usage: node scripts/precompute-examples.mjs <pdf-dir>");
  }
  const { examples } = JSON.parse(await readFile(EXAMPLES_PATH, "utf8"));
  await mkdir(OUTPUT_DIR, { recursive: true });

  const results = {};
  for (const example of examples) {
    const pdfBytes = await readFile(path.join(pdfDir, example.source.file));
    if (sha256(pdfBytes) !== example.source.sha256) {
      throw new Error(
        `${example.source.file} is not the file ${example.key}'s credit was written for`,
      );
    }
    console.log(`${example.key}: converting ${example.source.file}`);
    const result = await convert(pdfBytes, example.source.file);
    const outputFile = `examples/${example.key}.jats.zip`;
    await writeFile(path.join(ROOT, "public", outputFile), result.bytes);
    results[example.key] = {
      file: outputFile,
      mediaType: JATS_ZIP_MEDIA_TYPE,
      sha256: sha256(result.bytes),
      profileRequested: result.profileRequested,
      profile: result.profile,
      profileDigest: result.profileDigest,
    };
  }

  await writeFile(RESULTS_PATH, JSON.stringify(results, null, 2) + "\n");
  console.log(`wrote ${Object.keys(results).length} examples`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
