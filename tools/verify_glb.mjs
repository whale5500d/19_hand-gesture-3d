import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { readFileSync } from 'node:fs';
const buffer = readFileSync(process.argv[2]);
const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
new GLTFLoader().parse(arrayBuffer, '', gltf => {
  let meshes = 0; const mats = new Set();
  gltf.scene.traverse(o => { if (o.isMesh) { meshes++; mats.add(o.material.name); } });
  const box = new THREE.Box3().setFromObject(gltf.scene);
  console.log('loaded meshes', meshes, 'materials', [...mats].join(','), 'size', box.getSize(new THREE.Vector3()).toArray().map(v => v.toFixed(2)).join('x'));
}, error => { console.error('fail', error); process.exit(1); });
