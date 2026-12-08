import "./style.css";
import * as THREE from "three";

const canvas = document.querySelector("#space");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#03040a");
scene.fog = new THREE.FogExp2("#03040a", 0.009);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  400
);

camera.position.set(0, 0, 14);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

// ---------- Star field ----------

function createStars(count, spread, zStart, zEnd, size, color) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const base = new THREE.Color(color);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - .5) * spread;
    positions[i * 3 + 1] = (Math.random() - .5) * spread;
    positions[i * 3 + 2] = zStart + Math.random() * (zEnd - zStart);

    const variation = .65 + Math.random() * .7;
    colors[i * 3] = base.r * variation;
    colors[i * 3 + 1] = base.g * variation;
    colors[i * 3 + 2] = base.b * variation;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3)
  );
  geometry.setAttribute(
    "color",
    new THREE.BufferAttribute(colors, 3)
  );

  const material = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: .9,
    sizeAttenuation: true,
    depthWrite: false
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);
  return points;
}

const starLayers = [
  createStars(3200, 100, -90, 25, .075, "#a9c8ff"),
  createStars(1500, 100, -90, 25, .12, "#d5aaff"),
  createStars(700, 100, -90, 25, .16, "#fff0d0")
];

// ---------- Nebula sprites ----------

function makeNebulaTexture(colorA, colorB) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;

  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 3, 128, 128, 125);

  g.addColorStop(0, colorA);
  g.addColorStop(.28, colorB);
  g.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  return new THREE.CanvasTexture(c);
}

const nebulae = [
  { z: 2, x: -8, y: 4, color: ["rgba(75,120,255,.32)", "rgba(90,40,190,.18)"] },
  { z: -11, x: 7, y: -3, color: ["rgba(255,90,190,.28)", "rgba(130,50,180,.15)"] },
  { z: -23, x: -7, y: 3, color: ["rgba(50,220,210,.25)", "rgba(40,90,180,.15)"] },
  { z: -34, x: 8, y: 4, color: ["rgba(255,170,90,.25)", "rgba(180,70,120,.15)"] },
  { z: -47, x: -5, y: -3, color: ["rgba(140,100,255,.3)", "rgba(70,50,180,.15)"] }
];

nebulae.forEach((item, index) => {
  const texture = makeNebulaTexture(...item.color);

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: .8
  });

  const sprite = new THREE.Sprite(material);
  sprite.position.set(item.x, item.y, item.z);
  sprite.scale.set(23, 16, 1);
  scene.add(sprite);
});

// ---------- Project objects ----------

const objects = [];

function addPlanet(x, y, z, radius, color, ringColor) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const sphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(radius, 3),
    new THREE.MeshStandardMaterial({
      color,
      roughness: .48,
      metalness: .25,
      emissive: color,
      emissiveIntensity: .12
    })
  );

  group.add(sphere);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.55, .025, 6, 96),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: .8
    })
  );

  ring.rotation.x = 1.05;
  ring.rotation.y = .3;
  group.add(ring);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.9, .009, 4, 96),
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: .35
    })
  );

  ring2.rotation.x = .8;
  group.add(ring2);

  scene.add(group);
  objects.push(group);
  return group;
}

function addWireStructure(x, y, z, color) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const geometry = new THREE.IcosahedronGeometry(2.1, 1);
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: .7
    })
  );

  group.add(wire);

  const inner = new THREE.Mesh(
    new THREE.OctahedronGeometry(.8, 1),
    new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity: .6
    })
  );

  group.add(inner);
  scene.add(group);
  objects.push(group);
  return group;
}

addPlanet(-6, 2, 1, 1.25, "#5b70cb", "#83e6f1");
addWireStructure(7, -1, -11, "#d68aff");
addPlanet(-7, 1, -23, 1.5, "#3b9eaa", "#6ce9e0");
addWireStructure(7, 2, -35, "#e5a1ff");
addPlanet(-6, -2, -47, 1.2, "#c16b9b", "#f7b47c");

// ---------- Ambient lighting ----------

scene.add(new THREE.AmbientLight("#8290bb", 1.2));

const lightA = new THREE.PointLight("#76cfff", 45, 50);
lightA.position.set(-5, 5, 5);
scene.add(lightA);

const lightB = new THREE.PointLight("#c07aff", 55, 55);
lightB.position.set(6, -3, -20);
scene.add(lightB);

const lightC = new THREE.PointLight("#ff9dba", 40, 50);
lightC.position.set(-4, 4, -40);
scene.add(lightC);

// ---------- Scroll-driven camera ----------

const sections = [...document.querySelectorAll(".scene-section")];
let scrollProgress = 0;
let targetProgress = 0;

function updateScroll() {
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  targetProgress = maxScroll > 0 ? scrollY / maxScroll : 0;
}

window.addEventListener("scroll", updateScroll, { passive: true });
updateScroll();

// The text only animates in once. It stays readable for the
// entire time its section is active.
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      sections.forEach(section => section.classList.remove("is-active"));
      entry.target.classList.add("is-active");
    }
  });
}, {
  threshold: .42
});

sections.forEach(section => observer.observe(section));
sections[0].classList.add("is-active");

// ---------- Mouse movement ----------

let pointerX = 0;
let pointerY = 0;
let targetX = 0;
let targetY = 0;

window.addEventListener("pointermove", (event) => {
  targetX = (event.clientX / innerWidth - .5) * 2;
  targetY = (event.clientY / innerHeight - .5) * 2;
}, { passive: true });

// ---------- Animation loop ----------

const clock = new THREE.Clock();


function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Frame-rate independent smoothing
  const smooth = 1 - Math.exp(-7.5 * delta);

  scrollProgress += (targetProgress - scrollProgress) * smooth;

  pointerX += (targetX - pointerX) * smooth;
  pointerY += (targetY - pointerY) * smooth;

  const travel = scrollProgress * 62;

  camera.position.z = 14 - travel;
  camera.position.x = pointerX * .75;
  camera.position.y = -pointerY * .55;

  camera.lookAt(
    pointerX * 1.5,
    -pointerY,
    camera.position.z - 11
  );

  starLayers.forEach((layer, index) => {
    layer.rotation.z = elapsed * (.0015 + index * .0005);
    layer.position.z = (elapsed * (index + 1) * .12) % 4;
  });

  objects.forEach((object, index) => {
    object.rotation.y = elapsed * (.12 + index * .025);
    object.rotation.x = Math.sin(elapsed * .3 + index) * .12;
  });

  renderer.render(scene, camera);
}

animate();

// ---------- Resize ----------

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
});

