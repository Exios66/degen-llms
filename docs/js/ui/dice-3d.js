/** The dice end of a craps table in 3D: cloth, rubber diamonds, a wooden rail and two red dice. */
import {
  BoxGeometry, CircleGeometry, ConeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  PlaneGeometry, PointLight, Quaternion, RoundedBoxGeometry, Scene, SpotLight, Vector3,
} from "../../vendor/three.bundle.js";
import { Stage } from "../gfx/stage.js";
import { ARENA, FACES, PIPS, faceAxes } from "./dice-motion.js";

const FELT = { green: 0x0f6664, wine: 0x7c1f36, navy: 0x25477a, black: 0x332b3b };
const DIAMOND = 0.56;

function buildDie(body, ink) {
  const die = new Group();
  const cube = new Mesh(new RoundedBoxGeometry(1, 1, 1, 4, 0.07), body);
  cube.castShadow = cube.receiveShadow = true;
  die.add(cube);
  const dots = new InstancedMesh(new CircleGeometry(0.098, 22), ink, 21);
  const matrix = new Matrix4();
  const facing = new Quaternion();
  const outward = new Vector3(0, 0, 1);
  let i = 0;
  for (const [value, normal] of Object.entries(FACES)) {
    const [u, v] = faceAxes(normal);
    facing.setFromUnitVectors(outward, new Vector3(...normal));
    for (const [a, b] of PIPS[value]) {
      const at = new Vector3(...normal.map((c, k) => c * 0.503 + u[k] * a * 0.27 + v[k] * b * 0.27));
      dots.setMatrixAt(i, matrix.compose(at, facing, new Vector3(1, 1, 1)));
      i += 1;
    }
  }
  die.add(dots);
  return die;
}

function buildTable(felt) {
  const color = FELT[felt] ?? FELT.green;
  const table = new Group();
  const cloth = new Mesh(new PlaneGeometry(44, 26), new MeshStandardMaterial({ color, roughness: 0.96 }));
  cloth.rotation.x = -Math.PI / 2;
  cloth.position.z = ARENA.wall + 13;
  cloth.receiveShadow = true;
  table.add(cloth);

  // Rows of rubber pyramids that knock the dice about.
  const rows = 4;
  const across = 72;
  const cone = new ConeGeometry(DIAMOND * 0.52, 0.24, 4);
  cone.rotateX(Math.PI / 2);
  const rubber = new InstancedMesh(cone, new MeshStandardMaterial({ color, roughness: 0.7 }), rows * across);
  const matrix = new Matrix4();
  for (let i = 0; i < rows * across; i += 1) {
    const row = Math.floor(i / across);
    rubber.setMatrixAt(i, matrix.makeTranslation(((i % across) - across / 2 + (row % 2) / 2) * DIAMOND, 0.24 + row * DIAMOND * 0.72, ARENA.wall - 0.14));
  }
  rubber.castShadow = rubber.receiveShadow = true;
  const backing = new Mesh(new BoxGeometry(44, 2.2, 0.3), new MeshStandardMaterial({ color, roughness: 0.9 }));
  backing.position.set(0, 0.9, ARENA.wall - 0.4);
  const wood = new MeshPhysicalMaterial({ color: 0x6b3416, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 });
  const rail = new Mesh(new RoundedBoxGeometry(44, 0.7, 2.4, 4, 0.28), wood);
  rail.position.set(0, 2.05, ARENA.wall - 1.4);
  rail.receiveShadow = true;
  const trim = new Mesh(new BoxGeometry(44, 0.07, 0.07), new MeshStandardMaterial({ color: 0xe2ac4a, metalness: 1, roughness: 0.25 }));
  trim.position.set(0, 1.78, ARENA.wall - 0.17);
  table.add(rubber, backing, rail, trim);
  return table;
}

export function createSolidDice(host, { felt = "green" } = {}) {
  const { eye, look, fov } = ARENA.camera;
  const stage = new Stage(host, { fov });
  stage.canvas.removeAttribute("tabindex");
  const scene = new Scene();
  const body = new MeshPhysicalMaterial({ color: 0xc8102e, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x5a0512, emissiveIntensity: 0.35 });
  const ink = new MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.5, emissive: 0xfffaf0, emissiveIntensity: 0.22 });
  const dice = [buildDie(body, ink), buildDie(body, ink)];
  const key = new SpotLight(0xffe6c2, 480, 40, 0.75, 0.8);
  key.position.set(-4.5, 13, 5);
  key.target.position.set(0, 0, -1);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  const cool = new PointLight(0x5fd6d2, 40, 24);
  cool.position.set(8, 4, 2);
  scene.add(buildTable(felt), ...dice, key, key.target, cool);
  stage.setScene(scene, "indoor");
  const target = new Vector3(...look);
  const away = new Vector3(...eye).sub(target);

  let shown = null;
  const painter = {
    draw(state) {
      shown = state;
      const { dice: poses } = state;
      poses.forEach(({ p, q }, i) => {
        dice[i].position.set(...p);
        dice[i].quaternion.set(...q);
      });
      stage.camera.position.copy(away).multiplyScalar(Math.max(1, 1.75 / (stage.width / stage.height))).add(target);
      stage.camera.lookAt(target);
      stage.frame(performance.now());
    },
    dispose() {
      scene.traverse((node) => { node.geometry?.dispose(); node.material?.dispose?.(); });
      stage.destroy();
    },
  };
  // Resizing wipes the canvas, and nothing else would redraw dice at rest.
  stage.onResize = () => { if (shown) painter.draw(shown); };
  return painter;
}
