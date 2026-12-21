"""Entrena las dos redes pequeñas que leen las letras del cuadrante y escribe src/modelo-lectura.js.
Entrada: carpeta con T.f32/T.json y R.f32/R.json (casillas ya recortadas; no están en el repositorio porque salen de los decretos).
Primero valida dejando fuera cada cuadrante real entero; después entrena con todo."""
import numpy as np, json, sys, base64, os
D = sys.argv[1]; SAL = os.path.join(os.path.dirname(__file__), '..', 'src', 'modelo-lectura.js')

def carga(n, k):
    M = json.load(open(f'{D}/{n}.json')); X = np.fromfile(f'{D}/{n}.f32', np.float32).reshape(len(M), k)
    return X, np.array([m[2:] for m in M]), np.array([m[0] for m in M]), np.array([m[1] for m in M])
def softmax(z): z = z - z.max(1, keepdims=True); e = np.exp(z); return e / e.sum(1, keepdims=True)
def entrena(X, Y, cab, h, W, H, epocas=16, semilla=1):
    r = np.random.default_rng(semilla); n, m = X.shape[1], sum(cab); W1 = r.normal(0, np.sqrt(2 / n), (n, h)).astype('f4'); b1 = np.zeros(h, 'f4'); W2 = r.normal(0, np.sqrt(1 / h), (h, m)).astype('f4'); b2 = np.zeros(m, 'f4')
    P = [W1, b1, W2, b2]; A = [np.zeros_like(p) for p in P]; B = [np.zeros_like(p) for p in P]; t = 0; N = len(X); pasos = epocas * (N // 128)
    for e in range(epocas):
        o = r.permutation(N)
        for k in range(0, N - 127, 128):
            i = o[k:k + 128]; x = X[i].reshape(-1, H, W); dx, dy = r.integers(-1, 2, 2); x = np.roll(x, (dy, dx), (1, 2)); x = np.clip(x * r.uniform(.85, 1.1) + r.normal(0, r.uniform(0, .09), x.shape), 0, 1.1).reshape(len(i), -1).astype('f4')
            z = x @ W1 + b1; a = np.maximum(z, 0); q = r.random(a.shape) > .15; a = a * q / .85; s = a @ W2 + b2; g = np.zeros_like(s); c = 0
            for j, w in enumerate(cab): p = softmax(s[:, c:c + w]); p[np.arange(len(i)), Y[i, j]] -= 1; g[:, c:c + w] = p; c += w
            g /= len(i); d = (g @ W2.T) * (z > 0) * q / .85; G = [x.T @ d + 1e-4 * W1, d.sum(0), a.T @ g + 1e-4 * W2, g.sum(0)]; t += 1; lr = .002 * .5 * (1 + np.cos(np.pi * t / pasos)) + 1e-5
            for u in range(4): A[u] = .9 * A[u] + .1 * G[u]; B[u] = .999 * B[u] + .001 * G[u] ** 2; P[u] -= (lr * (A[u] / (1 - .9 ** t)) / (np.sqrt(B[u] / (1 - .999 ** t)) + 1e-8)).astype('f4')
    return P
def predice(P, X, cab):
    s = np.maximum(X @ P[0] + P[1], 0) @ P[2] + P[3]; c = 0; R = []; pr = np.ones(len(X))
    for w in cab: p = softmax(s[:, c:c + w]); R.append(p.argmax(1)); pr *= p.max(1); c += w
    return np.stack(R, 1), pr
C = {'T': ([6], 24, 14, 18), 'R': ([6, 5, 3], 96, 36, 16)}
if '--solo-final' not in sys.argv:
    for n, (cab, h, W, H) in C.items():
        X, Y, S, V = carga(n, W * H); Y = Y[:, :len(cab)]
        for f in ('ap', 'p26', 'pa', 'pb'):
            tr = S != f; P = entrena(X[tr], Y[tr], cab, h, W, H)
            for et, te in (('original', (S == f) & (V == 0)), ('variantes', (S == f) & (V > 0))):
                p, pr = predice(P, X[te], cab); mal = (p != Y[te]).any(1); lim = .985 if n == 'T' else .97; print(f'{n} sin {f:4}{et:10} casillas {te.sum():5}  mal {mal.sum():4}  acierto {100 * (1 - mal.mean()):6.2f} %  dudosas {(pr < lim).sum():4}  mal sin avisar {(mal & (pr >= lim)).sum()}', flush=True)
M = {}; datos = b''
for n, (cab, h, W, H) in C.items():
    X, Y, S, V = carga(n, W * H); P = entrena(X, Y[:, :len(cab)], cab, h, W, H, 22); e = []
    for u in (0, 2): s = np.abs(P[u]).max() / 127; q = np.round(P[u] / s).astype(np.int8); datos += q.tobytes(); e.append(float(f'{s:.6g}')); P[u] = q * s
    p, pr = predice(P, X, cab); print(n, 'final, con todo: mal', int((p != Y[:, :len(cab)]).any(1).sum()), 'de', len(X))
    M[n.lower()] = {'n': W * H, 'h': h, 'm': sum(cab), 'e': e, 'b1': [round(float(v), 4) for v in P[1]], 'b2': [round(float(v), 4) for v in P[3]]}
M['datos'] = base64.b64encode(datos).decode()
open(SAL, 'w').write("/* Generado por scripts/entrenar-lectura.py. No editar a mano. */\n(function (r) { 'use strict'; const M = " + json.dumps(M, separators=(',', ':')) + "; if (typeof module !== 'undefined' && module.exports) module.exports = M; else r.MODELO_LECTURA = M; })(typeof self !== 'undefined' ? self : this);\n"); print('modelo', os.path.getsize(SAL) // 1024, 'KB')
