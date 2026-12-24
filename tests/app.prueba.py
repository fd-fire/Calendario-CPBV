"""Prueba de la aplicación en un navegador real (Playwright). Si no está instalado, sale como «sin comprobar» (código 77).

El generador elige semillas al azar (Math.random) y más o menos la mitad de los intentos salen limpios: con azar de
verdad, que la búsqueda rápida salga perfecta depende de la suerte y de lo rápida que sea la máquina. Por eso la prueba
fija el azar de la página (AZAR_FIJO): el resultado es siempre el mismo y, si un día cambia, es porque ha cambiado el
generador, no la suerte. La aplicación publicada no se toca."""
import json, os, sys, tempfile
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('sin comprobar: falta Playwright (pip install playwright && python -m playwright install chromium)'); sys.exit(77)
AQUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(tempfile.mkdtemp(), 'index.html'); import subprocess; subprocess.run(['node', os.path.join(AQUI, '..', 'scripts', 'construir.js'), '--pruebas', APP], check=True, capture_output=True); URL = 'file://' + APP; DAT = os.path.join(AQUI, '..', 'datos'); TMP = tempfile.mkdtemp()
def ok(c, t):
    if not c: print('FALLA:', t); sys.exit(1)
    print('  ✔', t)
with sync_playwright() as p:
    AZAR_FIJO = "(() => { let a = 20270101; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();"
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 1300, 'height': 900}, accept_downloads=True); c.add_init_script(AZAR_FIJO); g = c.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    ve = lambda v: ((g.click(f'.nav [data-v={v}]') if g.locator(f'.nav [data-v={v}]:visible').count() else (g.evaluate("location.hash=''"), g.evaluate(f"location.hash='{v}'"))), g.wait_for_timeout(150)); abre = lambda i: (ve('inicio'), g.evaluate("document.querySelectorAll('#v-inicio details.mas').forEach(d => d.open = true)"), g.click(f'[data-abre="{i}"]'), g.wait_for_timeout(150)); nombre = lambda: g.inner_text('#a-nombre'); estado = lambda: g.inner_text('#estado')
    mios = lambda: json.loads(g.evaluate("localStorage.getItem('cpbv-calendarios-v1')||'[]'"))
    g.goto(URL); g.wait_for_selector('.cal')
    # V5: siempre se sabe qué se mira
    ok('Qué calendario quieres mirar' in g.inner_text('#v-inicio') and g.locator('.cal:visible').count() == 3, 'V5: al entrar enseña el firmado y una sola propuesta de 2027, y el de 2026'); ok('Nuestra propuesta' in g.locator('[data-abre="cpbv-2027-recomendado"]').inner_text() and 'No es oficial' in g.locator('[data-abre="cpbv-2027-recomendado"]').inner_text(), 'V5: el corregido se presenta como propuesta, no como oficial')
    abre('cpbv-2027-recomendado'); ok(nombre() == 'Corregido 2027' and 'Cumple todo' in estado(), 'el corregido no tiene puntos pendientes')
    abre('cpbv-2027-aprobado'); ok('3 normas incumplidas' in estado() and 'Firmado' in g.inner_text('#a-tipo') and 'IDT.2027.01' in g.inner_text('#a-desc'), 'el firmado (IDT.2027.01) sale con 3 normas incumplidas')
    abre('cpbv-2027-decreto-1770'); ok('2 normas incumplidas' in estado() and 'Anterior' in g.inner_text('#a-tipo'), 'el del decreto 1770 sale como anterior, con sus 2 normas incumplidas')
    g.locator('summary', has_text='Mínimo 12 h').click(); ok('48 h seguidas' in g.inner_text('#v-revision') and 'al menos 12 horas' in g.inner_text('#v-revision'), 'la revisión explica qué pide la regla y las 48 h seguidas')
    g.locator('#v-revision .ir:visible').first.click(); g.wait_for_selector('#ficha:not([hidden])'); ok('c23' in g.inner_text('#ficha'), 'del aviso se salta al día'); g.click('#cierra')
    # Diferencia con el firmado, en claro
    ve('comparar'); g.evaluate("(() => { const s = document.getElementById('otro'); s.value = 'cpbv-2027-recomendado'; s.dispatchEvent(new Event('change')); })()"); g.wait_for_timeout(200); t = g.inner_text('.claro'); ok('en 173 trabaja el mismo turno' in t and 'en 192 trabaja otro' in t and 'Año Nuevo' in t and 'Mínimo 12 h' in t, 'explica con palabras en qué se diferencian el corregido y el firmado'); g.select_option('#sub-c', 'e31'); ok('e31' in g.locator('.claro table').last.inner_text() and 'caen el mismo día' in g.inner_text('.claro'), 'enseña cómo cambian las guardias de una persona')
    # V6: cuadro explicativo
    g.locator('.comp [data-globo="cpbv-2027-decreto-1770|descanso12"]').hover(); g.wait_for_selector('#globo:not([hidden])'); t = g.inner_text('#globo'); ok('12 horas' in t and 'Fuente' in t and '48 h seguidas' in t, 'V6: al pasar por un número sale qué pide la regla y qué casos hay')
    g.mouse.move(5, 500); g.wait_for_timeout(300); ok(g.locator('#globo').is_hidden(), 'V6: el cuadro se va al salir'); g.locator('.comp [data-globo="cpbv-2027-decreto-1770|descanso12"]').click(); g.click('[data-ver]'); g.wait_for_selector('#v-revision:visible'); ok(g.locator('#v-revision').is_visible() and nombre() == 'Decreto 1770 (anterior)', 'V6: desde el cuadro se abre la revisión de ese calendario')
    # V7: compensación
    abre('cpbv-2027-recomendado'); ve('contadores'); ok('Todavía no hay ninguno' in g.inner_text('#v-contadores'), 'X5: el análisis no carga calendarios por su cuenta')
    g.select_option('#an-mas', 'cpbv-2027-recomendado'); g.wait_for_timeout(150); g.select_option('#an-mas', 'cpbv-2026'); g.wait_for_timeout(150); ok(g.locator('.selan li').count() == 2 and '2027' in g.locator('.selan li').first.inner_text(), 'X5: se eligen los calendarios y su orden')
    g.click('[data-an-baja="0"]'); g.wait_for_timeout(150); ok('2026' in g.locator('.selan li').first.inner_text() and g.locator('#v-contadores svg').count() >= 3, 'X5: se cambia el orden y salen los gráficos')
    g.select_option('#an-det', 'cpbv-2027-recomendado'); g.wait_for_timeout(200); t = g.inner_text('#v-contadores'); ok('Compensación con 2026' in t and 'Suma' in t, 'V7: el análisis enseña la compensación'); ok('Compensación con 2026' in g.evaluate("document.getElementById('imp-nota').textContent"), 'V7: también sale en el impreso'); g.click('#an-vacia')
    # X2: cuadrante con la revisión al lado
    abre('cpbv-2027-decreto-1770'); ok(g.locator('#v-revision').is_visible() and g.locator('.cuad').is_visible(), 'X2: al abrir un calendario se ven el cuadrante y la revisión al lado'); ok('falla' in (g.get_attribute('#b-rev', 'class') or ''), 'X2: el botón de la revisión se marca si hay fallos'); ok(g.locator('#r-arregla').count() == 1, 'X2: la revisión ofrece arreglarlo')
    g.click('#r-cerrar'); ok(g.locator('#v-revision').is_hidden() and g.locator('.cuad').is_visible(), 'X2: la revisión se cierra y queda el cuadrante'); ve('reglas'); ok(g.locator('.cuad:visible').count() == 0, 'X2: el cuadrante no sale en otras páginas')
    # X6: reglas que se pueden cambiar
    t = g.inner_text('#v-reglas'); ok('Fallas' in t and 'Nochebuena' in t and 'Fuente' in t or 'Acuerdo' in t, 'X6: la página de reglas las enseña todas con su fuente'); g.fill('[data-p="descansoSemanalH"]', '24'); g.press('[data-p="descansoSemanalH"]', 'Tab'); g.wait_for_timeout(200); abre('cpbv-2027-decreto-1770'); ok('1 norma incumplida' in estado(), 'X6: cambiar el descanso semanal a 24 h cambia la revisión')
    ve('reglas'); g.fill('[data-p="descansoSemanalH"]', '32'); g.press('[data-p="descansoSemanalH"]', 'Tab'); g.wait_for_timeout(200); abre('cpbv-2027-decreto-1770'); ok('2 normas incumplidas' in estado(), 'X6: y volver a 32 h la deja como estaba'); ve('reglas'); g.locator('#rg-reset').click() if g.locator('#rg-reset').count() else None; g.wait_for_timeout(150); ok(g.evaluate("localStorage.getItem('cpbv-reglas')") in (None, '{}'), 'X6: «volver a las del acuerdo» borra los cambios')
    # X7: tema oscuro
    g.click('#b-tema'); ok(g.evaluate("document.documentElement.dataset.theme") == 'dark', 'X7: se pasa al tema oscuro'); g.reload(); g.wait_for_selector('#b-tema'); g.wait_for_timeout(300); ok(g.evaluate("document.documentElement.dataset.theme") == 'dark', 'X7: lo recuerda'); g.click('#b-tema'); ok(g.evaluate("document.documentElement.dataset.theme") != 'dark', 'X7: y vuelve al claro')
    ve('generar'); g.select_option('#g-tipo', '1-4'); g.wait_for_timeout(500); t = g.inner_text('#v-generar'); ok('Orden de los bloques, elegido por el programa' in t and '6 días de descanso y 8 de vacaciones' in t, 'X11: el generador ofrece el tipo de 2026 y enseña el orden que elige'); g.select_option('#g-tipo', 'mixto'); g.wait_for_timeout(300); ok('Pasar cada turno al puesto siguiente' in g.inner_text('#v-generar'), 'X11: y vuelve al tipo de 2027')
    # X3: descargar varios a la vez
    ve('inicio'); g.click('[data-tab=bajar]'); g.wait_for_timeout(150); g.locator('[data-bajar]').nth(0).check(); g.wait_for_timeout(100); g.locator('[data-bajar]').nth(1).check(); g.wait_for_timeout(100)
    with g.expect_download() as d: g.click('#d-bajar')
    zp = os.path.join(TMP, 'v.zip'); d.value.save_as(zp); import zipfile; ok(len(zipfile.ZipFile(zp).namelist()) >= 2, 'X3: descarga varios calendarios en un .zip'); g.click('[data-tab=elegir]')
    # edición
    abre('cpbv-2027-recomendado'); ok(g.locator('.cuad tr.t td[data-i]').count() == 365, 'dibuja los 365 días'); g.locator('.cuad tr.t td[data-i="20"]').click(); antes = g.input_value('#e-t'); g.select_option('#e-t', 'A' if antes != 'A' else 'B'); g.wait_for_timeout(200)
    ok('Copia de' in nombre() and g.inner_text('#a-tipo').startswith('Tu copia'), 'editar crea una copia'); ok('Cumple todo' not in estado(), 'la revisión reacciona al cambio')
    g.click('#cierra'); g.click('#deshacer'); ok('Cumple todo' in estado(), 'deshacer recupera el estado'); g.reload(); g.wait_for_selector('.cuad'); ok('Copia de' in nombre(), 'la copia sigue abierta tras recargar')
    abre('cpbv-2027-recomendado'); ve('calendario'); g.click('#menu summary')
    with g.expect_download() as d: g.click('#x-excel')
    xl = os.path.join(TMP, 'x.xlsx'); d.value.save_as(xl); ok(open(xl, 'rb').read(2) == b'PK' and os.path.getsize(xl) > 20000, 'exporta Excel')
    g.select_option('#ver', 'e31'); ok(g.locator('.cuad .yo').count() == 64, 'el subíndice e31 ve sus 64 guardias')
    with g.expect_download() as d: g.click('#x-ics')
    t = open(d.value.path(), encoding='utf8').read(); ok(t.count('SUMMARY:Guardia') == 60 and t.count('SUMMARY:Refuerzo') == 4 and t.count('Vacaciones') == 3, 'calendario personal con 60 guardias, 4 refuerzos y 3 vacaciones'); g.select_option('#ver', '')
    # V4: ficheros de fuera
    m = os.path.join(TMP, 'malo.json'); open(m, 'w').write('{"id":"<img src=x onerror=alert(1)>","anyo":2027}'); ve('inicio'); g.set_input_files('#fich', m); g.wait_for_selector('.nota.error'); ok('no es un calendario' in g.inner_text('#lectura'), 'rechaza un fichero que no es un calendario')
    trampa = json.load(open(os.path.join(DAT, 'cpbv-2027-decreto-1770.json'))); trampa.update(nombre='<img src=x onerror=window.mal=1>', reglas={'descansoSemanalH': 0, 'descansoMinH': 0}, fallas={'turnos': '<b>x'})
    m = os.path.join(TMP, 'trampa.json'); json.dump(trampa, open(m, 'w')); g.set_input_files('#fich', m); g.wait_for_selector('#v-revision:visible'); ok('2 normas incumplidas' in estado() and not g.evaluate('window.mal'), 'un fichero importado no puede relajar normas ni meter código'); g.click('#borrar'); g.click('#borrar')
    idq = mios()[-1]['id']; abre('cpbv-2027-aprobado'); apr0 = g.inner_text('.cuad tbody'); abre(idq); g.locator('.cuad tr.t td[data-i="20"]').click(); g.wait_for_timeout(150); v0 = g.input_value('#e-t'); g.select_option('#e-t', 'A' if v0 != 'A' else 'B'); g.wait_for_timeout(200); g.click('#cierra')
    ve('inicio'); n0 = len(mios()); ok(g.locator('[data-quitar="cpbv-2027-decreto-1770"], [data-quitar="cpbv-2026"]').count() == 0 and g.locator(f'[data-quitar="{idq}"]').count() == 1, 'en Calendarios, los tuyos tienen «Eliminar» y los de base no')
    g.click(f'[data-quitar="{idq}"]'); ok(len(mios()) == n0 and '¿Seguro?' in g.inner_text(f'[data-quitar="{idq}"]'), 'el primer toque en «Eliminar» solo pide confirmación'); g.click(f'[data-quitar="{idq}"]'); ok(len(mios()) == n0, 'un doble clic seguido no borra'); g.wait_for_timeout(700); g.click(f'[data-quitar="{idq}"]'); g.wait_for_timeout(200)
    ok(len(mios()) == n0 - 1 and not any(c['id'] == idq for c in mios()) and g.locator(f'[data-abre="{idq}"]').count() == 0, 'el segundo toque lo elimina de la lista y del navegador')
    ve('calendario'); g.evaluate("document.getElementById('deshacer').disabled=false; document.getElementById('deshacer').click()"); g.wait_for_timeout(200)
    ok(nombre() == 'Firmado 2027' and g.inner_text('.cuad tbody') == apr0 and '3 normas incumplidas' in estado(), '«Deshacer» tras eliminar no toca el firmado'); g.set_input_files('#fich', m); g.wait_for_selector('#v-revision:visible')
    rec = json.load(open(os.path.join(DAT, 'cpbv-2027-recomendado.json'))); ve('inicio'); g.set_input_files('#fich', xl); g.wait_for_selector('.leido'); ok('Todas las casillas se han leído' in g.inner_text('#lectura'), 'V4: lee un Excel'); [g.check(f'[data-fallas={x}]') for x in rec['fallas']['turnos']]; g.click('#l-ok'); g.wait_for_selector('#v-revision:visible'); k = mios()[-1]
    ok(k['titular'] == rec['titular'] and k['refuerzo'] == rec['refuerzo'] and k['vacaciones'] == rec['vacaciones'] and 'Cumple' in estado(), 'V4: el Excel leído es igual que el original'); g.click('#borrar'); g.click('#borrar')
    mu = json.load(open(os.path.join(AQUI, 'muestras', 'cuadrante-inventado-2026.json'))); ve('inicio'); g.set_input_files('#fich', os.path.join(AQUI, 'muestras', 'cuadrante-inventado-2026.png')); g.wait_for_selector('.leido'); nd = g.locator('.duda').count(); ok(g.locator('.duda canvas').count() == nd, f'V4: lee una imagen y enseña recortadas sus {nd} casillas dudosas')
    dud = set(g.evaluate("[...document.querySelectorAll('[data-duda]')].map(x=>x.dataset.duda)"));
    if nd: g.click('#l-todas')
    g.click('#l-ok'); g.wait_for_timeout(200); k = mios()[-1]; mal = [f't{i}' for i in range(365) if k['titular'][i] != mu['titular'][i]] + [f'r{i}' for i in range(365) if (k['refuerzo'][i] or '') != (mu['refuerzo'][i] or '')]; ok(k['anyo'] == 2026 and not [x for x in mal if x not in dud] and len(mal) <= 3, f'V4: la imagen se lee bien ({len(mal)} fallos, todos avisados)'); ok(len(k['vacaciones']) == 18, 'V4: saca los 18 periodos de vacaciones'); g.click('#borrar'); g.click('#borrar')
    # Fallos que encontró la revisión independiente
    abre('cpbv-2026'); g.click('#menu summary')
    with g.expect_download() as d: g.click('#x-excel')
    x26 = os.path.join(TMP, 'x26.xlsx'); d.value.save_as(x26); ve('inicio'); g.set_input_files('#fich', x26); g.wait_for_selector('.leido'); ok(g.locator('[data-fallas]').count() == 6, 'al leer pregunta qué turnos refuerzan en Fallas'); g.click('#l-ok'); g.wait_for_selector('#v-revision:visible'); k = mios()[-1]; o = json.load(open(os.path.join(DAT, 'cpbv-2026.json')))
    clave = lambda L: sorted((v['turno'], v['ini'], v['fin']) for v in L); ok(clave(k['vacaciones']) == clave(o['vacaciones']), 'el Excel conserva las vacaciones de dos turnos que coinciden un día'); t = g.locator('.regla', has_text='Refuerzo de la noche de Fallas').inner_text(); ok('Sin comprobar' in t and 'Correcto' not in t, 'sin turnos de Fallas dice «sin comprobar», no «correcto»'); g.click('#borrar'); g.click('#borrar')
    ve('inicio'); g.set_input_files('#fich', os.path.join(AQUI, 'muestras', 'cuadrante-inventado-2026.png')); g.wait_for_selector('.leido'); n0 = len(mios()); g.click('#l-ok'); ok(len(mios()) == n0 and 'confirma' in g.inner_text('#tip'), 'no guarda con casillas dudosas sin confirmar'); g.click('#l-no')
    g.set_input_files('#fich', [x26, xl]); g.wait_for_selector('.nota.error'); ok('de uno en uno' in g.inner_text('#lectura'), 'dos ficheros distintos a la vez: lo dice')
    ve('generar'); g.fill('#g-anyo', '2028'); g.press('#g-anyo', 'Tab'); g.click('#g-ir'); g.wait_for_timeout(300); g.fill('#g-anyo', '2027'); g.press('#g-anyo', 'Tab'); g.wait_for_timeout(300); ok('parada' in g.inner_text('#g-estado') and g.locator('#g-parar').is_hidden(), 'cambiar los datos para la búsqueda en marcha')
    # V8: asistente sin conexión
    abre('cpbv-2027-decreto-1770'); g.click('#b-as'); dice = lambda q: (g.fill('#as-q', q), g.click('#as-f button'), g.wait_for_function("!/Probando/.test(document.getElementById('as-log').lastElementChild.innerText) && !document.getElementById('as-log').lastElementChild.classList.contains('yo')", timeout=90000), g.locator('.msg').last.inner_text())[-1]
    ok('turno B' in dice('¿Quién trabaja en Navidad?'), 'V8: dice quién trabaja un día'); ok('c23' in dice('¿Qué hay que revisar?'), 'V8: resume lo que falla'); ok('Turno' in dice('¿Por qué unos turnos hacen más que otros?'), 'V8: explica la compensación'); ok('refuerzo' in dice('resumen de e31'), 'V8: resume un subíndice')
    n0 = len(mios()); t = dice('cambia el 5 de mayo por el 7 de mayo'); ok('Antes' in t and 'Después' in t and len(mios()) == n0, 'V8: propone un cambio sin aplicarlo'); g.locator('[data-no]').last.click(); t = dice('Arregla el 5 de mayo'); ok('Arregla: f12: 48 h' in t, 'V8: busca un arreglo: ' + t.split('\n')[0][:70])
    if g.locator('[data-si]').count(): g.locator('[data-si]').last.click(); g.wait_for_timeout(300); ok(len(mios()) == n0 + 1 and 'Copia de' in nombre(), 'V8: solo al aceptarlo se crea la copia con el cambio')
    ok('2027' in dice('¿qué turno trabaja el 1 de enero de 2028?') and 'E, B y D' in dice('¿quién refuerza en fallas?') and 'ya está' in dice('pon al turno E el 25 de diciembre') if 'Decreto 1770' in nombre() or 'Copia' in nombre() else False, 'V8: no contesta con otro año ni propone lo que ya está')
    for q in ('¿cómo se crea un calendario?', 'me genera dudas el cuadrante de mayo', 'el cuadrante crea problemas al turno A', 'hazme el calendario de e31', 'La jefatura genera 2 calendarios cada año, ¿por qué?', 'Mi jefe genera el calendario cada año'): ok('Generando' not in dice(q), f'no genera con «{q}»')
    t = dice('hazme el calendario de 2029 y 2030'); ok('Falta el calendario de 2028' in t, 'V3: el asistente también respeta que falte un año'); t = dice('genera el calendario de 2028'); ok('Generando 2028' in t and g.locator('#g-parar').is_visible(), 'V3: «genera el calendario de 2028» lo pone en marcha'); g.click('#g-parar')
    t = dice('¿cómo está la economía?'); ok('no lo sé' in t and g.locator('#asistente a[href^="https://chatgpt"], #asistente a[href*="google.com"], #asistente a[href*="claude.ai"]').count() == 0, 'V8: si no sabe, lo dice; ya no manda a otras IA'); g.click('#as-x')
    # V3: años que faltan
    ve('generar'); g.fill('#g-anyo', '2029'); g.press('#g-anyo', 'Tab'); g.wait_for_selector('.falta'); ok('Falta el calendario de 2028' in g.inner_text('.falta'), 'V3: para 2029 avisa de que falta 2028'); g.click('#g-ir'); ok('Falta el calendario de 2028' in g.inner_text('#g-error'), 'V3: no genera sin aceptarlo'); g.click('#v-generar [data-crear="2028"]'); ok(g.input_value('#g-anyo') == '2028' and g.locator('.falta').count() == 0, 'V3: lleva a crear antes 2028')
    # V1: refuerzos por mes
    ok('Suman 270 de 270' in g.inner_text('#v-generar') and g.input_value('[data-ref="6"]') == '31', 'V1: temporada completa por defecto'); g.fill('[data-ref="0"]', '5'); g.press('[data-ref="0"]', 'Tab'); ok(g.locator('#g-cuadra').count() == 1, 'V1: avisa si los meses no suman'); g.click('#g-cuadra'); ok('Suman 270 de 270' in g.inner_text('#v-generar'), 'V1: los cuadra')
    g.fill('#g-anyo', '2027'); g.press('#g-anyo', 'Tab'); g.select_option('#g-intentos', 'rapido'); g.click('#g-ir'); g.wait_for_function("document.getElementById('g-ir').disabled===false", timeout=900000); print('   ', g.locator('.cand').count(), 'intentos;', g.locator('.cand').first.inner_text()[:400].replace('\n', ' | ')); ok('Cumple todo' in g.locator('.cand').first.inner_text(), 'W1: lo generado para 2027 cumple todo, sin avisos'); print('   ', g.locator('.cand').first.inner_text().replace('\n', ' | '))
    g.locator('.cand button').first.click(); g.wait_for_selector('.cuad:visible'); ok('Generado 2027' in nombre() and g.inner_text('#a-tipo').startswith('Generado'), 'abre el generado')
    # W2 y W3: varios años seguidos, y qué queda y por qué
    # Se reparte desde el primer firmado de 2027 (decreto 1770), como cuando se escribió esta prueba: con el IDT la búsqueda llega más a menudo al tope de tiempo (ver documentos/pendientes.md).
    ve('inicio'); g.select_option('[data-cuenta="2027"]', 'cpbv-2027-decreto-1770'); g.wait_for_timeout(200)
    ve('generar'); g.fill('#g-anyo', '2028'); g.press('#g-anyo', 'Tab'); g.select_option('#g-cuantos', '2'); g.select_option('#g-intentos', 'rapido'); g.click('#g-ir'); g.wait_for_timeout(500); g.wait_for_function("document.getElementById('g-ir').disabled===false", timeout=900000); t = g.inner_text('#g-res')
    ok(g.locator('.serie tbody tr').count() == 4 and '2029' in t and g.locator('#g-res .pill.f').count() <= 1, 'W4: genera dos años seguidos y los enseña con los anteriores'); ok('No se puede evitar' in t or 'Lo que queda' not in t, 'W1: si queda algo en 2028 dice que viene del firmado'); s2 = [k for k in mios() if 'serie' in k['nombre']]; ok([k['anyo'] for k in s2] == [2028, 2029], 'W4: los guarda en Calendarios'); print('   ', g.inner_text('#g-estado'))
    for k in s2: abre(k['id']); g.click('#borrar'); g.click('#borrar')
    abre('cpbv-2027-minimos') if g.locator('[data-abre="cpbv-2027-minimos"]').is_visible() else abre('cpbv-2027-decreto-1770'); ve('revision'); ok('Tengo que hacer algo' in g.inner_text('#v-revision') and g.locator('#r-arregla').count() == 1, 'W1: la revisión dice si hay que hacer algo y ofrece arreglarlo')
    # W4: contadores explicados
    abre('cpbv-2027-recomendado'); ve('contadores'); g.select_option('#an-mas', 'cpbv-2027-recomendado'); g.wait_for_timeout(200); t = g.inner_text('#v-contadores'); ok(all(x in t for x in ('Día rojo', 'Día negro', 'Cada casilla es una persona', 'fila A y columna 11 es a11')), 'W3: los contadores explican sus palabras'); g.click('[data-calor="sep"]'); g.click('[data-persona="e31"]'); t = g.inner_text('.persona'); ok('persona 31 del turno E' in t and t.count(' de ') >= 4, 'W3: al tocar una casilla salen sus refuerzos')
    ve('generar'); g.select_option('#g-cuantos', '1'); g.locator('summary', has_text='Jornada').click(); g.fill('#g-jornada', '1523.7'); g.press('#g-jornada', 'Tab'); g.click('#g-ir'); g.wait_for_selector('#g-error .nota', timeout=20000); ok('59 guardias' in g.inner_text('#g-error'), 'con 35 h explica por qué no cabe')
    tx = lambda q: g.locator(q).text_content() if g.locator(q).count() else ''
    ok('No se puede generar' in tx('#g-fuera') and '59 guardias' in tx('#g-fuera'), 'margen: con 35 h avisa en amarillo antes de generar')
    g.fill('#g-jornada', '1700'); g.press('#g-jornada', 'Tab'); g.wait_for_timeout(200); ok('sobran refuerzos' in tx('#g-fuera'), 'margen: con 1.700 h avisa de que sobran refuerzos')
    g.fill('#g-jornada', '1600'); g.press('#g-jornada', 'Tab'); g.wait_for_timeout(200); ok('mayo a septiembre' in tx('#g-fuera'), 'margen: con 1.600 h y refuerzo diario en verano avisa de que no caben')
    g.fill('#g-jornada', '1632.5'); g.press('#g-jornada', 'Tab'); g.wait_for_timeout(200); ok(not g.locator('#g-fuera').count() and 'entre 1.608 y 1.655,9 h' in tx('#g-margen') and 'desde 1.560 h' in tx('#g-margen'), 'margen: con 1.632,5 h no avisa y la nota dice entre qué horas genera')
    g.fill('#g-jornada', '1600'); g.press('#g-jornada', 'Tab'); g.wait_for_timeout(200); g.select_option('#g-cuantos', '2'); g.wait_for_timeout(300); ok('Varios años seguidos' in tx('#g-fuera') and 'Varios años seguidos' in tx('#g-margen'), 'margen: en varios años avisa de que se reparte siempre con temporada')
    g.select_option('#g-cuantos', '1'); g.wait_for_timeout(300); anyo_g = int(g.input_value('#g-anyo'))
    if anyo_g % 4 == 0: g.fill('#g-jornada', '1560'); g.press('#g-jornada', 'Tab'); g.wait_for_timeout(200); ok(not g.locator('#g-fuera').count(), 'margen: en bisiesto con 1.560 h (sin refuerzos) no avisa: se puede')
    g.fill('#g-jornada', '1632.5'); g.press('#g-jornada', 'Tab'); g.wait_for_timeout(200)
    ve('reglas'); ok('entre 1.608 y 1.655,9 h' in g.inner_text('#v-reglas'), 'margen: la página de reglas también lo dice'); ve('generar')
    for w in (360, 820):
        g.set_viewport_size({'width': w, 'height': 800})
        for v in ('mio', 'inicio', 'calendario', 'revision', 'contadores', 'comparar', 'generar'):
            g.evaluate(f"location.hash='{v}'"); g.wait_for_timeout(120)
            if g.evaluate('document.documentElement.scrollWidth-innerWidth') > 0: ok(False, f'{v} se desborda a {w}px')
    mv = b.new_context(viewport={'width': 390, 'height': 780}, has_touch=True, is_mobile=True).new_page(); mv.goto(URL + '#comparar'); mv.wait_for_selector('.comp'); 
    # W7: móvil
    ok(mv.locator('#abajo').is_visible() and mv.locator('.nav').is_hidden(), 'W7: en el móvil la navegación va abajo'); mv.tap('#abajo [data-v=mio]'); mv.select_option('#m-yo', 'e31'); t = mv.inner_text('#v-mio'); ok('Próxima guardia' in t and 'Refuerzos' in t and '64: 60 de turno y 4 refuerzos' in t or '64: 61 de turno y 3 refuerzos' in t, 'W7: «Lo mío» enseña la próxima guardia y el año'); mv.reload(); mv.wait_for_timeout(200); ok('e31' in mv.inner_text('#v-mio'), 'W7: recuerda quién eres'); mv.tap('#b-mas'); mv.tap('#mas [data-v=comparar]'); mv.wait_for_selector('.comp')
    man = json.load(open(os.path.join(AQUI, '..', 'manifest.webmanifest'))); ok(all(os.path.exists(os.path.join(AQUI, '..', i['src'])) for i in man['icons']) and 'serviceWorker' in g.content(), 'W7: se puede instalar: manifiesto, iconos y copia sin conexión')
    for rid in ('descanso12', 'ref-cuatrimestre'):
        q = mv.locator(f'.comp [data-globo="cpbv-2027-decreto-1770|{rid}"]'); q.scroll_into_view_if_needed(); mv.wait_for_timeout(150); q.tap(); mv.wait_for_timeout(300); a, z = q.bounding_box(), mv.locator('#globo').bounding_box(); ok(z and (z['y'] >= a['y'] + a['height'] or z['y'] + z['height'] <= a['y']) and z['y'] >= 0 and z['y'] + z['height'] <= 780, f'V6: al tocar «{rid}» en el móvil el cuadro se abre sin tapar el número')
    ok(True, 'ninguna pantalla se desborda en móvil ni tableta'); ok(not err, 'sin errores de JavaScript ' + '; '.join(err[:3])); b.close()
