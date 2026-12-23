// Swagger interface assets are loaded from unpkg, so the docs page has no bundler interop issues and no client-side bundle weight.
// The version is pinned to match the OpenAPI 3.1 support that the spec relies on.
const SWAGGER_UI_VERSION = '5.32.14';

const DOCS_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Route docs: Swagger interface</title>
    <link rel="preconnect" href="https://unpkg.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://unpkg.com/swagger-ui-dist@${SWAGGER_UI_VERSION}/swagger-ui.css"
    />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@${SWAGGER_UI_VERSION}/swagger-ui-bundle.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#swagger-ui' });
      };
    </script>
  </body>
</html>`;

/**
 * Swagger interface for the OpenAPI document at /api/openapi.json.
 *
 * @returns The Swagger interface HTML page.
 */
export function GET(): Response {
  return new Response(DOCS_HTML, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
