#!/usr/bin/env node
/* Recorta las casillas de los cuadrantes de ejemplo para entrenar la lectura. Uso, dentro de la carpeta con man.json y los .raw: node …/scripts/extraer-casillas.js */
const fs=require('fs'),path=require('path'),L=require('../src/leer.js'),D=path.join(__dirname,'..','datos')+path.sep,man=JSON.parse(fs.readFileSync('man.json'));
const raw=f=>{const b=fs.readFileSync(f+'.raw'),w=b.readUInt32LE(0),h=b.readUInt32LE(4);return{w,h,d:new Uint8Array(b.buffer,b.byteOffset+8,w*h*4)}};
const lab={ap:'cpbv-2027-decreto-1770',p26:'cpbv-2026',pa:'cpbv-2027-propuesta-a1',pb:'cpbv-2027-propuesta-b13'};
const T=[],R=[],Tm=[],Rm=[];let malos=0,vacias=0;
for(const e of man){const c=e.titular?e:JSON.parse(fs.readFileSync(D+lab[e.src]+'.json'));const V=[];for(const f of e.f){const im=raw(f),g=L.pagina(im);if(g)g.meses.forEach(m=>V.push({...m,g,im}))}
 if(V.length!==12){console.log('meses',e.src,e.v,V.length);malos++;continue}
 const a=L.eligeAnyo(V,c.anyo);if(a.y!==c.anyo){console.log('año',e.src,e.v,a);malos++;continue}
 const q=L.celdas(V,a.y,null);
 q.t.forEach((z,i)=>{if(!z.x){vacias++;console.log('t vacía',e.src,e.v,i);return}T.push(z.x);Tm.push([e.src,e.v,'ABCDEF'.indexOf(c.titular[i]),0,0])});
 let ev=0;q.r.forEach((z,i)=>{const s=c.refuerzo[i];if(!!z.x!==!!s){ev++;return}if(z.x){R.push(z.x);Rm.push([e.src,e.v,'abcdef'.indexOf(s[0]),+s[1]-1,+s[2]-1])}});if(ev)console.log('hueco/no hueco mal',e.src,e.v,ev)}
const w=(n,X,M)=>{const l=X[0].length,b=new Float32Array(X.length*l);X.forEach((x,i)=>b.set(x,i*l));fs.writeFileSync(n+'.f32',Buffer.from(b.buffer));fs.writeFileSync(n+'.json',JSON.stringify(M))};w('T',T,Tm);w('R',R,Rm);console.log('ok',T.length,R.length,'malos',malos,'de',man.length)
