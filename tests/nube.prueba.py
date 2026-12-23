"""Prueba del asistente con la IA gratuita (X10), sin red: se finge la web pública y se simula el Worker de Cloudflare.
Comprueba que el texto de la IA no puede meter código, que solo se hacen acciones de la lista, que generar pide permiso,
que si la IA falla o tarda contesta la propia aplicación, y que las propuestas usan las cifras cambiadas en «Reglas»."""
import json, os, sys
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('sin comprobar: falta Playwright (pip install playwright && python -m playwright install chromium)'); sys.exit(77)
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
W = open(R + 'servicios/direccion.txt').read().strip()
ORIGEN = 'https://fd-fire.github.io'
resp, pedidas = {'v': None}, []


def ok(c, t):
    if not c: print('FALLA:', t); sys.exit(1)
    print('  ✔', t)


def worker(route):
    rq = route.request
    cab = {'Access-Control-Allow-Origin': ORIGEN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type'}
    if rq.method == 'OPTIONS': return route.fulfill(status=204, headers=cab)
    pedidas.append(rq.post_data or ''); st, cuerpo = resp['v']
    if st == 'abort': return route.abort()
    route.fulfill(status=st, headers={**cab, 'Content-Type': 'application/json'}, body=cuerpo)


def sitio(route):
    p = route.request.url.split('/Calendario-CPBV/')[-1].split('#')[0].split('?')[0] or 'index.html'; f = R + p
    route.fulfill(path=f) if os.path.isfile(f) else route.fulfill(status=404, body='')


J = lambda o: (200, json.dumps({'respuesta': json.dumps(o, ensure_ascii=False)}))
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 1300, 'height': 900}, service_workers='block'); g = c.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    c.route('**/*', lambda r: r.abort()); c.route(ORIGEN + '/**', sitio); c.route(W + '/**', worker); c.route(W, worker)
    g.goto(ORIGEN + '/Calendario-CPBV/index.html'); g.wait_for_selector('.cal'); g.click('[data-abre="cpbv-2027-aprobado"]'); g.wait_for_timeout(300); g.click('#b-as')
    ok('IA gratuita' in g.inner_text('#as-pie'), 'avisa antes de preguntar de que lo que no sabe va a una IA gratuita')

    def dice(q, r, espera=1500):
        resp['v'] = r; n = len(pedidas); g.fill('#as-q', q); g.click('#as-f button'); g.wait_for_timeout(espera)
        return len(pedidas) - n, g.locator('.msg').last.inner_text()
    Q = 'cuéntame algo de los bomberos de Valencia'
    n, t = dice('¿Quién trabaja en Navidad?', J({'texto': 'x'})); ok(n == 0 and 'turno' in t, 'lo que sabe la aplicación no sale a la red')
    n, t = dice(Q, J({'texto': '<img src=x onerror="window.mal=1"><script>window.mal=2</script> hola', 'accion': None})); ok(n == 1 and 'hola' in t and not g.evaluate('window.mal'), 'el texto de la IA no puede meter código')
    n, t = dice(Q, J({'texto': 'Abro el de 2026', 'accion': {'tipo': 'abrir_calendario', 'id': 'cpbv-2026'}})); g.wait_for_timeout(300); ok(g.inner_text('#a-nombre') == 'Firmado 2026', 'abre un calendario si la IA lo pide')
    n, t = dice(Q, J({'texto': 'Lo borro', 'accion': {'tipo': 'borrar', 'id': 'cpbv-2027-recomendado'}})); ok(g.locator('.msg').last.locator('[data-acc-si]').count() == 0, 'una acción fuera de la lista no se ofrece ni se hace')
    n, t = dice(Q, J({'texto': 'Voy', 'accion': {'tipo': 'ir', 'pagina': 'constructor'}})); ok(g.locator('.msg').last.locator('[data-acc-si]').count() == 0 and not err, 'no acepta páginas que no existen')
    n, t = dice(Q, J({'texto': 'Día', 'accion': {'tipo': 'ver_dia', 'fecha': '2027-02-31'}})); ok('31 de febrero' not in t, 'no acepta fechas imposibles')
    antes = g.evaluate("localStorage.getItem('cpbv-calendarios-v1')")
    n, t = dice(Q, J({'texto': 'Genero 2028', 'accion': {'tipo': 'generar', 'anyo': 2028, 'cuantos': 1}})); ok(g.locator('.msg').last.locator('[data-acc-si]').count() == 1 and g.evaluate("localStorage.getItem('cpbv-calendarios-v1')") == antes and g.locator('#g-parar:visible').count() == 0, 'generar solo se ofrece: no arranca hasta aceptarlo')
    g.locator('.msg').last.locator('[data-acc-no]').click()
    for r, que in (((502, '{"error":"ia"}'), 'error'), ((200, '{"error":"vacia"}'), 'respuesta vacía'), (('abort', ''), 'corte de red')):
        k0 = g.inner_text('#as-log').count('Te contesto con lo que sé yo'); n, t = dice(Q, r); ok(g.inner_text('#as-log').count('Te contesto con lo que sé yo') == k0 + 1, f'si la IA falla ({que}) contesta la aplicación')
    n, t = dice(Q, (429, '{"error":"limite"}')); ok('muchas preguntas seguidas' in g.inner_text('#as-log'), 'si se pasa del límite lo dice')
    g.click('#as-x')
    # Las propuestas del asistente usan las cifras cambiadas en «Reglas»
    g.evaluate("location.hash='reglas'"); g.wait_for_timeout(200); g.fill('[data-p="maxMes"]', '5'); g.press('[data-p="maxMes"]', 'Tab'); g.wait_for_timeout(200)
    g.evaluate("location.hash='inicio'"); g.wait_for_timeout(200); g.click('[data-abre="cpbv-2027-aprobado"]'); g.wait_for_timeout(300); g.click('#b-as')
    resp['v'] = J({'texto': 'x'}); g.fill('#as-q', 'cambia el 5 de mayo por el 7 de mayo'); g.click('#as-f button'); g.wait_for_function("/Antes/.test(document.getElementById('as-log').lastElementChild.innerText)", timeout=60000); t = g.locator('.msg').last.inner_text()
    ok('guardias en el mes' not in t.split('Arregla:')[-1].split('Estropea')[0], 'una propuesta no presenta como arreglado lo que la cifra cambiada sigue marcando')
    ok(not err, 'sin errores de JavaScript ' + '; '.join(err[:3])); b.close()
