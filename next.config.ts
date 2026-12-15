import type { NextConfig } from "next";
import { documentRobotsHeaders } from "./lib/documents";

// Images renamed to descriptive, SEO-friendly paths. The old URLs were public in
// production, so they redirect permanently (308) to keep links and any index signals.
const renamedImages: Record<string, string> = {
  "/images/ceo.png": "/images/about/giovanni-carlo-palumbo-founder-nitricx.png",
  "/images/market_berverage.png": "/images/blog/functional-beverage-market-growth.png",
  "/images/s7_works.png": "/images/blog/why-s7-works-nitric-oxide-booster.png",
  "/images/plants.png": "/images/ingredients/nitricx-s7-plant-based-blend-ingredients.png",
  "/images/performance.png": "/images/products/nitricx-performance-drink-12-oz-can.png",
  "/images/coco.png": "/images/products/nitricx-coconut-12-oz-can.png",
  "/images/blue.png": "/images/products/nitricx-blue-raspberry-12-oz-can.png",
  "/images/black.png": "/images/products/nitricx-black-cherry-12-oz-can.png",
  "/images/grape.png": "/images/products/nitricx-grape-12-oz-can.png",
  "/images/flavors/coconut.png": "/images/products/nitricx-coconut-12-oz-can-flavor-label.png",
  "/images/flavors/blueberry.png": "/images/products/nitricx-blue-raspberry-12-oz-can-flavor-label.png",
  "/images/flavors/black.png": "/images/products/nitricx-black-cherry-12-oz-can-flavor-label.png",
  "/images/flavors/grape.png": "/images/products/nitricx-grape-12-oz-can-flavor-label.png",
};

const nextConfig: NextConfig = {
  // Production runs the standalone server (node server.js) inside Docker on AWS EC2.
  // See Dockerfile and docs/audits/DEPLOY_RUNBOOK.md.
  output: "standalone",
  poweredByHeader: false,
  // public/ files default to "max-age=0", so every visit re-requests multi-MB PNGs and
  // the hero video. File names are not content-hashed, so cache for a day (not "immutable")
  // and serve stale while revalidating for a week: a replaced file shows up within 24 h.
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return [
      { source: "/images/:path*", headers: cache },
      { source: "/video.mp4", headers: cache },
      { source: "/video-poster.webp", headers: cache },
      { source: "/og-image.jpg", headers: cache },
      // Documents center (DOC-001): X-Robots-Tag for document files and covers, from the
      // catalog policy in lib/documents.ts (investor documents: noindex). Not access control.
      ...documentRobotsHeaders(),
    ];
  },
  async redirects() {
    return Object.entries(renamedImages).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
  },
};

export default nextConfig;
