export default function manifest() {
  return {
    name: "MyBookSelf",
    short_name: "MyBookSelf",
    description: "Know every book you own.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FFF8F1",
    theme_color: "#123524",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
