import type { NextConfig } from "next";
import createMDX from "@next/mdx";

// A static export has no server for next/image to optimize images on, so images are served as they are.
const nextConfig: NextConfig = { output: "export", images: { unoptimized: true } };

const withMDX = createMDX({});

export default withMDX(nextConfig);
