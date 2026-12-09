export function GET() {
  const production =
    import.meta.env.SITE_ENV === 'production' && import.meta.env.SITE;
  const body = production
    ? `User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap-index.xml', import.meta.env.SITE).href}\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
