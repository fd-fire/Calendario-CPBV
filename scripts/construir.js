#!/usr/bin/env node
/* Une todo en un solo index.html que funciona sin conexión ni servidor. Con --comprobar, solo dice si está al día. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
const orden = ['cpbv-2027-recomendado', 'cpbv-2027-minimos', 'cpbv-2027-aprobado', 'cpbv-2027-propuesta-b13', 'cpbv-2027-propuesta-a1', 'cpbv-2026'];
const datos = JSON.stringify(orden.map(f => JSON.parse(lee('datos/' + f + '.json')))).replace(/</g, '\\u003c');
let h = lee('src/plantilla.html'); const pon = (k, v) => { if (!h.includes(k)) throw new Error('Falta ' + k); h = h.split(k).join(v); };
pon('/*CSS*/', lee('src/app.css')); pon('/*MOTOR*/', lee('src/motor.js')); pon('/*EXCEL*/', lee('src/excel.js')); pon('/*DATOS*/', datos); pon('/*APP*/', lee('src/app.js'));
const dest = path.join(R, 'index.html');
if (process.argv.includes('--comprobar')) { const ok = fs.existsSync(dest) && fs.readFileSync(dest, 'utf8') === h; console.log(ok ? 'index.html al día' : 'index.html no coincide con src/'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(dest, h); console.log('index.html', Math.round(h.length / 1024) + ' KB');
