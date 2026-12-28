// 로켓 엔진 메시를 절차적으로 만들어 engine.glb로 내보낸다 (직접 만든 원본 형상)
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { writeFileSync } from 'node:fs';

// GLTFExporter가 바이너리를 만들 때 쓰는 FileReader를 Node용으로 채운다
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(buffer => { this.result = buffer; this.onloadend?.(); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(buffer => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(buffer).toString('base64'); this.onloadend?.(); }); }
};

const materials = {
  copper: new THREE.MeshStandardMaterial({ name: 'copper', color: 0xb87333, metalness: 1, roughness: 0.32, side: THREE.DoubleSide }),
  steel: new THREE.MeshStandardMaterial({ name: 'steel', color: 0xc9ccd3, metalness: 1, roughness: 0.28 }),
  inconel: new THREE.MeshStandardMaterial({ name: 'inconel', color: 0x8f8a84, metalness: 1, roughness: 0.45 }),
  dark: new THREE.MeshStandardMaterial({ name: 'dark', color: 0x2e2a33, metalness: 0.6, roughness: 0.5 }),
  actuator: new THREE.MeshStandardMaterial({ name: 'actuator', color: 0xb5403a, metalness: 0.3, roughness: 0.45 })
};

const engine = new THREE.Group();
engine.name = 'rocket_engine';
function add(geometry, material, name, setup) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  setup?.(mesh);
  engine.add(mesh);
  return mesh;
}

// ---- 노즐 (종 모양) ----
const nozzleLength = 2.6;
const nozzleRadiusAt = progress => 0.34 + 0.98 * Math.pow(progress, 0.62);
const nozzleProfile = [];
for (let step = 0; step <= 40; step++) {
  const progress = step / 40;
  nozzleProfile.push(new THREE.Vector2(nozzleRadiusAt(progress), -progress * nozzleLength));
}
add(new THREE.LatheGeometry(nozzleProfile, 96), materials.copper, 'nozzle_bell');

// 재생 냉각 튜브: 노즐 바깥을 따라 내려가는 가는 관
const coolingTubeCount = 48;
for (let tubeIndex = 0; tubeIndex < coolingTubeCount; tubeIndex++) {
  const angle = (tubeIndex / coolingTubeCount) * Math.PI * 2;
  const points = [];
  for (let step = 0; step <= 16; step++) {
    const progress = 0.05 + (step / 16) * 0.9;
    const radius = nozzleRadiusAt(progress) + 0.022;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, -progress * nozzleLength, Math.sin(angle) * radius));
  }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.02, 6), materials.copper, 'cooling_tube_' + tubeIndex);
}

// 노즐 보강 링과 출구 립
[0.12, 0.35, 0.6, 0.85].forEach((progress, ringIndex) => {
  add(new THREE.TorusGeometry(nozzleRadiusAt(progress) + 0.045, 0.03, 10, 96), materials.inconel, 'nozzle_stiffener_' + ringIndex,
    mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.y = -progress * nozzleLength; });
});
add(new THREE.TorusGeometry(nozzleRadiusAt(1) + 0.01, 0.05, 12, 96), materials.inconel, 'nozzle_exit_lip',
  mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.y = -nozzleLength; });

// ---- 연소실과 목 ----
const chamberProfile = [
  new THREE.Vector2(0.34, 0), new THREE.Vector2(0.42, 0.18), new THREE.Vector2(0.56, 0.42),
  new THREE.Vector2(0.62, 0.6), new THREE.Vector2(0.62, 1.5), new THREE.Vector2(0.58, 1.68),
  new THREE.Vector2(0.44, 1.86), new THREE.Vector2(0.2, 1.96), new THREE.Vector2(0.001, 1.98)
];
add(new THREE.LatheGeometry(chamberProfile, 96), materials.steel, 'combustion_chamber');
add(new THREE.TorusGeometry(0.4, 0.05, 10, 64), materials.inconel, 'throat_flange', mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.y = 0.12; });
add(new THREE.TorusGeometry(0.64, 0.035, 10, 64), materials.inconel, 'chamber_band_lower', mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.y = 0.75; });
add(new THREE.TorusGeometry(0.64, 0.035, 10, 64), materials.inconel, 'chamber_band_upper', mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.y = 1.2; });

// 인젝터 매니폴드와 볼트
add(new THREE.TorusGeometry(0.68, 0.1, 16, 96), materials.dark, 'injector_manifold', mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.y = 1.5; });
const boltCount = 24;
for (let boltIndex = 0; boltIndex < boltCount; boltIndex++) {
  const angle = (boltIndex / boltCount) * Math.PI * 2;
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), materials.steel, 'manifold_bolt_' + boltIndex, mesh => {
    mesh.position.set(Math.cos(angle) * 0.68, 1.62, Math.sin(angle) * 0.68);
  });
}

// ---- 짐벌과 추력 프레임 ----
add(new THREE.CylinderGeometry(0.22, 0.32, 0.35, 32), materials.dark, 'gimbal_base', mesh => { mesh.position.y = 2.15; });
add(new THREE.SphereGeometry(0.16, 24, 16), materials.steel, 'gimbal_joint', mesh => { mesh.position.y = 2.36; });
add(new THREE.BoxGeometry(0.9, 0.16, 0.9), materials.steel, 'gimbal_block', mesh => { mesh.position.y = 2.5; });
for (let strutIndex = 0; strutIndex < 4; strutIndex++) {
  const angle = Math.PI / 4 + (strutIndex / 4) * Math.PI * 2;
  const top = new THREE.Vector3(Math.cos(angle) * 0.4, 2.45, Math.sin(angle) * 0.4);
  const bottom = new THREE.Vector3(Math.cos(angle) * 0.66, 1.62, Math.sin(angle) * 0.66);
  const length = top.distanceTo(bottom);
  add(new THREE.CylinderGeometry(0.035, 0.035, length, 12), materials.inconel, 'thrust_strut_' + strutIndex, mesh => {
    mesh.position.copy(top).add(bottom).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bottom).normalize());
  });
}

// ---- 터보펌프 ----
const pumpCenter = new THREE.Vector3(1.2, 1.25, 0.25);
add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 40), materials.steel, 'turbopump_housing', mesh => { mesh.position.copy(pumpCenter); });
add(new THREE.TorusGeometry(0.32, 0.12, 16, 48), materials.steel, 'pump_volute', mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.copy(pumpCenter).add(new THREE.Vector3(0, 0.25, 0)); });
add(new THREE.CylinderGeometry(0.18, 0.26, 0.3, 32), materials.dark, 'pump_inlet', mesh => { mesh.position.copy(pumpCenter).add(new THREE.Vector3(0, 0.6, 0)); });
add(new THREE.TorusGeometry(0.2, 0.035, 10, 40), materials.inconel, 'pump_inlet_flange', mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.copy(pumpCenter).add(new THREE.Vector3(0, 0.76, 0)); });
add(new THREE.TorusGeometry(0.3, 0.11, 14, 48), materials.inconel, 'turbine_casing', mesh => { mesh.rotation.x = Math.PI / 2; mesh.position.copy(pumpCenter).add(new THREE.Vector3(0, -0.45, 0)); });

// 가스 발생기
add(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 24), materials.inconel, 'gas_generator', mesh => { mesh.position.set(0.95, 0.55, 0.62); });
add(new THREE.SphereGeometry(0.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), materials.inconel, 'gas_generator_dome', mesh => { mesh.position.set(0.95, 0.775, 0.62); });

// 터빈 배기관 (노즐 옆으로 내려감)
add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(1.2, 0.75, 0.25), new THREE.Vector3(1.3, 0.1, 0.3),
  new THREE.Vector3(1.1, -0.9, 0.35), new THREE.Vector3(1.0, -1.6, 0.4)
]), 48, 0.1, 16), materials.dark, 'turbine_exhaust');

// 열교환기 코일
const coilPoints = [];
for (let step = 0; step <= 80; step++) {
  const angle = step / 80 * Math.PI * 2 * 4;
  coilPoints.push(new THREE.Vector3(1.22 + Math.cos(angle) * 0.16, 0.45 - step / 80 * 0.5, 0.28 + Math.sin(angle) * 0.16));
}
add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPoints), 160, 0.018, 6), materials.copper, 'heat_exchanger_coil');

// ---- 추진제 배관과 밸브 ----
function feedLine(name, points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points);
  add(new THREE.TubeGeometry(curve, 48, radius, 14), material, name);
  [0, 1].forEach(end => {
    const position = curve.getPoint(end);
    const tangent = curve.getTangent(end);
    add(new THREE.TorusGeometry(radius + 0.02, 0.02, 8, 24), materials.inconel, name + '_flange_' + end, mesh => {
      mesh.position.copy(position);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    });
  });
  return curve;
}
const fuelCurve = feedLine('fuel_line', [
  new THREE.Vector3(1.2, 1.7, 0.25), new THREE.Vector3(1.05, 2.0, 0.0),
  new THREE.Vector3(0.6, 1.95, -0.35), new THREE.Vector3(0.32, 1.55, -0.62)
], 0.07, materials.copper);
const oxidizerCurve = feedLine('oxidizer_line', [
  new THREE.Vector3(-0.2, 2.35, 0.0), new THREE.Vector3(-0.85, 2.15, 0.3),
  new THREE.Vector3(-0.95, 1.7, 0.4), new THREE.Vector3(-0.64, 1.5, 0.2)
], 0.08, materials.steel);
feedLine('pump_discharge', [
  new THREE.Vector3(1.5, 1.5, 0.25), new THREE.Vector3(1.7, 1.2, -0.2),
  new THREE.Vector3(1.0, 0.9, -0.6), new THREE.Vector3(0.6, 1.0, -0.5)
], 0.055, materials.copper);

// 밸브 몸체와 구동기
[[fuelCurve, 0.5, 'fuel_valve'], [oxidizerCurve, 0.45, 'oxidizer_valve']].forEach(([curve, progress, name]) => {
  const position = curve.getPoint(progress);
  add(new THREE.BoxGeometry(0.22, 0.22, 0.22), materials.inconel, name + '_body', mesh => { mesh.position.copy(position); });
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.28, 16), materials.actuator, name + '_actuator', mesh => {
    mesh.position.copy(position).add(new THREE.Vector3(0, 0.22, 0));
  });
});

engine.position.y = 0.2;
const scene = new THREE.Scene();
scene.add(engine);

const exporter = new GLTFExporter();
const result = await exporter.parseAsync(scene, { binary: true });
writeFileSync(process.argv[2], Buffer.from(result));
let meshCount = 0, triangleCount = 0;
engine.traverse(object => {
  if (object.isMesh) {
    meshCount++;
    const geometry = object.geometry;
    triangleCount += (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3;
  }
});
console.log('meshes', meshCount, 'triangles', Math.round(triangleCount), 'bytes', result.byteLength);
