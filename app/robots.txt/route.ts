import {SITE_ORIGIN} from '../../lib/publication';
export const dynamic='force-dynamic';
// The studio is a public shell with noindex. Crawlers must be able to read that directive.
// Private project data and mutations still require authentication; API crawl restrictions stay intact.
export function GET(){return new Response(`User-agent: *\nAllow: /\nAllow: /api/hub/image\nDisallow: /api/hub/\nDisallow: /api/cron/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`,{headers:{'Content-Type':'text/plain; charset=utf-8'}});}
