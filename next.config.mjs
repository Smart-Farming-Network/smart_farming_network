/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: ["res.cloudinary.com", "play.google.com", "developer.apple.com"].map((hostname) => ({
            protocol: "https",
            hostname,
        })),
    },
};

export default nextConfig;
