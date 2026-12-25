import * as THREE from 'three';

// 環境構築の動作確認用。清書ではここから全天周囲モニターを組み立てる
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#8a2420');
const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 1000);

// 視点は球のど真ん中。モニター球を内側から見る
const sphere = new THREE.Mesh(
  new THREE.SphereGeometry(133, 36, 18),
  new THREE.MeshBasicMaterial({ color: '#19e06a', wireframe: true }),
);
scene.add(sphere);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

renderer.setAnimationLoop((ms) => {
  sphere.rotation.y = ms / 20000;
  renderer.render(scene, camera);
});
