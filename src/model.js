import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const viewport = document.querySelector('#viewport');
const error = document.querySelector('#error');
const exportButton = document.querySelector('#download');
const levelHeights = [.21, 2.12, 4.12, 6.12];
const plan = { width: 80, depth: 70, height: 30, gate: 10, rows: 11,
  segments: [{ start: 12, bays: 7 }, { start: 36.6, bays: 10 }] };

try {
  createViewer();
} catch (cause) {
  error.hidden = false;
  exportButton.disabled = true;
  console.error(cause);
}

function createViewer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', '3D-модель палетного склада');
  viewport.prepend(renderer.domElement);

  const landscape = new THREE.Scene();
  landscape.background = new THREE.Color('#dce7ed');
  landscape.add(new THREE.HemisphereLight('#f5fbff', '#7b8e9b', 2.45));
  const sun = new THREE.DirectionalLight('#fff3db', 2.1);
  sun.position.set(-45, 80, 55);
  landscape.add(sun);

  const model = new THREE.Group();
  model.name = 'Pallet warehouse 80 x 70 x 30 m';
  landscape.add(model);
  const structure = new THREE.Group();
  structure.name = 'Warehouse structure';
  const frame = new THREE.Group();
  frame.name = 'Building envelope';
  const palletLayer = new THREE.Group();
  palletLayer.name = 'Example pallet occupancy';
  const annotation = new THREE.Group();
  landscape.add(annotation);
  model.add(structure, frame, palletLayer);

  const batches = new Map();
  function box(group, name, color, x, z, width, depth, base, height) {
    if (!batches.has(name)) batches.set(name, { group, color, transforms: [] });
    batches.get(name).transforms.push([x - 40, base + height / 2, 35 - z, width, height, depth]);
  }

  box(structure, 'Concrete slab', '#9cabb4', 40, 35, 80, 70, -.38, .36);
  box(structure, 'Main aisle surface', '#bbc7cf', 6.25, 35, 12.5, 70, -.016, .018);
  box(structure, 'Main aisle surface', '#bbc7cf', 77.5, 35, 5, 70, -.016, .018);
  for (const [y, depth] of [[9.5, 5], [34.1, 5], [67.3, 5.4]]) {
    box(structure, 'Main aisle surface', '#bbc7cf', 43.75, y, 62.5, depth, -.016, .018);
  }
  box(structure, 'Receiving', '#d2a554', 26.5, 4, 25, 6, 0, .027);
  box(structure, 'Dispatch', '#81a9c7', 56.5, 4, 25, 6, 0, .027);
  box(structure, 'Gate marking', '#238f78', 5, 1.15, plan.gate, 2.3, 0, .045);
  box(structure, 'Gate marking', '#238f78', 5, 4.4, .45, 4.2, 0, .045);
  for (const direction of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(.37, .045, 2.25),
      new THREE.MeshStandardMaterial({ color: '#238f78' }));
    wing.position.set(-35 + direction * .73, .0225, 35 - 5.82);
    wing.rotation.y = -direction * Math.PI / 4;
    structure.add(wing);
  }

  box(structure, 'Perimeter curb', '#536c7c', .12, 35, .24, 70, 0, .45);
  box(structure, 'Perimeter curb', '#536c7c', 79.88, 35, .24, 70, 0, .45);
  box(structure, 'Perimeter curb', '#536c7c', 40, 69.88, 80, .24, 0, .45);
  box(structure, 'Perimeter curb', '#536c7c', 45, .12, 70, .24, 0, .45);
  for (const x of [.1, 79.9]) {
    for (const y of [.1, 69.9]) {
      box(frame, 'Envelope corner posts', '#7896a8', x, y, .20, .20, 0, plan.height);
    }
    box(frame, 'Envelope top outline', '#7896a8', x, 35, .16, 70, 29.84, .16);
  }
  for (const y of [.1, 69.9]) {
    box(frame, 'Envelope top outline', '#7896a8', 40, y, 80, .16, 29.84, .16);
  }

  const cargo = [['Kraft loads', '#c7884f'], ['Light cartons', '#d6ae77'], ['Wrapped loads', '#7eaeb5']];
  for (let row = 0; row < plan.rows; row++) {
    const x = 12.5 + 6 * row;
    for (const [segmentIndex, { start, bays }] of plan.segments.entries()) {
      for (let bay = 0; bay <= bays; bay++) {
        const y = start + bay * 2.8;
        for (const offset of [.055, 1.14, 1.36, 2.445]) {
          box(structure, 'Rack uprights', '#1d5472', x + offset, y, .1, .10, 0, 7.65);
        }
        for (const face of [.6, 1.9]) {
          for (const h of [1.1, 3.2, 5.3, 7.3]) {
            box(structure, 'Rack frame ties', '#346c88', x + face, y, 1.1, .055, h, .065);
          }
        }
        if (bay === bays) continue;
        for (const [tier, h] of levelHeights.entries()) {
          for (const beam of [.055, 1.14, 1.36, 2.445]) {
            box(structure, 'Rack beams', '#b86e28', x + beam, y + 1.4, .075, 2.7, h - .15, .15);
          }
          for (let side = 0; side < 2; side++) {
            for (let slot = 0; slot < 3; slot++) {
              const hash = (row * 4937 + bay * 787 + side * 251 + slot * 101 +
                tier * 71 + segmentIndex * 241) % 97;
              if (hash > (tier === 3 ? 31 : 48)) continue;
              const centerX = x + .625 + side * 1.25;
              const centerY = y + .54 + slot * .86;
              box(palletLayer, 'EPAL pallets', '#94613a', centerX, centerY, 1.2, .8, h, .144);
              const [name, color] = cargo[hash % cargo.length];
              box(palletLayer, name, color, centerX, centerY, 1.06, .73, h + .144, .59 + (hash % 6) * .1);
            }
          }
        }
      }
    }
  }

  const unitCube = new THREE.BoxGeometry(1, 1, 1);
  const matrix = new THREE.Matrix4();
  for (const [name, { color, group, transforms }] of batches) {
    const mesh = new THREE.InstancedMesh(unitCube, new THREE.MeshStandardMaterial({ color }),
      transforms.length);
    mesh.name = name;
    transforms.forEach(([x, y, z, width, height, depth], index) => {
      matrix.makeScale(width, height, depth);
      matrix.setPosition(x, y, z);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  function sign(text, x, y, height, color, width) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const context = canvas.getContext('2d');
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(2, 2, 508, 92, 37);
    context.fill();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = 'bold 43px system-ui, sans-serif';
    context.fillStyle = '#ffffff';
    context.fillText(text, 256, 48, 475);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
    sprite.position.set(x - 40, height, 35 - y);
    sprite.scale.set(width, width * .1875, 1);
    annotation.add(sprite);
  }
  sign('ВЪЕЗД 10 м', 5, -.8, 2.1, '#087560', 13);
  sign('ПРИЁМКА', 26.5, 4, 1.5, '#85541f', 12);
  sign('ОТГРУЗКА', 56.5, 4, 1.5, '#285573', 12);
  sign('ПРОЕЗД 5 м', 44, 34.1, .35, '#395364', 12);
  const capacity = plan.rows * 2 * plan.segments.reduce((sum, segment) => sum + segment.bays, 0) * 3;
  document.querySelector('#capacity').textContent = capacity.toLocaleString('ru-RU');

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 600);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minZoom = .52;
  controls.maxZoom = 7;
  controls.maxPolarAngle = Math.PI / 2 - .025;
  controls.addEventListener('change', render);

  function render() {
    renderer.render(landscape, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    const aspect = width / Math.max(height, 1);
    const vertical = Math.max(50, 60 / aspect);
    camera.left = -vertical * aspect;
    camera.right = vertical * aspect;
    camera.top = vertical;
    camera.bottom = -vertical;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  const presets = {
    orbit: { position: [92, 105, 121], target: [0, 7, 0], zoom: 1 },
    top: { position: [0, 135, .001], target: [0, 0, 0], zoom: 1.16 },
    gate: { position: [-62, 13, 69], target: [-24, 2.8, 13], zoom: 2 },
  };
  let view = 'orbit';
  function setView(next) {
    view = next;
    const preset = presets[next];
    camera.position.fromArray(preset.position);
    controls.target.fromArray(preset.target);
    camera.zoom = preset.zoom;
    camera.updateProjectionMatrix();
    controls.update();
    document.querySelectorAll('[data-view]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.view === next));
    });
    render();
  }
  document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => setView(button.dataset.view));
  });
  document.querySelector('#reset').addEventListener('click', () => setView(view));
  for (const [id, layer] of [['frame', frame], ['pallets', palletLayer], ['labels', annotation]]) {
    document.querySelector('#' + id).addEventListener('change', event => {
      layer.visible = event.target.checked;
      render();
    });
  }

  exportButton.addEventListener('click', async () => {
    exportButton.disabled = true;
    exportButton.textContent = 'Подготовка…';
    try {
      const glb = await new GLTFExporter().parseAsync(model, { binary: true, onlyVisible: false });
      const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'pallet-warehouse-80x70x30.glb';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      exportButton.textContent = 'Скачать GLB';
    } catch (cause) {
      console.error(cause);
      exportButton.textContent = 'Повторить экспорт';
    } finally {
      exportButton.disabled = false;
    }
  });

  resize();
  setView('orbit');
  new ResizeObserver(resize).observe(viewport);
}
