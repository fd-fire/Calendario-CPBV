#!/usr/bin/env node
/* Regenera los dos calendarios corregidos de 2027. Mismo resultado siempre (semilla fija).
   Uso: node scripts/generar-2027.js [carpeta de salida]   (tarda unos tres minutos) */
/* Se generaron con el motor de la versión 3 (commit 3aef639), que se usa aquí tal cual para que salgan idénticos.
   Después solo se cambia quién va a la noche de Fallas: A, C y D. Pueden ir todos menos los turnos del 19 y del 20, pero en 2027
   cualquier terna con B (que sale de guardia el 19) deja a b11 sin las 32 h de descanso semanal. La fórmula de abajo da justo esa terna. */
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const v3 = path.join(os.tmpdir(), 'motor-v3-' + process.pid + '.js'); fs.writeFileSync(v3, execSync('git show 3aef639:src/motor.js', { cwd: path.join(__dirname, '..') }));
const M = require(v3), actual = require('../src/motor.js');
const conFallas = c => { const i = M.fechas.idx(c.anyo + '-03-19'), fuera = [c.titular[i - 1], c.titular[i], c.titular[i + 1]], vac = t => c.vacaciones.some(v => v.turno === t && v.ini <= c.anyo + '-03-19' && v.fin >= c.anyo + '-03-19');
  return { ...c, fallas: { ...c.fallas, turnos: M.TURNOS.filter(t => !fuera.includes(t) && !vac(t)) } }; };
const D = path.join(__dirname, '..', 'datos'), salida = process.argv[2] || D, lee = f => JSON.parse(fs.readFileSync(path.join(D, f + '.json')));
const c2026 = lee('cpbv-2026'), aprobado = lee('cpbv-2027-aprobado');

/* Se conservan las vacaciones ya publicadas. Solo se mueven un día cuatro periodos:
   F (1-8 ene): sale de guardia el 1 de enero. D (29 mar-4 abr) y B (25-31 dic): tenían 7 días y pasan a 8. E (17-24 dic): se adelanta un día para dejar sitio a B. */
const cambios = { '2027-01-01': ['2027-01-02', '2027-01-09'], '2027-03-29': ['2027-03-29', '2027-04-05'], '2027-12-17': ['2027-12-16', '2027-12-23'], '2027-12-25': ['2027-12-24', '2027-12-31'] };
const vacaciones = aprobado.vacaciones.map(v => cambios[v.ini] ? { turno: v.turno, ini: cambios[v.ini][0], fin: cambios[v.ini][1] } : { ...v });
const cfg = { anyo: 2027, vacaciones, festivos: aprobado.festivos, negros: aprobado.negros, senalados: aprobado.senalados, turnosCortos: ['E'] };

const recomendado = M.generar({ ...cfg, id: 'cpbv-2027-recomendado', nombre: 'Corregido 2027', fuente: 'Generador, semilla 506. Reparto completo contando 2026' }, [c2026], { semilla: 506, intentos: 12, pasos: 1500000, pasos2: 8000000, pesos: { refSeparacion: 4 } });
const minimos = M.generar({ ...cfg, id: 'cpbv-2027-minimos', nombre: 'Cambios mínimos 2027', fuente: 'Generador, semilla 5. Corrige el aprobado tocando lo menos posible' }, [c2026],
  { semilla: 5, base: aprobado, intentos: 6, pasos: 900000, pasos2: 3000000, pesos: { cambio: 14, rojosAcumulados: 1, findes: .5, festivos: .5, repetirFestivo: 3, descansoCorto: .3, refRojos: 1, refCuatr: 1, hueco: 300, huecos: 0, ritmo: 1.6, findesSeguidos: 10, diasSemana: .1 } });
for (const c of [recomendado, minimos].map(conFallas)) {
  fs.mkdirSync(salida, { recursive: true }); fs.writeFileSync(path.join(salida, c.id + '.json'), JSON.stringify(c, null, 1));
  const a = actual.auditar(c, [c2026]); console.log(c.nombre, JSON.stringify(a.resumen), JSON.stringify(M.diferencias(c, aprobado)), 'Fallas', c.fallas.turnos.join(''), 'negros', c.negros.map(x => c.titular[M.fechas.idx(x.f)]).join(''));
}
fs.unlinkSync(v3);
