import * as T from 'three'

const cube = new T.BoxGeometry()
const materials = new Map()
function mesh(parent, shape, color, x, y, z) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, flatShading: true }))
  const m = new T.Mesh(shape, materials.get(color))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

function box(parent, color, x, y, z, w, h, d) {
  const m = mesh(parent, cube, color, x, y, z)
  m.scale.set(w, h, d)
  return m
}

const orange = 0xff581a, white = 0xfff6df, dark = 0x203245
export function airplane() {
  const body = new T.Group()
  const hull = new T.CylinderGeometry(0.25, 0.86, 6.6, 12)
  mesh(body, hull, white, 0, 0, 0.45).rotation.x = Math.PI / 2
  mesh(body, new T.CylinderGeometry(0.86, 0.78, 1, 12), orange, 0, 0, -3.35).rotation.x = Math.PI / 2
  mesh(body, new T.SphereGeometry(1, 12, 10), 0x244963, 0, 0.49, -0.95).scale.set(0.66, 0.79, 1.55)
  box(body, orange, 0, 0.66, 3, 0.15, 1.9, 1.05).rotation.x = 0.35
  box(body, white, 0, 1.18, 3.19, 0.16, 0.21, 1.13)
  box(body, orange, 0, 0.14, 3, 4.2, 0.13, 0.95)
  for (const s of [-1, 1]) {
    const wing = new T.Group()
    body.add(wing)
    wing.rotation.z = s * 0.055
    box(wing, white, s * 2.55, -0.18, -0.62, 5.1, 0.22, 1.78)
    box(wing, orange, s * 5.44, -0.18, -0.62, 0.72, 0.23, 1.78)
    box(wing, orange, s * 4.69, -0.18, -0.62, 0.18, 0.24, 1.8)
    box(wing, dark, s * 3.8, -0.064, 0, 2.5, 0.01, 0.04)
    box(body, dark, s * 0.92, -0.86, -0.82, 0.11, 1.4, 0.15).rotation.z = s * 0.58
    mesh(body, new T.CylinderGeometry(0.36, 0.36, 0.24, 12), 0x171e29, s * 1.29, -1.42, -0.82).rotation.z = Math.PI / 2
  }
  const prop = box(body, dark, 0, 0, -3.92, 0.15, 3.3, 0.08)
  return { body, prop }
}

function height(x, z) {
  const side = Math.abs(x) - 320 + 110 * Math.sin(z / 300)
  const ridge = Math.max(0, side, Math.abs(z + 900) - 1750)
  return Math.min(820, ridge * 0.49) * (0.84 + 0.24 * Math.cos(x / 192 + z / 375)
    + 0.15 * Math.sin(z / 122 - x / 257) + 0.07 * Math.sin(x / 65 + z / 78))
}

const spacing = 80
export function ground(x, z) {
  const a = Math.floor(x / spacing) * spacing, b = Math.floor(z / spacing) * spacing
  const u = (x - a) / spacing, v = (z - b) / spacing
  const edges = u * height(a + spacing, b) + v * height(a, b + spacing)
  return u + v <= 1 ? edges + (1 - u - v) * height(a, b)
    : (1 - v) * height(a + spacing, b) + (1 - u) * height(a, b + spacing)
      + (u + v - 1) * height(a + spacing, b + spacing)
}

function valley(scene) {
  const terrain = new T.PlaneGeometry(16000, 16000, 200, 200).rotateX(-Math.PI / 2).toNonIndexed()
  const pos = terrain.attributes.position
  const colors = []
  for (let i = 0; i < pos.count; i += 3) {
    let y = 0
    for (let j = i; j < i + 3; j++) {
      const h = height(pos.getX(j), pos.getZ(j))
      pos.setY(j, h)
      y += h / 3
    }
    const c = new T.Color(y > 775 ? 0xf6f5ec : y > 430 ? 0x637787 : y > 120 ? 0x397069 : 0x89ad5a)
    c.multiplyScalar(0.82 + Math.random() * 0.28)
    for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b)
  }
  terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  terrain.computeVertexNormals()
  scene.add(new T.Mesh(terrain, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true })))
  const trees = new T.InstancedMesh(new T.ConeGeometry(1, 1, 6), new T.MeshStandardMaterial({flatShading:true}), 9000)
  const tree = new T.Object3D()
  for (let i = 0; i < trees.count; i++) {
    const x = (Math.random() < 0.5 ? -1 : 1) * (105 + Math.random() * 960)
    const z = Math.random() * 4000 - 3000
    const h = 7 + Math.random() * 22
    tree.scale.set(h * 0.24, h, h * 0.24)
    tree.position.set(x, ground(x, z) + h * 0.4, z)
    tree.updateMatrix()
    trees.setMatrixAt(i, tree.matrix)
    trees.setColorAt(i, new T.Color(Math.random() > 0.5 ? 0x215947 : 0x327158))
  }
  scene.add(trees)
}

function airfield(scene) {
  box(scene, 0x424c58, 0, 0, -250, 32, 0.08, 650)
  for (let z = 60; z > -570; z -= 18) box(scene, white, 0, 0.05, z, 0.42, 0.02, 9)
  for (const s of [-1, 1]) {
    box(scene, white, s * 15, 0.05, -250, 0.24, 0.02, 645)
    for (let i = 0; i < 5; i++) box(scene, white, s * (4 + i * 2), 0.05, -22, 1.2, 0.02, 10)
    for (let z = 45; z > -570; z -= 24) {
      box(scene, dark, s * 16.8, 0.19, z, 0.18, 0.38, 0.18)
      box(scene, 0xffcc53, s * 16.8, 0.44, z, 0.36, 0.18, 0.36)
    }
  }
  for (const z of [-70, -120, -170]) {
    box(scene, 0xdadfdb, -65, 5, z, 30, 10, 37)
    box(scene, 0xbd4933, -65, 10, z, 31, 1, 38)
    box(scene, 0x394655, -49.9, 4, z, 0.3, 8, 31)
  }
  box(scene, white, 53, 10, -108, 8, 20, 8)
  box(scene, dark, 53, 21, -108, 14, 5, 14)
  box(scene, orange, 53, 24, -108, 15, 1, 15)
  box(scene, dark, 53, 27, -108, 0.3, 7, 0.3)
  box(scene, white, 23, 4, -48, 0.14, 8, 0.14)
  for (let i = 0; i < 5; i++) {
    mesh(scene, new T.CylinderGeometry(0.55 - i * 0.06, 0.49 - i * 0.06, 0.9, 10),
      i % 2 ? white : orange, 23.44 + i * 0.87, 8 - i * 0.2, -48).rotation.z = 1.34
  }
}

export function world() {
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0xc4e1ec, 0.00044)
  scene.add(new T.HemisphereLight(0xfffaff, 0xc9daed, 1.7))
  const sun = new T.DirectionalLight(0xffebc7, 2.1)
  sun.position.set(500, 700, 300)
  scene.add(sun)
  const sky = new T.Mesh(new T.SphereGeometry(6500, 32, 24), new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;
      void main(){
        float h=max(0.,normalize(dir).y);
        gl_FragColor=vec4(mix(vec3(.83,.93,.96),vec3(.055,.43,.79),pow(min(h*1.6,1.),.65)),1.);
      }`
  }))
  scene.add(sky)
  const puff = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < 35; i++) {
    const angle = i * 2.4, radius = 1100 + Math.random() * 1600
    const y = 380 + Math.random() * 460
    for (let j = 0; j < 6; j++) {
      mesh(scene, puff, 0xffffff, radius * Math.sin(angle) + j * 68, y, radius * Math.cos(angle))
        .scale.set(125, 35 + Math.random() * 64, 95)
    }
  }
  valley(scene)
  airfield(scene)
  const gates = [[0, 22, -450], [0, 55, -850], [60, 84, -1250], [135, 108, -1650], [125, 120, -2050]]
    .map(coords => {
      const ring = new T.Mesh(new T.TorusGeometry(21, 1.15, 8, 64), new T.MeshBasicMaterial({color:0xffad31}))
      ring.position.set(...coords)
      scene.add(ring)
      return ring
    })
  const shadow = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: 0x101927, transparent: true }))
  shadow.rotation.x = -Math.PI / 2
  shadow.scale.set(5.6, 2.2, 1)
  scene.add(shadow)
  return { scene, sky, shadow, gates }
}
