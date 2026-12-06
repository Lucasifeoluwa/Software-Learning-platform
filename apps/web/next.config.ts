import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@software-learning/shared", "@software-learning/learning-content"]
};

export default nextConfig;
