import path from "node:path";
import type { NextConfig } from "next";
import createMDX from "@next/mdx";

// A static export has no server for next/image to optimize images on, so images are served as they are.
const nextConfig: NextConfig = { output: "export", images: { unoptimized: true } };

// Turbopack can pass plugins to the MDX loader only by name, and the loader resolves a name from each
// .mdx file's folder, so the project's own plugin is given by its absolute path.
const withMDX = createMDX({ options: { remarkPlugins: [path.resolve("src/lib/remark-reading.mjs")] } });

export default withMDX(nextConfig);
