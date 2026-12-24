/* ---------- reglas: todas, explicadas, y las cifras que se pueden cambiar ---------- */
const PARAM = [
  ['jornada', 'Horas de trabajo al año', 500, 3000, .1, 'Acuerdo, art. 7: 1.632,5 h. Con 35 h semanales serían unas 1.523,7 h.'],
  ['formacion', 'Guardias de formación al año', 0, 6, 1, 'Se descuentan de las del cuadrante. Ahora, 2.'],
  ['agp', 'Guardias que se descuentan por asuntos propios', 0, 6, 1, 'Los 6 días de asuntos propios equivalen a 2 guardias de 24 h.'],
  ['descansoMinH', 'Horas mínimas de descanso entre dos guardias', 0, 48, 1, 'Acuerdo, art. 10: 12 h.'],
  ['descansoSemanalH', 'Horas seguidas de descanso en cada semana', 0, 72, 1, '36 h desde el 24/12/2026, el mínimo negociable del Decreto 42/2019 (art. 15.1). El servicio decía 32 h; el decreto, 48 h si no se negocia.'],
  ['maxMes', 'Máximo de guardias de una persona al mes', 4, 15, 1, 'Acuerdo, art. 10: 9.'],
  ['vacMinDias', 'Días mínimos de cada periodo de vacaciones', 1, 30, 1, 'Acuerdo, art. 16: 7.'],
  ['separacionRefuerzos', 'Días mínimos entre dos refuerzos de una persona', 0, 120, 1, 'Criterio de reparto: 60.'],
  ['refNegros', 'Refuerzos en días negros', 0, 1, 1, 'En los cuadrantes del servicio no hay ninguno. Con «Sí» deja de contar como fallo, aunque el generador sigue sin ponerlos. El 19 y el 20 de marzo nunca los hay.', ['No', 'Sí']],
];
function vistaReglas() {
  const R = { ...M.REGLAS, ...RU }, ob = M.guardiasObjetivo(R), c = act(), a = audita(c), cambiadas = Object.keys(RU).length;
  const grupo = (g, tit, sub) => `<h3 style="margin-top:26px">${tit}</h3><p class="mut">${sub}</p><div class="lista-reglas">${a.reglas.filter(r => r.grupo === g).map(r => `<article><h4>${esc(r.nombre)}</h4><p>${esc(AYUDA[r.id] || '')}</p><p class="src">De dónde sale: ${esc(r.base)}.</p></article>`).join('')}</div>`;
  $('v-reglas').innerHTML = `<h2>Reglas del calendario</h2><p class="lead mut">Todo lo que comprueba la revisión y respeta el generador, explicado y con su fuente. Las cifras se cambian aquí: la revisión y el generador las usan al momento, en este navegador.</p>
  <div class="cab"><h3>Cifras que se pueden cambiar</h3>${cambiadas ? `<button class="b" id="rg-reset">Volver a las cifras de serie</button>` : ''}</div>
  <div class="cifras">${PARAM.map(([k, n, lo, hi, st, nota, sel]) => `<label class="${k in RU ? 'cambiada' : ''}"><span>${n}</span>${sel ? `<select data-p="${k}">${sel.map((o, i) => `<option value="${i}"${+R[k] === i ? ' selected' : ''}>${o}</option>`).join('')}</select>` : `<input type="number" min="${lo}" max="${hi}" step="${st}" data-p="${k}" value="${R[k]}">`}<small>${esc(nota)}${k in RU ? ` ${sel ? `Cambiada: lo habitual es «${sel[M.REGLAS[k]]}».` : `Cambiada: la de serie es ${String(M.REGLAS[k]).replace('.', ',')}.`}` : ''}</small></label>`).join('')}</div>
  <p class="${ob < 61 ? 'nota error' : 'nota'}">Con estas cifras, cada persona hace <b>${ob} guardias</b> al año en el cuadrante${ob >= 61 ? `: 60 o 61 con su turno y ${ob - 61} o ${ob - 60} de refuerzo` : ''}.${ob < 61 ? ' No llega a las 60 o 61 del ritmo de seis turnos: no se puede generar un calendario así. Haría falta otro turno, compensar guardias o pagarlas.' : ''}</p>
  <p class="peq mut" id="rg-margen">${(q => textoMargen(q, R) + (q.temporada && R.jornada >= q.temporada.min && R.jornada < q.temporada.max ? '' : q.general && R.jornada >= q.general.min && R.jornada < q.general.max ? ' Con la cifra de ahora, el generador no podrá con lo de serie (refuerzo todos los días de verano); sí con otro reparto.' : ' Con la cifra de ahora, el generador no podrá con ningún reparto.'))(margen([c.anyo + 1, c.anyo + 2], R))}</p>
  <p class="peq mut">Un calendario creado con otras cifras guarda las suyas y se revisa con ellas. Una regla de un tipo nuevo, que no esté en esta lista, hay que añadirla al programa.</p>
  ${grupo('norma', 'Normas', 'Si un calendario incumple una, está mal.')}${grupo('equidad', 'Criterios de reparto', 'Equidad entre turnos y personas. Si no se cumplen, el calendario vale, pero es mejorable.')}${grupo('preferencia', 'Preferencias', 'Se procuran cuando no rompen nada más importante. No cuentan como fallo.')}`;
}
$('v-reglas').onchange = e => { const x = e.target, k = x.dataset.p; if (!k) return; const p = PARAM.find(q => q[0] === k), v = Math.abs(Math.round(+x.value / p[4]) * p[4] - +x.value) < 1e-6 ? +x.value : NaN; if (!(v >= p[2] && v <= p[3])) { aviso(`Tiene que estar entre ${p[2]} y ${p[3]}${p[4] === 1 ? ', sin decimales' : ''}.`); return vistaReglas(); }
  if (v === M.REGLAS[k]) delete RU[k]; else RU[k] = v; ponLS('cpbv-reglas', RU); cache.clear(); if (!obreros.length) G = null; vistaReglas(); aviso('Guardado. La revisión y el generador ya usan esta cifra.'); };
$('v-reglas').onclick = e => { if (e.target.id !== 'rg-reset') return; RU = {}; ponLS('cpbv-reglas', RU); cache.clear(); if (!obreros.length) G = null; vistaReglas(); aviso('Vuelven a ser las cifras de serie.'); };
