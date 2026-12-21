"""Prueba de la aplicación en un navegador real (Playwright). Se omite si no está instalado."""
import json, os, sys, tempfile
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('omitida: falta playwright'); sys.exit(0)
URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
def ok(c, t):
    if not c: print('FALLA:', t); sys.exit(1)
    print('  ✔', t)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 1300, 'height': 900}, accept_downloads=True); g = c.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto(URL); g.wait_for_selector('.cuad')
    ok('Todo correcto' in g.inner_text('#estado'), 'abre con el recomendado y sin puntos pendientes')
    ok(g.locator('.cuad tr.t td[data-i]').count() == 365, 'dibuja los 365 días')
    g.select_option('#cal', 'cpbv-2027-aprobado'); ok('2 normas incumplidas' in g.inner_text('#estado'), 'el aprobado sale con 2 normas incumplidas')
    g.click('text=Revisión'); g.locator('summary', has_text='Mínimo 12 h').click(); ok('48 h seguidas' in g.inner_text('#v-revision'), 'la revisión explica las 48 h seguidas')
    g.locator('#v-revision .ir:visible').first.click(); g.wait_for_selector('#ficha:not([hidden])'); ok('c23' in g.inner_text('#ficha'), 'del aviso se salta al día')
    g.select_option('#cal', 'cpbv-2027-recomendado'); g.locator('.cuad tr.t td[data-i="20"]').click(); antes = g.input_value('#e-t'); otro = 'A' if antes != 'A' else 'B'; g.select_option('#e-t', otro); g.wait_for_timeout(200)
    ok('Copia de' in g.locator('#cal option:checked').inner_text(), 'editar crea una copia'); ok('Todo correcto' not in g.inner_text('#estado'), 'la revisión reacciona al cambio')
    g.click('#cierra'); g.click('#deshacer'); ok('Todo correcto' in g.inner_text('#estado'), 'deshacer recupera el estado'); g.reload(); g.wait_for_selector('.cuad'); ok(g.locator('#cal option', has_text='Copia de').count() == 1, 'la copia sigue tras recargar')
    with g.expect_download() as d: g.click('#x-excel')
    f = os.path.join(tempfile.mkdtemp(), 'x.xlsx'); d.value.save_as(f); ok(open(f, 'rb').read(2) == b'PK' and os.path.getsize(f) > 20000, 'exporta Excel')
    g.select_option('#ver', 'e31'); ok(g.locator('.cuad .yo').count() == 64, 'el subíndice e31 ve sus 64 guardias')
    with g.expect_download() as d: g.click('#x-ics')
    t = open(d.value.path(), encoding='utf8').read(); ok(t.count('SUMMARY:Guardia') == 60 and t.count('SUMMARY:Refuerzo') == 4 and t.count('Vacaciones') == 3, 'calendario personal con 60 guardias, 4 refuerzos y 3 vacaciones')
    m = os.path.join(tempfile.mkdtemp(), 'malo.json'); open(m, 'w').write('{"id":"<img src=x onerror=alert(1)>","anyo":2027}'); g.set_input_files('#abrir', m); g.wait_for_timeout(150); ok('no es un calendario' in g.inner_text('#tip'), 'rechaza un fichero que no es un calendario')
    trampa = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'datos', 'cpbv-2027-aprobado.json'))); trampa.update(nombre='<img src=x onerror=window.mal=1>', reglas={'descansoSemanalH': 0, 'descansoMinH': 0}, fallas={'turnos': '<b>x'})
    m = os.path.join(tempfile.mkdtemp(), 'trampa.json'); json.dump(trampa, open(m, 'w')); g.set_input_files('#abrir', m); g.wait_for_timeout(250); ok('2 normas incumplidas' in g.inner_text('#estado') and not g.evaluate('window.mal'), 'un fichero importado no puede relajar normas ni meter código')
    g.reload(); g.wait_for_selector('.cuad')
    g.click('.nav >> text=Generar'); g.select_option('#g-intentos', 'rapido'); g.click('#g-ir'); g.wait_for_function("document.querySelectorAll('.cand').length===2", timeout=240000); ok('normas incumplidas' not in g.locator('.cand').first.inner_text(), 'genera dos calendarios sin incumplir normas'); print('   ', g.locator('.cand').first.inner_text().replace('\n', ' | '))
    g.locator('.cand button').first.click(); g.wait_for_selector('.cuad:visible'); ok('Generado 2027' in g.locator('#cal option:checked').inner_text(), 'abre el generado')
    g.click('.nav >> text=Generar'); g.fill('#g-anyo', '2028'); g.press('#g-anyo', 'Tab'); g.wait_for_timeout(200); ok(g.input_value('#g-anyo') == '2028' and g.locator('#v-generar .f:not(.n)').count() == 18, 'prepara 2028 con las vacaciones rotadas')
    g.locator('summary', has_text='Jornada').click(); g.fill('#g-jornada', '1523.7'); g.press('#g-jornada', 'Tab'); g.click('#g-ir'); g.wait_for_selector('#g-error .nota', timeout=20000); ok('59 guardias' in g.inner_text('#g-error'), 'con 35 h explica por qué no cabe')
    for w in (360, 820):
        g.set_viewport_size({'width': w, 'height': 800})
        for v in ('calendario', 'revision', 'contadores', 'comparar', 'generar'):
            g.evaluate(f"location.hash='{v}'"); g.wait_for_timeout(120)
            if g.evaluate('document.documentElement.scrollWidth-innerWidth') > 0: ok(False, f'{v} se desborda a {w}px')
    ok(True, 'ninguna pantalla se desborda en móvil ni tableta'); ok(not err, 'sin errores de JavaScript ' + '; '.join(err[:3])); b.close()
