import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const hasCustomDomain =
  Boolean(process.env.CUSTOM_DOMAIN) ||
  fs.existsSync(path.join(process.cwd(), "public", "CNAME"));
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1] || "SaveMore";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: process.env.GITHUB_ACTIONS && !hasCustomDomain ? `/${repoName}` : "",
};

export default nextConfig;
