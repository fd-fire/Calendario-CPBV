"""Lectura del cuadrante con la plantilla del calendario oficial de 2027 (IDT.2027.01): una sola fila de vacaciones por mes.
Se dibuja la hoja con tests/hoja_oficial.py y se sube a la aplicación como imagen y como PDF con texto. Se omite si no está Playwright."""
import json, os, sys, shutil, tempfile, threading, functools, subprocess, http.server
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('omitida: falta playwright'); sys.exit(0)
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, '..'); sys.path.insert(0, AQUI)
from hoja_oficial import html
TMP = tempfile.mkdtemp(); APP = os.path.join(TMP, 'index.html')
subprocess.run(['node', os.path.join(RAIZ, 'scripts', 'construir.js'), '--pruebas', APP], check=True, capture_output=True)
shutil.copytree(os.path.join(RAIZ, 'vendor'), os.path.join(TMP, 'vendor'))  # el lector de PDF, sin internet
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=TMP))
threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}/index.html'
MU = json.load(open(os.path.join(RAIZ, 'datos', 'cpbv-2027-aprobado.json')))  # el firmado IDT.2027.01
def ok(c, t):
    if not c: print('FALLA:', t); srv.shutdown(); sys.exit(1)
    print('  ✔', t)
clave = lambda L: sorted((v['turno'], v['ini'], v['fin']) for v in L)
with sync_playwright() as p:
    b = p.chromium.launch(); err = []
    h = b.new_page(viewport={'width': 1260, 'height': 900}, device_scale_factor=2); h.set_content(html(MU)); h.wait_for_timeout(200)
    png = os.path.join(TMP, 'hoja.png'); h.locator('body').screenshot(path=png, type='png')
    pdf = os.path.join(TMP, 'Calendario General Guardias 2027 IDT.pdf'); h.pdf(path=pdf, format='A3', landscape=True, print_background=True, scale=.9)
    h2 = b.new_page(viewport={'width': 1260, 'height': 900}, device_scale_factor=1); h2.set_content(html(MU)); h2.wait_for_timeout(200)
    peq = os.path.join(TMP, 'hoja-movil.jpg'); h2.locator('body').screenshot(path=peq, type='jpeg', quality=80)
    g = b.new_page(viewport={'width': 1300, 'height': 900}); g.on('pageerror', lambda e: err.append(str(e)))
    mios = lambda: json.loads(g.evaluate("localStorage.getItem('cpbv-calendarios-v1')||'[]'"))
    g.goto(URL); g.wait_for_selector('.cal')
    def sube(f, que):
        g.evaluate("location.hash='inicio'"); g.wait_for_timeout(150); g.set_input_files('#fich', f)
        g.wait_for_selector('.leido, .nota.error', timeout=90000)
        ok(not g.locator('#lectura .nota.error').count(), f'{que}: lo reconoce (antes decía «no parece el general de guardias») · {g.inner_text("#lectura")[:120]!r}')
        dud = set(g.evaluate("[...document.querySelectorAll('[data-duda]')].map(x=>x.dataset.duda)")); fal = [x.get_attribute('data-fallas') for x in g.locator('[data-fallas]:checked').all()]
        if g.locator('#l-todas').count(): g.click('#l-todas')
        g.click('#l-ok'); g.wait_for_timeout(300); k = mios()[-1]
        mal = [f't{i}' for i in range(365) if k['titular'][i] != MU['titular'][i]] + [f'r{i}' for i in range(365) if (k['refuerzo'][i] or '') != (MU['refuerzo'][i] or '')]
        return k, mal, dud, fal
    # 1. PDF con texto (como los que manda el servicio): se lee el texto, sin dudas
    k, mal, dud, fal = sube(pdf, 'PDF con texto')
    ok(k['anyo'] == 2027 and not mal and not dud, f'PDF con texto: turnos y refuerzos exactos y sin casillas dudosas ({len(mal)} fallos, {len(dud)} dudas)')
    ok(clave(k['vacaciones']) == clave(MU['vacaciones']), 'PDF con texto: los 18 periodos de vacaciones exactos')
    ok(sorted(fal) == sorted(MU['fallas']['turnos']), f'PDF con texto: los turnos de Fallas salen de la nota ({fal})')
    ok(k.get('estado') == 'aprobado', 'un PDF del servicio se propone como firmado')
    ok(k['fallas'].get('inicio') == 19 and k['fallas'].get('horas') == 12, f'PDF con texto: guarda el horario de Fallas de la nota, de 19:00 a 7:00 ({k["fallas"]})')
    g.reload(); g.wait_for_timeout(800); g.evaluate("location.hash='inicio'"); g.wait_for_selector('.cal'); g.evaluate("document.querySelectorAll('#v-inicio details.mas').forEach(d => d.open = true)"); g.click(f'[data-abre="{k["id"]}"]'); g.wait_for_timeout(300)
    ok('3 normas incumplidas' in g.inner_text('#estado') and '19:00' in g.inner_text('#v-revision'), 'tras recargar, el subido sale igual que el firmado: 3 normas, con d33 a 11 h de Fallas')
    # 2. Imagen grande (captura o foto buena)
    k, mal, dud, fal = sube(png, 'Imagen')
    ok(k['anyo'] == 2027 and not [x for x in mal if x not in dud] and len(mal) <= 3, f'Imagen: se lee bien ({len(mal)} fallos, todos avisados)')
    ok(clave(k['vacaciones']) == clave(MU['vacaciones']), f'Imagen: los 18 periodos de vacaciones ({len(k["vacaciones"])})')
    # 3. Imagen pequeña, como la que se hace con el móvil
    k, mal, dud, fal = sube(peq, 'Imagen pequeña')
    ok(k['anyo'] == 2027 and not [x for x in mal if x not in dud], f'Imagen pequeña: lo que no se lee bien sale como duda ({len(mal)} fallos, {len(dud)} dudas)')
    ok(not err, 'sin errores de JavaScript: ' + '; '.join(err[:3]))
    b.close()
srv.shutdown()
