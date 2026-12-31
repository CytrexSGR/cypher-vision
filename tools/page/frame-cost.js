// Where a frame's time goes on the CPU side: every WebGL call timed over 120 frames, texture uploads by size.
new Promise(done => {
  const T = {}, up = {}, gl = renderer.getContext(), P = Object.getPrototypeOf(gl);
  let n = 0, a;
  const add = (table, k, ms) => { const e = table[k] || (table[k] = [0, 0]); e[0] += ms; e[1]++; };
  const wrap = (obj, name, key) => { const f = obj[name]; if (typeof f !== 'function') return; obj[name] = function (...x) { const t = performance.now(); const r = f.apply(this, x); add(T, key || name, performance.now() - t); return r; }; };
  for (const k of Object.getOwnPropertyNames(P)) if (/^(draw|multiDraw|tex|buffer|useProgram|uniform|bind|getUniform|getProgram|linkProgram|compileShader|readPixels|finish|flush|clientWaitSync|getError|getParameter|generateMipmap|blit|enable|disable|vertexAttrib)/.test(k) && typeof Object.getOwnPropertyDescriptor(P, k).value === 'function') wrap(gl, k);
  const sub = gl.texSubImage2D;
  gl.texSubImage2D = function (...x) {
    const t = performance.now(); sub.apply(this, x);
    const s = x[x.length - 1], k = x.length >= 9 ? x[4] + 'x' + x[5] : (s?.width || s?.videoWidth) + 'x' + (s?.height || s?.videoHeight) + ' ' + s?.constructor.name;
    if (n > 10) add(up, k, performance.now() - t);
  };
  wrap(scene, 'updateMatrixWorld', 'matrixWorld'); wrap(composer.passes[0], 'render', 'RenderPass');
  let t0; updaters.unshift(() => { t0 = performance.now(); }); updaters.push(() => add(T, 'updaters', performance.now() - t0));
  let objects = 0, visible = 0; scene.traverse(() => objects++); scene.traverseVisible(() => visible++);
  const f = () => {
    if (n === 10) { for (const k in T) delete T[k]; a = performance.now(); }       // warm up for 10 frames
    if (++n <= 130) return;
    updaters.splice(updaters.indexOf(f), 1);
    const top = (table, many) => Object.entries(table).sort((x, y) => y[1][0] - x[1][0]).slice(0, many).map(([k, [ms, c]]) => `${k} ${(ms / 120).toFixed(2)}ms x${(c / 120).toFixed(1)}`);
    done({ objects, visible, frameMs: +((performance.now() - a) / 120).toFixed(1), uploads: top(up, 10), perFrame: top(T, 18) });
  };
  updaters.push(f);
})
