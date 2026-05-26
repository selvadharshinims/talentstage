// Placeholder favicon route — returns a 1x1 transparent PNG.
// Replace with real favicon at /public/favicon.ico.
const PNG_1X1_TRANSPARENT = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

export function GET() {
  return new Response(PNG_1X1_TRANSPARENT, {
    headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
  });
}
