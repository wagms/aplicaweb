const SCRIPT = `
try {
  var t = localStorage.getItem('aplicaweb:tema');
  if (t === 'claro' || t === 'escuro') document.documentElement.dataset.tema = t;
} catch (e) {}
`

/** Roda antes da primeira pintura para o app nunca piscar branco no escuro. */
export function ScriptTema() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
}
