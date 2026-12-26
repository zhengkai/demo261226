import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const vec = (x, y, z) => new T.Vector3(x, y, z)
export const up = vec(0, 1, 0)
export const tau = 2 * Math.PI

export function attach(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object)
  object.position.set(x, y, z)
  return object
}

export function group(parent, ...pos) {
  return attach(parent, new T.Group(), ...pos)
}

const colors = new Map()
export function mesh(parent, geometry, color, ...position) {
  if (!color.isMaterial) {
    if (!colors.has(color)) colors.set(color, new T.MeshLambertMaterial({ color }))
    color = colors.get(color)
  }
  return attach(parent, new T.Mesh(geometry, color), ...position)
}

const sphere = new T.SphereGeometry(1, 24, 16)
const pebble = new T.SphereGeometry(1, 9, 6)
export function ball(parent, color, x, y, z, w, h = w, d = w, small = false) {
  const object = mesh(parent, small ? pebble : sphere, color, x, y, z)
  object.scale.set(w, h, d)
  return object
}

export function cylinder(parent, color, top, bottom, height, ...position) {
  return mesh(parent, new T.CylinderGeometry(top, bottom, height, 20), color, ...position)
}

// Sweep a tapered elliptical cross section along a curved spine.
export function lock(parent, color, points, widths, depth = 1, axis = [0, 0, 1]) {
  const curve = new T.CatmullRomCurve3(points.map(p => vec(...p)))
  const vertices = [], indices = []
  const rows = (points.length - 1) * 5, sides = 12
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, p = curve.getPoint(t), dir = curve.getTangent(t)
    const a = dir.clone().cross(vec(...axis)).normalize()
    const b = a.clone().cross(dir)
    const f = t * (widths.length - 1), j = Math.floor(f)
    const r = T.MathUtils.lerp(widths[j], widths[j + 1] ?? widths[j], f - j)
    for (let k = 0; k < sides; k++) {
      const angle = tau * k / sides
      vertices.push(...p.clone().addScaledVector(a, r * Math.cos(angle))
        .addScaledVector(b, r * depth * Math.sin(angle)).toArray())
      const m = i * sides + k, n = i * sides + (k + 1) % sides
      if (i) indices.push(m - sides, m, n, n, n - sides, m - sides)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(parent, geo, color)
}

function starShape(radius) {
  const shape = new T.Shape()
  const corners = Array.from({length:10}, (_,i)=>{
    const r = (i%2 ? .567 : 1) * radius
    return new T.Vector2(Math.sin(i*Math.PI/5)*r,Math.cos(i*Math.PI/5)*r)
  })
  corners.forEach((p,i)=>{
    const round = i%2 ? .12 : .244
    const start = p.clone().lerp(corners[(i+9)%10],round)
    const end = p.clone().lerp(corners[(i+1)%10],round)
    shape[i ? 'lineTo' : 'moveTo'](start.x,start.y)
    shape.quadraticCurveTo(p.x,p.y,end.x,end.y)
  })
  shape.closePath()
  return shape
}

export function star(parent, color, radius, x, y, z) {
  const bevel = radius * .13
  const geo = new T.ExtrudeGeometry(starShape(radius), {
    curveSegments: 4, depth: radius * .26, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4,
  })
  geo.translate(0, 0, -bevel)
  return mesh(parent, geo, color, x, y, z)
}

// Bake non-animated colored parts into one mesh per local coordinate frame.
const painted = new T.MeshLambertMaterial({ vertexColors: true })
export function bake(parent) {
  const parts = [], objects = []
  parent.updateWorldMatrix(true, true)
  const inverse = parent.matrixWorld.clone().invert()
  parent.traverse(object => {
    if (!object.isMesh || !object.material.isMeshLambertMaterial ||
        object.material.map || object.material.emissiveIntensity !== 1 || object.material.vertexColors) return
    const source = object.geometry
    const part = new T.BufferGeometry()
    for (const name of ['position', 'normal']) part.setAttribute(name, source.attributes[name].clone())
    part.setIndex(source.index || new T.BufferAttribute(
      Uint32Array.from({ length: part.attributes.position.count }, (_, i) => i), 1))
    part.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, object.matrixWorld))
    const rgb = new Float32Array(part.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) object.material.color.toArray(rgb, i)
    part.setAttribute('color', new T.BufferAttribute(rgb, 3))
    parts.push(part)
    objects.push(object)
  })
  if (!parts.length) return
  for (const object of objects) object.removeFromParent()
  return mesh(parent, mergeGeometries(parts), painted)
}

export function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
