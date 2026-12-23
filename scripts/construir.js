#!/usr/bin/env node
/* Une todo en un solo index.html que funciona sin conexión ni servidor. Con --comprobar, solo dice si está al día. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
/* La aplicación que se reparte lleva de base solo los firmados. Las pruebas usan una versión con el corregido y las propuestas: node scripts/construir.js --pruebas RUTA */
const iP = process.argv.indexOf('--pruebas'), pruebas = iP > 0 ? process.argv[iP + 1] : '';
const orden = pruebas ? ['cpbv-2027-aprobado', 'cpbv-2027-decreto-1770', 'cpbv-2027-recomendado', 'cpbv-2027-propuesta-b13', 'cpbv-2027-propuesta-a1', 'cpbv-2026'] : ['cpbv-2027-aprobado', 'cpbv-2026'];
const datos = JSON.stringify(orden.map(f => JSON.parse(lee('datos/' + f + '.json')))).replace(/</g, '\\u003c');
let h = lee('src/plantilla.html'); const pon = (k, v) => { if (!h.includes(k)) throw new Error('Falta ' + k); h = h.split(k).join(v); };
pon('/*CSS*/', lee('src/app.css')); pon('/*MOTOR*/', lee('src/motor.js')); pon('/*EXCEL*/', lee('src/excel.js')); pon('/*DATOS*/', datos); pon('/*LEER*/', lee('src/leer.js') + lee('src/leer-excel.js')); pon('/*MODELO*/', lee('src/modelo-lectura.js'));
const arranque = lee('src/app.js').split('/* ---------- navegación ---------- */'); if (arranque.length !== 2) throw new Error('app.js sin el corte de navegación');
const NUBE = (fs.existsSync(path.join(R, 'servicios/direccion.txt')) ? lee('servicios/direccion.txt') : '').trim();
pon('/*APP*/', "{\n'use strict';\n" + lee('src/ayuda.js') + arranque[0] + lee('src/importar.js') + lee('src/movil.js') + lee('src/reglas.js') + lee('src/analisis.js') + '\n/* ---------- navegación ---------- */' + arranque[1] + lee('src/asistente.js').replace('/*NUBE*/', NUBE) + '}');
const dest = pruebas ? path.resolve(pruebas) : path.join(R, 'index.html');
if (process.argv.includes('--comprobar')) { const ok = fs.existsSync(dest) && fs.readFileSync(dest, 'utf8') === h; console.log(ok ? 'index.html al día' : 'index.html no coincide con src/'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(dest, h); console.log('index.html', Math.round(h.length / 1024) + ' KB');
