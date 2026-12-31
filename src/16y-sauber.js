// Cypher Vision · 16y-sauber (classic script). A single invalid pixel (NaN or infinite, from a material) becomes a black block in the glow filter:
// this pass, right behind the scene, replaces such pixels by black and limits the brightest ones. (Seen on air 2026-12-29, 12:07.)
{
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); bvec3 n = isnan(c.rgb), i = isinf(c.rgb); if (any(n) || any(i)) c = vec4(0., 0., 0., 1.); gl_FragColor = vec4(clamp(c.rgb, 0., 60.), 1.); }' });
  class Sauber extends Pass { constructor() { super(); this.q = new FullScreenQuad(m); } render(r, write, read) { m.uniforms.t.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); this.q.render(r); } }
  if (!window.SAUBER) composer.insertPass(window.SAUBER = new Sauber(), 1);
}
