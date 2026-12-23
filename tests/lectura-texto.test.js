/* Lectura del texto de un PDF (los que manda el servicio lo llevan dentro): turnos, refuerzos y turnos de Fallas, sin mirar la imagen. */
const test = require('node:test'), A = require('node:assert/strict'), path = require('path'), L = require('../src/leer.js');
const MU = require(path.join(__dirname, '..', 'datos', 'cpbv-2027-aprobado.json')); // el firmado IDT.2027.01
const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
// Texto como lo da el lector de PDF: un trozo por casilla, con su posición (x de la izquierda, y de arriba abajo) y su ancho.
function texto(cal, { juntos = false, filasVac = 1 } = {}) {
  const T = [], y = cal.anyo, a = 30, x0 = 100; let i = 0, fila = 60;
  const pon = (s, x, yy) => T.push({ s, x, y: yy + (Math.random() - .5), w: s.length * 6 });
  ['L', 'M', 'MX', 'J', 'V', 'S', 'DM'].forEach((s, k) => { for (let c = k; c < 37; c += 7) pon(s, x0 + c * a + 15 - s.length * 3, 40); });
  for (let m = 0; m < 12; m++) {
    const s = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    pon(MESES[m], 10, fila); pon('Turno', 20, fila + 15); pon('Refuerzo', 14, fila + 30); for (let v = 0; v < filasVac; v++) pon('Vacaciones', 10, fila + 45 + 15 * v);
    const tur = []; for (let d = 0; d < n; d++) { const x = x0 + (s + d) * a + 12; pon(String(d + 1), x, fila); tur.push([cal.titular[i + d], x]); const r = m === 2 && d === 18 ? '*' : cal.refuerzo[i + d]; if (r) pon(r, x - 4, fila + 30); }
    if (juntos) T.push({ s: tur.map(q => q[0]).join(' '), x: tur[0][1], y: fila + 15, w: tur.at(-1)[1] - tur[0][1] + 6 }); else tur.forEach(([t, x]) => pon(t, x, fila + 15));
    i += n; fila += 30 + 15 * (2 + filasVac);
  }
  pon('* FALLAS: El refuerzo de la noche de fallas NO está incluido en la jornada de trabajo anual, y será de 12 h de 19 a 7 h. Turnos D, B y E.', 10, fila + 20);
  return T.sort(() => Math.random() - .5);
}
test('Texto del PDF: turnos y refuerzos exactos (el «*» de Fallas no es un refuerzo)', () => {
  const r = L.deTexto(texto(MU), 2027); A.ok(r); A.equal(r.titular, MU.titular); A.deepEqual(r.refuerzo, MU.refuerzo.map(v => v || null)); A.deepEqual(r.fallas, ['D', 'B', 'E']);
});
test('Texto del PDF: también con dos filas de vacaciones y con las letras de un mes en un solo trozo', () => {
  A.equal(L.deTexto(texto(MU, { filasVac: 2 }), 2027).titular, MU.titular); A.equal(L.deTexto(texto(MU, { juntos: true }), 2027).titular, MU.titular);
});
test('Texto del PDF: si falta algo o no encaja con el año, no se usa', () => {
  A.equal(L.deTexto(texto(MU), 2026), null, 'otro año: los días no caen en su columna');
  const t = texto(MU).filter(q => q.s !== 'MAYO'); A.equal(L.deTexto(t, 2027), null, 'falta un mes');
  const u = texto(MU); u.find(q => q.s === 'A' && q.y > 70).s = 'Q'; A.equal(L.deTexto(u, 2027), null, 'una letra que no es un turno');
  A.equal(L.deTexto([], 2027), null);
});
test('Texto del PDF: sin la nota de Fallas, los turnos de Fallas quedan sin saber', () => {
  const t = texto(MU).filter(q => !/FALLAS/.test(q.s)); A.equal(L.deTexto(t, 2027).fallas, null);
});
test('Texto del PDF: la nota de Fallas solo se usa con la forma «Turnos D, B y E.»; si no, la persona los marca', () => {
  const con = nota => texto(MU).filter(q => !/FALLAS/.test(q.s)).concat([{ s: nota, x: 10, y: 2000, w: 600 }]);
  for (const n of ['* FALLAS: será de 12 h de 19 a 7 h. Turnos D B E.', '* FALLAS: será de 12 h de 19 a 7 h. Turnos D-B-E.', '* FALLAS: Turnos Asignados: D, B y E.', '* FALLAS: Turnos Designados por Jefatura.', '* FALLAS: Turnos D y B, y E.', '* FALLAS: será de 12 h de 19 a 7 h. Se comunicará. Nota 2: Turnos A y C.'])
    A.equal(L.deTexto(con(n), 2027).fallas, null, n);
  const r = L.deTexto(con('* FALLAS: El refuerzo de la noche de fallas NO está incluido en la jornada de trabajo anual de 1.632,5 h, y será de 12 h de 19 a 7 h. Turnos D, B y E. Los festivos plurianuales (1 y 6 ene) se tienen en cuenta.'), 2027);
  A.deepEqual(r.fallas, ['D', 'B', 'E']); A.deepEqual(r.horario, { horas: 12, inicio: 19 });
  A.equal(L.deTexto(con('* FALLAS: Turno C.'), 2027).fallas.join(), 'C');
});
test('Texto del PDF: donde la imagen iba segura y el texto dice otra cosa, sale como duda', () => {
  const q = L.deTexto(texto(MU), 2027), t = [...MU.titular].map(v => ({ v, p: .999, z: {} })), rr = MU.refuerzo.map(v => ({ v: v || '', p: .999, z: {} }));
  t[10].v = t[10].v === 'A' ? 'B' : 'A'; rr[40] = { v: 'c21', p: .5, z: {} };
  const r = L.usaTexto({ titular: t.map(z => z.v).join(''), refuerzo: rr.map(z => z.v || null), dudas: [], avisos: [], celdas: { t, r: rr } }, q);
  A.equal(r.titular, MU.titular); A.deepEqual(r.dudas.map(d => d.que + d.i), ['t10'], 'la de la imagen dudosa no se pregunta; la segura sí');
});
