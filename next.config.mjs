import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 仓库目录名为中文，显式锁定根目录避免 Next 误判工作区根
  outputFileTracingRoot: __dirname,
  // 服务器自动部署先构建到 .next-build，成功后再换成 .next（scripts/auto-deploy.sh），构建失败不影响线上
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // public 静态资源默认只有 max-age=60，服务器带宽仅 4Mbps，
  // 必须为图片配置长缓存，否则每次访问都重新下载全部图片
  // 旧链接 /faculty 永久重定向到 /teachers，避免已分享的链接失效
  async redirects() {
    return [
      { source: `/teachers/${encodeURIComponent("秦老师")}`, destination: "/teachers/Justin", permanent: true },
      { source: "/faculty", destination: "/teachers", permanent: true },
      { source: "/faculty/:path*", destination: "/teachers/:path*", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*.webp",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/:path*.(png|jpg|jpeg|svg|ico|woff2?)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        // 卡片缩略图带内容哈希查询串（?v=<sha256>），放在通用 .webp 规则之后覆盖为 1 年强缓存
        source: "/teachers/cards/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
