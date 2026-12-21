/* Intermediario entre la web del calendario y la IA de Cloudflare (Workers AI, plan gratuito).
   - Sin claves en la web: la IA se usa desde aquí, con el permiso «AI» de este Worker.
   - Coste cero: el plan gratuito no tiene tarjeta; al pasar del límite diario da error, no cobra.
   - No guarda nada. Solo acepta peticiones de la web del calendario y limita cuántas hace cada persona. */
const ORIGENES = ['https://fd-fire.github.io'];
const MODELO = '@cf/zai-org/glm-4.7-flash';
const VENTANA_MS = 10 * 60 * 1000, MAXIMO = 20; // 20 preguntas cada 10 minutos por conexión
const vistos = new Map();

const SISTEMA = `Eres el asistente de una aplicación web que revisa y genera calendarios anuales de guardias de bomberos (Consorcio Provincial de Bomberos de Valencia).
Contesta siempre en español de España, claro y breve (como mucho 6 frases), sin markdown, sin tablas y sin inventar nada.
Usa SOLO los DATOS DE LA APLICACIÓN de abajo. Si la respuesta no está en ellos, dilo y sugiere dónde mirarlo en la aplicación.
No digas que una regla se cumple o no si no lo dicen los datos: la revisión de la aplicación es la que manda.
Puedes pedir a la aplicación UNA acción de esta lista cerrada, si la persona la pide o ayuda a contestar:
- {"tipo":"abrir_calendario","id":"<id de la lista de calendarios>"}
- {"tipo":"ver_revision"}  (abre la revisión del calendario abierto)
- {"tipo":"ver_dia","fecha":"AAAA-MM-DD"}  (del año del calendario abierto)
- {"tipo":"ver_persona","subindice":"e31"}
- {"tipo":"ir","pagina":"calendarios|analisis|reglas|generador"}
- {"tipo":"generar","anyo":2028,"cuantos":1}  (crea calendarios nuevos; la persona lo confirma)
- {"tipo":"arreglar","id":"<id>"}  (crea una copia arreglada; la persona lo confirma)
Nunca cambies, borres ni subas nada por tu cuenta: no hay acciones para eso.
Responde SOLO con un objeto JSON de una línea, sin nada más: {"texto":"tu respuesta","accion":null} o con la acción en "accion".`;

export default {
  async fetch(req, env) {
    const origen = req.headers.get('Origin') || '', permitido = ORIGENES.includes(origen);
    const cors = { 'Access-Control-Allow-Origin': permitido ? origen : ORIGENES[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    const sal = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST' || !permitido) return sal({ error: 'origen' }, 403);
    const ip = req.headers.get('CF-Connecting-IP') || '?', ahora = Date.now(), L = (vistos.get(ip) || []).filter(t => ahora - t < VENTANA_MS);
    if (L.length >= MAXIMO) return sal({ error: 'limite' }, 429);
    L.push(ahora); vistos.set(ip, L); if (vistos.size > 5000) vistos.clear();
    let d; try { const t = await req.text(); if (t.length > 20000) return sal({ error: 'grande' }, 413); d = JSON.parse(t); } catch (e) { return sal({ error: 'formato' }, 400); }
    const pregunta = String(d.pregunta || '').slice(0, 600).trim(), contexto = String(d.contexto || '').slice(0, 12000);
    const hist = (Array.isArray(d.historial) ? d.historial : []).slice(-6).map(m => ({ role: m.de === 'yo' ? 'user' : 'assistant', content: String(m.texto || '').slice(0, 800) }));
    if (!pregunta) return sal({ error: 'vacia' }, 400);
    try {
      const r = await env.AI.run(MODELO, { messages: [{ role: 'system', content: SISTEMA + '\n\nDATOS DE LA APLICACIÓN:\n' + contexto }, ...hist, { role: 'user', content: pregunta }], max_tokens: 900, temperature: 0.2, chat_template_kwargs: { enable_thinking: false } });
      const m = r?.choices?.[0]?.message || {}, texto = String(r?.response ?? m.content ?? '').trim();
      // Si el modelo se queda pensando y no llega a escribir la respuesta, se avisa sin inventar nada.
      return sal(texto ? { respuesta: texto.slice(0, 4000) } : { error: 'vacia', fin: r?.choices?.[0]?.finish_reason || null, piensa: String(m.reasoning_content || m.reasoning || '').length });
    } catch (e) { return sal({ error: 'ia' }, 502); }
  },
};
