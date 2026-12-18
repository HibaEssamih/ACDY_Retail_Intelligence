export default {
  devIndicators: false,

  outputFileTracingIncludes: {
    "/api": ["./migration.sql"],
  },

  async rewrites() {
    return [
      {
        source: "/:path*",
        destination: "/",
      },
    ];
  },
};