import * as THREE from "three";

const ALT = 30; // 地面からの高さ
const HEX = 12; // 地面の六角形の幅

/**
 * 外の景色(赤い空と、地平線まで並ぶ白い六角形の地面)をシーンに足す。
 *
 * @param scene - 足す先のシーン
 * @returns 地面を流す関数。毎フレーム、前のフレームからの秒数 dt を渡して呼ぶと、前進しているように見える
 */
export function addWorld(scene: THREE.Scene): (dt: number) => void {
  const horizon = new THREE.Color(0xff5140),
    zenith = new THREE.Color(0x5a0512);
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(90000, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { h: { value: horizon }, z: { value: zenith } },
        vertexShader:
          "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader:
          "uniform vec3 h, z; varying vec3 d; void main(){ gl_FragColor = vec4(mix(h, z, pow(clamp(normalize(d).y, 0., 1.), .45)), 1.); }",
      }),
    ),
  );

  const off = new THREE.Vector2();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100000, 100000).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { fog: { value: horizon }, off: { value: off }, size: { value: HEX } },
      vertexShader:
        "varying vec3 w; void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }",
      fragmentShader: `
      uniform vec3 fog; uniform vec2 off; uniform float size; varying vec3 w;
      const vec2 s = vec2(1., 1.7320508);
      void main(){
        vec2 p = (w.xz + off) / size;
        vec2 a = mod(p, s) - s * .5, b = mod(p - s * .5, s) - s * .5;
        vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
        float d = max(dot(g, s * .5), g.x);               // 六角形の中心から辺へ 0..0.5
        vec2 fw = fwidth(p); float aa = fwidth(d);
        float edge = smoothstep(.491 - aa, .491 + aa, d); // .5 に近いほど縁が細い
        edge = mix(edge, .035, smoothstep(.08, .35, max(fw.x, fw.y))); // 遠くは縁を平均の濃さに溶かしてモアレを防ぐ
        vec3 col = mix(vec3(.96, .95, .94), vec3(.03), edge);
        gl_FragColor = vec4(mix(fog, col, exp(-length(w - cameraPosition) / 1500.)), 1.);
      }`,
    }),
  );
  ground.position.y = -ALT;
  scene.add(ground);

  return (dt) => {
    off.y = (off.y - dt * 5) % (HEX * 1.7320508);
  };
}
