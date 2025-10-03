import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    "lib": ["dom", "es2020", "DOM.Iterable"],
    "jsx": "react-jsx",
    experimental: {
        reactCompiler: true,
    },
};

export default nextConfig;
