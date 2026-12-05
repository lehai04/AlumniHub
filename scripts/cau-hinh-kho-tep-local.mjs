import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client,
} from "@aws-sdk/client-s3";

let local = parseEnv(readFileSync(".env", "utf8"));
const database = new URL(local.DATABASE_URL ?? "");
if (
  local.APP_ENV !== "dev" ||
  !["127.0.0.1", "localhost", "[::1]"].includes(database.hostname)
) {
  throw new Error(
    "Local storage setup requires the dev environment and a loopback database.",
  );
}
const endpoint = "http://127.0.0.1:19000";
if (local.MEDIA_S3_BUCKET && local.MEDIA_S3_ENDPOINT !== endpoint) {
  console.log("Using the existing configured media storage.");
  process.exit(0);
}
const values = {
  MEDIA_S3_BUCKET: "alumni-community",
  MEDIA_S3_REGION: "us-east-1",
  MEDIA_S3_ENDPOINT: endpoint,
  MEDIA_S3_PATH_STYLE: "true",
  AWS_ACCESS_KEY_ID:
    local.AWS_ACCESS_KEY_ID || `alumni${randomBytes(10).toString("hex")}`,
  AWS_SECRET_ACCESS_KEY:
    local.AWS_SECRET_ACCESS_KEY || randomBytes(32).toString("hex"),
};
if (!local.MEDIA_S3_BUCKET) {
  appendFileSync(
    ".env",
    `\n# Private media storage for local development\n${Object.entries(values)
      .map(([key, value]) => `${key}=${value}`)
      .join("\n")}\n`,
  );
  local = parseEnv(readFileSync(".env", "utf8"));
}
const result = spawnSync(
  "docker",
  [
    "compose",
    "--env-file",
    ".env",
    "-f",
    "compose.storage.local.yaml",
    "up",
    "-d",
  ],
  { stdio: "inherit" },
);
if (result.status !== 0)
  throw new Error("Could not start local media storage.");
const client = new S3Client({
  region: local.MEDIA_S3_REGION,
  endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId: local.AWS_ACCESS_KEY_ID,
    secretAccessKey: local.AWS_SECRET_ACCESS_KEY,
  },
  requestChecksumCalculation: "WHEN_REQUIRED",
});
try {
  for (let attempt = 0; ; attempt++) {
    try {
      const health = await fetch(`${endpoint}/minio/health/ready`, {
        signal: AbortSignal.timeout(2000),
      });
      if (health.ok) break;
    } catch {
      /* Wait for the new container to become ready. */
    }
    if (attempt >= 20)
      throw new Error("Local media storage did not become ready.");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  try {
    await client.send(new HeadBucketCommand({ Bucket: local.MEDIA_S3_BUCKET }));
  } catch (error) {
    if (error.$metadata?.httpStatusCode !== 404) throw error;
    await client.send(
      new CreateBucketCommand({ Bucket: local.MEDIA_S3_BUCKET }),
    );
  }
  console.log(
    "Private local media storage is ready; files persist in its Docker volume.",
  );
} finally {
  client.destroy();
}
