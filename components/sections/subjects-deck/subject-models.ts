import * as THREE from "three"

/**
 * Small three.js models for the HSC deck cards, built from primitives (no model files).
 * Colours: ink, steel and white, with one orange accent per model. Low-poly (≤ 24 segments per
 * primitive), with geometries and materials shared between models through one kit.
 */

export type ModelColors = { ink: string; steel: string; surface: string; orange: string }

export type SubjectModel = {
  group: THREE.Group
  /** Per-frame animation (electrons, pulsing traces); `t` is seconds since the scene started. */
  update?: (dt: number, t: number) => void
}

const UP = new THREE.Vector3(0, 1, 0)

export function createModelKit(colors: ModelColors) {
  const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o })
  const m = {
    ink: mat(colors.ink),
    steel: mat(colors.steel, { metalness: 0.35, roughness: 0.4 }),
    white: mat(colors.surface),
    orange: mat(colors.orange),
    /** Microchip traces: orange that pulses in brightness. */
    trace: mat(colors.orange, { emissive: colors.orange, emissiveIntensity: 0.4 }),
  }
  const g = {
    sphere: new THREE.SphereGeometry(1, 20, 14),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 12),
    cone: new THREE.ConeGeometry(1, 1, 16),
    box: new THREE.BoxGeometry(1, 1, 1),
    orbit: new THREE.TorusGeometry(0.85, 0.022, 8, 24),
  }
  // Built on first use, then shared by every graph model.
  let curveTube: THREE.TubeGeometry | null = null

  const ball = (r: number, material: THREE.Material, pos?: THREE.Vector3) => {
    const mesh = new THREE.Mesh(g.sphere, material)
    mesh.scale.setScalar(r)
    if (pos) mesh.position.copy(pos)
    return mesh
  }
  /** A thin cylinder from `a` to `b`. */
  const stick = (a: THREE.Vector3, b: THREE.Vector3, r: number, material: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(b, a)
    const mesh = new THREE.Mesh(g.cylinder, material)
    mesh.scale.set(r, dir.length(), r)
    mesh.position.copy(a).addScaledVector(dir, 0.5)
    mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
    return mesh
  }
  const block = (sx: number, sy: number, sz: number, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(g.box, material)
    mesh.scale.set(sx, sy, sz)
    mesh.position.set(x, y, z)
    return mesh
  }

  /** পদার্থবিজ্ঞান: orange nucleus, three steel orbits, an ink electron on each. */
  function atom(): SubjectModel {
    const group = new THREE.Group()
    group.add(ball(0.3, m.orange))
    const tilts: [number, number][] = [
      [Math.PI / 2, 0],
      [Math.PI / 2 - 1.05, 0.5],
      [Math.PI / 2 + 1.05, -0.5],
    ]
    const electrons: THREE.Mesh[] = []
    for (const [rx, rz] of tilts) {
      const orbit = new THREE.Group()
      orbit.rotation.set(rx, 0, rz)
      orbit.add(new THREE.Mesh(g.orbit, m.steel))
      const e = ball(0.085, m.ink)
      orbit.add(e)
      electrons.push(e)
      group.add(orbit)
    }
    return {
      group,
      update: (_dt, t) =>
        electrons.forEach((e, i) => {
          const a = t * (1.6 + i * 0.35) + i * 2.1
          e.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0)
        }),
    }
  }

  /** রসায়ন: benzene-style ring of ink carbons, steel bonds (alternate double), white hydrogens, orange O–H side group. */
  function molecule(): SubjectModel {
    const group = new THREE.Group()
    const R = 0.58
    const carbons = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 2
      return new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0)
    })
    carbons.forEach((p) => group.add(ball(0.15, m.ink, p)))
    carbons.forEach((a, i) => {
      const b = carbons[(i + 1) % 6]
      if (i % 2 === 0) {
        // Double bond: two parallel sticks, the inner one nudged towards the ring centre.
        const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5)
        const inward = mid.clone().multiplyScalar(-0.11 / mid.length())
        group.add(stick(a.clone().sub(inward.clone().multiplyScalar(0.4)), b.clone().sub(inward.clone().multiplyScalar(0.4)), 0.025, m.steel))
        group.add(stick(a.clone().add(inward).lerp(mid, 0.12), b.clone().add(inward).lerp(mid, 0.12), 0.02, m.steel))
      } else group.add(stick(a, b, 0.03, m.steel))
    })
    carbons.forEach((c, i) => {
      const out = c.clone().normalize()
      if (i === 0) {
        // Side group: orange oxygen with its own hydrogen (phenol-like).
        const o = c.clone().addScaledVector(out, 0.42)
        group.add(stick(c, o, 0.03, m.steel), ball(0.14, m.orange, o))
        const h = o.clone().add(new THREE.Vector3(0.3, 0.12, 0))
        group.add(stick(o, h, 0.025, m.steel), ball(0.08, m.white, h))
      } else {
        const h = c.clone().addScaledVector(out, 0.34)
        group.add(stick(c, h, 0.025, m.steel), ball(0.08, m.white, h))
      }
    })
    group.scale.setScalar(0.92)
    return { group }
  }

  /** জীববিজ্ঞান: DNA double helix (ink and steel strands, thin rungs, a few orange). Spins on its long axis. */
  function dna(): SubjectModel {
    const group = new THREE.Group()
    const steps = 14
    const r = 0.4
    for (let k = 0; k < steps; k++) {
      const y = -0.95 + (k / (steps - 1)) * 1.9
      const a = k * 0.62
      const pa = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
      const pb = new THREE.Vector3(Math.cos(a + Math.PI) * r, y, Math.sin(a + Math.PI) * r)
      group.add(ball(0.075, m.ink, pa), ball(0.075, m.steel, pb))
      group.add(stick(pa, pb, 0.016, k % 4 === 1 ? m.orange : m.steel))
    }
    return { group }
  }

  /** উচ্চতর গণিত: x, y, z axes with arrowheads and an orange curve through them. */
  function graph(): SubjectModel {
    const group = new THREE.Group()
    const L = 0.9
    const axes: [THREE.Vector3, THREE.Vector3][] = [
      [new THREE.Vector3(-L, 0, 0), new THREE.Vector3(L, 0, 0)],
      [new THREE.Vector3(0, -L, 0), new THREE.Vector3(0, L, 0)],
      [new THREE.Vector3(0, 0, -L), new THREE.Vector3(0, 0, L)],
    ]
    for (const [a, b] of axes) {
      group.add(stick(a, b, 0.02, m.ink))
      const tip = new THREE.Mesh(g.cone, m.ink)
      tip.scale.set(0.06, 0.16, 0.06)
      const dir = b.clone().sub(a).normalize()
      tip.position.copy(b).addScaledVector(dir, 0.06)
      tip.quaternion.setFromUnitVectors(UP, dir)
      group.add(tip)
    }
    if (!curveTube) {
      const pts = Array.from({ length: 25 }, (_, i) => {
        const t = -0.8 + (i / 24) * 1.6
        return new THREE.Vector3(t, 0.45 * Math.sin(t * Math.PI * 1.25), 0.35 * t * t - 0.1)
      })
      curveTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 8, false)
    }
    group.add(new THREE.Mesh(curveTube, m.orange))
    group.rotation.set(0.35, -0.5, 0)
    return { group }
  }

  /** তথ্য ও যোগাযোগ প্রযুক্তি: ink microchip, steel pins, raised centre, pulsing orange traces. */
  function chip(): SubjectModel {
    const group = new THREE.Group()
    const S = 1.2
    group.add(block(S, S, 0.14, m.ink))
    group.add(block(0.5, 0.5, 0.06, m.steel, 0, 0, 0.1))
    const pins = 6
    for (let i = 0; i < pins; i++) {
      const o = -S / 2 + ((i + 0.5) / pins) * S
      group.add(block(0.07, 0.2, 0.04, m.steel, o, S / 2 + 0.08, 0))
      group.add(block(0.07, 0.2, 0.04, m.steel, o, -S / 2 - 0.08, 0))
      group.add(block(0.2, 0.07, 0.04, m.steel, S / 2 + 0.08, o, 0))
      group.add(block(0.2, 0.07, 0.04, m.steel, -S / 2 - 0.08, o, 0))
    }
    // Traces from the centre square towards the pins on the top face.
    const z = 0.075
    for (const o of [-0.35, -0.12, 0.12, 0.35]) {
      group.add(block(0.025, 0.32, 0.012, m.trace, o, 0.42, z))
      group.add(block(0.025, 0.32, 0.012, m.trace, o, -0.42, z))
      group.add(block(0.32, 0.025, 0.012, m.trace, 0.42, o, z))
      group.add(block(0.32, 0.025, 0.012, m.trace, -0.42, o, z))
    }
    group.rotation.x = -0.45
    return { group, update: (_dt, t) => void (m.trace.emissiveIntensity = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 3))) }
  }

  const builders: Record<string, () => SubjectModel> = {
    "hsc-phy1": atom,
    "hsc-chem1": molecule,
    "hsc-bio1": dna,
    "hsc-hmath1": graph,
    "hsc-ict": chip,
  }

  return {
    /** The model for an HSC subject id, or null if it has none. */
    build: (subjectId: string): SubjectModel | null => builders[subjectId]?.() ?? null,
    dispose() {
      Object.values(m).forEach((x) => x.dispose())
      Object.values(g).forEach((x) => x.dispose())
      curveTube?.dispose()
    },
  }
}

export type ModelKit = ReturnType<typeof createModelKit>
