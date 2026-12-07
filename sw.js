// O site continua sempre online-first; nenhuma página pública é guardada em cache.
const OFFLINE_HTML = `<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#081421">
<title>Sem conexão | Hyperbórea</title>
<style>
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#081421; color:#FEF9EF; font:1rem/1.5 system-ui,sans-serif; }
  main { max-width:28rem; padding:2rem; }
  h1 { font:2.25rem Georgia,serif; }
  a { display:inline-block; margin-top:.75rem; color:#F7AE08; text-underline-offset:.2em; }
  a:focus-visible { outline:2px solid #F7AE08; outline-offset:.4em; }
</style>
<main>
  <p>HYPERBÓREA</p>
  <h1>Você está sem conexão</h1>
  <p>Conecte-se à internet para abrir o site da agência.</p>
  <a href="/">Tentar novamente</a>
</main>
</html>`;

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !["/", "/index.html"].includes(url.pathname)) return;

  event.respondWith(fetch(request).catch(() => new Response(OFFLINE_HTML, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  })));
});
