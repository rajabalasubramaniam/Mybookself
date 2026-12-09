export default function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.mybookself.com'
  return ['', '/demo', '/events', '/writers', '/publishers', '/reviews', '/privacy', '/terms'].map((p) => ({ url: base + p, lastModified: new Date() }))
}
