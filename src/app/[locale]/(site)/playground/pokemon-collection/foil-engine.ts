import {
  Matrix4,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  MathUtils,
} from "three";
import {
  Holo,
  shotCamera,
  shotRotation,
} from "../../../../../../vendor/holospot/holo";

type Finish = "prism" | "vortex";
const engines = new Map<Finish, ReturnType<typeof createEngine>>();
async function createEngine(material: Finish) {
  const renderer = new WebGLRenderer();
  renderer.setSize(512, 512);
  const holo = new Holo(renderer, { assets: "/vendor/holospot/" });
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const mesh = holo.card({ material, widthMm: 88, heightMm: 88, size: 1 });
  scene.add(mesh);
  const object = holo.get(mesh)!;
  await object.ready;
  shotCamera(camera, object, { aspect: 1 });
  const pose = shotRotation(object.pose);
  const matrix = new Matrix4();
  // Project the foil in the original studio. Undo the projection of its surface
  // so the DOM applies the card's perspective exactly once, including the text.
  function render(x: number, y: number) {
    mesh.rotation.set(
      pose.x + MathUtils.degToRad(x),
      pose.y + MathUtils.degToRad(y),
      pose.z,
    );
    mesh.updateMatrixWorld();
    holo.render(scene, camera);
    const m = matrix
      .copy(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(mesh.matrixWorld).elements;
    return new Matrix4()
      .set(
        m[0] * 0.49,
        -m[4] * 0.49,
        0,
        m[12] * 0.49,
        -m[1] * 0.49,
        m[5] * 0.49,
        0,
        -m[13] * 0.49,
        0,
        0,
        1,
        0,
        m[3],
        -m[7],
        0,
        m[15],
      )
      .invert();
  }
  const still = render(0, 0);
  const snapshot = document.createElement("canvas");
  snapshot.width = snapshot.height = 512;
  snapshot.getContext("2d")!.drawImage(renderer.domElement, 0, 0, 512, 512);
  return {
    draw(canvas: HTMLCanvasElement, x: number, y: number) {
      const moving = x !== 0 || y !== 0;
      const transform = moving ? render(x, y) : still.clone();
      const size = canvas.clientWidth;
      if (!size) return;
      const e = transform.elements;
      // Normalize homogeneous coordinates before WebKit applies transform-origin.
      transform.multiplyScalar(1 / e[15]);
      e[12] *= size;
      e[13] *= size;
      e[3] /= size;
      e[7] /= size;
      canvas.style.transform = "matrix3d(" + e.join(",") + ")";
      canvas
        .getContext("2d")!
        .drawImage(moving ? renderer.domElement : snapshot, 0, 0, 512, 512);
      canvas.dataset.rendered = material;
    },
    dispose() {
      holo.dispose();
      mesh.geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

let users = 0;
export function mount(
  canvas: HTMLCanvasElement & { ontiltfoil?: (x: number, y: number) => void },
  material: Finish,
) {
  users++;
  let engine = engines.get(material);
  if (!engine) {
    engine = createEngine(material);
    engines.set(material, engine);
  }
  let active = true;
  let observer: ResizeObserver | undefined;
  engine
    .then(({ draw }) => {
      if (!active) return;
      const paint = () => draw(canvas, 0, 0);
      observer = new ResizeObserver(paint);
      observer.observe(canvas);
      let lastX = 0,
        lastY = 0;
      canvas.ontiltfoil = (x, y) => {
        if (Math.abs(x - lastX) + Math.abs(y - lastY) < 0.09) return;
        lastX = x;
        lastY = y;
        draw(canvas, x, y);
      };
      paint();
    })
    .catch(() => {
      canvas.dataset.rendered = "unavailable";
    });
  return () => {
    active = false;
    observer?.disconnect();
    delete canvas.ontiltfoil;
    if (--users === 0) disposeFoils();
  };
}
function disposeFoils() {
  for (const engine of engines.values())
    engine.then((e) => e.dispose()).catch(() => {});
  engines.clear();
}
