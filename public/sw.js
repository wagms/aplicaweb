// Sem cache de dados: o app precisa de rede para mostrar o que é verdade.
// Este worker existe para o navegador reconhecer o app como instalável.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
