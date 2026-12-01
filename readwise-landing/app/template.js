"use client";
// Re-mounts on every page change: a short fade so pages do not pop in.
export default function Template({ children }) {
  return <div className="page-in">{children}</div>;
}
