import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ball, bake, group, lock, mesh, tau, texture, up, vec } from './shapes.js'

export const radius = 9.4
const length = radius * tau
export const worlds = [
  { name: '樱花星球', grass: '#84d964', tint: '#d2fa74', leaf: 0x51bb54, blossom: [0xff7eaf,0xffafd1,0xffc1d6], path: '#ffdc94' },
  { name: '薄荷星球', grass: '#47cdb0', tint: '#a3f7bd', leaf: 0x18a39c, blossom: [0x6697ff,0x77deff,0xacf6fc], path: '#ffe5bd' },
  { name: '蜜糖星球', grass: '#ffab61', tint: '#ffda68', leaf: 0xc76351, blossom: [0xa35aef,0xe698ff,0xffafd9], path: '#fff0c4' },
]

export function randomSequence(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

// Distances measured on a sphere, with the equator running through the spawn.
export function point(x, distance) {
  const a = x / radius, b = distance / radius
  return vec(Math.sin(a), Math.cos(a)*Math.cos(b), -Math.cos(a)*Math.sin(b))
}

export function place(parent, normal, height = 0) {
  const obj = group(parent)
  obj.quaternion.setFromUnitVectors(up, normal)
  obj.position.copy(normal).multiplyScalar(radius + height)
  return obj
}

export function track(d, level) {
  const a = d / radius
  return 2.55 * Math.sin((2 + level) * a) + .4 * Math.sin(5*a)
}

function groundMap(style, level, random) {
  const map = texture(2048,1024, (ctx,w,h) => {
    ctx.fillStyle = style.grass
    ctx.fillRect(0,0,w,h)
    for (let i = 0; i < 720; i++) {
      const x = random()*w, y = random()*h, r = 30 + random()*120
      const gradient = ctx.createRadialGradient(x,y,0,x,y,r)
      const color = random() < .47 ? '#007249' : style.tint
      gradient.addColorStop(0, color+'4c')
      gradient.addColorStop(1, color+'00')
      ctx.fillStyle = gradient
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    const k = w / length
    const center = x => h/2 - track(x/k,level)*k
    function dot(x,y,r,color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(x,y,r,r*.78,random(),0,tau)
      ctx.fill()
    }
    for (let i=0; i<42000; i++) {
      dot(random()*w,random()*h,.6+random()*3, random()>.6 ? '#ffffab44' : '#38794126')
    }
    for (let x=-70; x<w+70; x+=2) {
      const y = center(x)
      dot(x,y,49+Math.sin(x*.083)*4+random()*6, '#efc87048')
    }
    for (let x=-70; x<w+70; x+=3) {
      dot(x,center(x),40+Math.sin(x*.083)*4+random()*5,style.path)
    }
    for (let i=0; i<3200; i++) {
      const x = random()*w
      dot(x,center(x) + (random()-.5)*104, .4+random()**5*3, random() > .55 ? '#fff3bf8a' : '#dc8a382d')
    }
  })
  map.anisotropy = 4
  map.wrapS = T.RepeatWrapping
  return map
}

function terrain(parent, style, level, random) {
  const geometry = new T.SphereGeometry(radius, 160, 80)
  const positions = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i=0; i<positions.count; i++) {
    const p = point((uv.getY(i)-.5)*length/2, uv.getX(i)*length)
    positions.setXYZ(i,...p.multiplyScalar(radius).toArray())
  }
  const indices = geometry.index.array
  for (let i=0; i<indices.length; i+=3) {
    const first = indices[i]
    indices[i] = indices[i+1]
    indices[i+1] = first
  }
  geometry.computeVertexNormals()
  const map = groundMap(style,level,random)
  mesh(parent, geometry, new T.MeshLambertMaterial({map}))
  const ctx = map.image.getContext('2d')
  // Project soft contact shadows into the grass once, in the same coordinates as the path.
  return function shade(x,d,size) {
    const k = map.image.width/length
    for (const offset of [-length,0,length]) {
      ctx.save()
      ctx.translate((d+offset)*k, map.image.height/2-x*k)
      ctx.scale(size*k/Math.cos(x/radius),size*k)
      const gradient = ctx.createRadialGradient(0,0,0,0,0,1)
      gradient.addColorStop(0,'#171333aa')
      gradient.addColorStop(.57,'#2f214047')
      gradient.addColorStop(1,'#3a185000')
      ctx.fillStyle = gradient
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
  }
}

let shadeMap
function createShadow() {
  return texture(128,128,ctx => {
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#ffffff')
  gradient.addColorStop(.55,'#ffffff94')
  gradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,128,128)
})
}
export function shadow(parent, size, opacity = .46) {
  shadeMap ??= createShadow()
  const plane = mesh(parent, new T.PlaneGeometry(size,size), new T.MeshBasicMaterial({
    color: 0x452858, map: shadeMap, transparent:true, opacity, depthWrite:false,
  }), 0,.016,0)
  plane.rotation.x = -Math.PI/2
  return plane
}

const blob = new T.IcosahedronGeometry(1,1)
const unit = blob.attributes.position
blob.setAttribute('normal',unit.clone())
function clump(parent, color, x,y,z, w,h=w,d=w) {
  const bud = mesh(parent,blob,color,x,y,z)
  bud.scale.set(w,h,d)
  return bud
}

function tree(root, style, random) {
  const wood = 0xad5e45
  lock(root, wood, [[0,-.18,0],[.055,.424,0],[-.12,1.25,.03],[.21,2.17,0]], [.33,.23,.181,.132])
  for (const s of [-1,1]) {
    lock(root, wood, [[0,.807,0],[s*.544,1.21,.01],[s*.958,1.94,0]], [.145,.12,.074])
  }
  for (let i=0; i<9; i++) {
    const a = tau*i/9
    const x = Math.cos(a)*.851, z = Math.sin(a)*.73
    const y = 1.99 + random()*.277
    clump(root,style.blossom[i%2],x,y,z,.732,.665,.672)
    for (let j=0; j<6; j++) {
      const b = random()*tau, r = .134+random()*.215
      clump(root,style.blossom[+(j%3>0)],x+Math.cos(b)*.597,y+random()*.65-.384,z+Math.sin(b)*.59,r)
    }
    clump(root,style.blossom[1+i%2],x*.72,y+.632,z*.72,.81,.725,.824)
  }
  clump(root,style.blossom[2],0,3.14,0,.926,.682,.955)
  for (let i=0;i<12;i++) {
    const a = i*2.4, r = .21 + random()*.24
    clump(root, i%2 ? style.leaf : 0x95dd41, Math.cos(a)*.574,.098,Math.sin(a)*.574,r,r*.91,r)
  }
  bake(root)
}

function sign(root) {
  const plank = (w,h,d, color, x,y,z) =>
    mesh(root, new RoundedBoxGeometry(w,h,d,2,.045), color, x,y,z)
  plank(.148,1.16,.153,0x935333,0,.52,0)
  plank(1.116,.536,.148,0x83402c,0,.891,0)
  plank(1.055,.452,.051,0xe69441,0,.9,.074)
  plank(.498,.103,.048,0xfffae1,0,.9,.113)
  for (const i of [-1,1]) {
    plank(.28,.1,.048,0xfffae1,.169,.9+i*.076,.113).rotation.z = -i*.697
    ball(root,0x9f5430,.444*i,.9,.108,.029)
  }
  bake(root)
}

function mushroom(root) {
  ball(root,0xffeaca,0,.17,0,.118,.192,.12,true)
  ball(root,0xff4849,0,.342,0,.293,.217,.294,true)
  for (let i=0;i<5;i++) {
    const a = tau*i/5
    clump(root,0xfff1ce,.211*Math.sin(a),.45,.211*Math.cos(a),.059)
  }
  clump(root,0xfff1ce,0,.542,0,.068,.03,.068)
}

// A single colored mesh for the meadow. Each blade bends along the local normal.
function meadow(parent, style, level, random) {
  const vertices = [], colors = [], normals = []
  const palette = [style.leaf,0xc2ee50,0x62be48,0xa6e34a].map(c=>new T.Color(c))
  const flowers = [0xfffcf3,0xffe238,0xff749d,0xffffff,0xffa3c9,0x9f91ff].map(c=>new T.Color(c))
  const gold = new T.Color(0xffad04)
  const p = vec(), a = vec(), b = vec(), c = vec()
  function vertex(point, normal, color, strength=1) {
    vertices.push(...point.toArray())
    normals.push(...normal.toArray())
    colors.push(color.r*strength,color.g*strength,color.b*strength)
  }
  for (let i=0; i<5500; i++) {
    const d = random()*length, x = Math.asin(random()*2-1)*radius
    if (Math.abs(x-track(d,level)) < 1.23+random()*.46) continue
    const n = point(x,d)
    const east = vec(0,Math.sin(d/radius),Math.cos(d/radius))
    const north = n.clone().cross(east)
    p.copy(n).multiplyScalar(radius-.009)
    const scale = .064 + random()**2*.17
    for (let j=0; j<4; j++) {
      const color = palette[Math.floor(random()*4)], side = random()-.5
      a.copy(p).addScaledVector(north,side*.234).addScaledVector(east,random()*.1)
      b.copy(a).addScaledVector(north,.026 + scale*.16)
      c.copy(a).addScaledVector(n,scale*(random()*.66+.5)).addScaledVector(north,side*scale).addScaledVector(east,scale*(random()-.5))
      vertex(a,n,color,.64)
      vertex(b,n,color,.91)
      vertex(c,n,color,1.27)
    }
    if (random() > .166) continue
    const size = .064+random()*.091
    const color = flowers[Math.floor(random()*flowers.length)]
    const angle = random()*tau
    const v = north.clone().multiplyScalar(Math.cos(angle)).addScaledVector(east,Math.sin(angle))
    const u = n.clone().cross(v).multiplyScalar(.65).addScaledVector(n,.76)
    const center = p.clone().addScaledVector(n,scale*.65+size*.64)
    for (let j=0; j<15; j++) {
      const theta = j*tau/15
      const edge = (k,r) => center.clone().addScaledVector(v,Math.sin(k)*r).addScaledVector(u,Math.cos(k)*r)
      vertex(center,n,color,.84)
      vertex(edge(theta,size*(j%3 ? 1 : .52)),n,color,1.27)
      vertex(edge(theta+tau/15,size*((j+1)%3 ? 1 : .52)),n,color,1.27)
      if (j%3 === 0) {
        const lift = v.clone().cross(u).multiplyScalar(.006)
        for (const side of [-1,1]) {
          vertex(center.clone().addScaledVector(lift,side),n,gold)
          vertex(edge(theta,.38*size).addScaledVector(lift,side),n,gold)
          vertex(edge(theta+tau/5,.38*size).addScaledVector(lift,side),n,gold)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key,data] of Object.entries({position:vertices,color:colors,normal:normals})) {
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
  }
  mesh(parent,geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}

export function garden(parent, level) {
  const random = randomSequence(427 + level)
  const style = worlds[level]
  const shade = terrain(parent, style, level, random)
  meadow(parent, style, level, random)
  const trees = []
  function plant(x,d,scale) {
    const base = place(parent,point(x,d))
    shade(x,d,2.25*scale)
    const crown = group(base)
    crown.userData.size = scale
    crown.scale.setScalar(scale)
    tree(crown,style,random)
    trees.push(crown)
  }
  plant(-5.95,1.17,1.073)
  plant(6.26,1.99,1.09)
  plant(-4.92,5.42,.79)
  plant(5.26,5.33,.735)
  for (let d=11;d<length-6;d+=3.87) {
    plant(track(d,level) + (random()<.5 ? -1:1)*(3.7+random()*1.9), d, .7+random()*.428)
  }
  const board = place(parent,point(3.965,.05))
  sign(board)
  shadow(board,1)
  const details = group(parent)
  for (let i=0;i<103;i++) {
    const d = random()*length, x = (random()-.5)*24
    if (Math.abs(x-track(d,level)) < 2.23 || Math.abs(x)<5.1 && (d<5 || d>length-4)) continue
    const base = place(details,point(x,d))
    shade(x,d,i%4 ? .91 : .52)
    if (i%4 === 0) mushroom(base)
    else for(let j=0;j<5;j++) {
      const r = .111+random()*.286
      clump(base, i%3 ? (j%2 ? style.leaf : 0x98d938) : 0xa7adb2, random()-.5,.022,random()-.5,r,r*1.06,r)
    }
  }
  for (const [x,d,s] of [[-4.33,.73,1.23],[-3.87,.59,.836],[4.58,-.46,1.24],[5.08,-.45,.78],[-4.861,-2.2,1.3]]) {
    const base = place(details,point(x,d))
    shade(x,d,s*.46)
    base.scale.setScalar(s)
    mushroom(base)
  }
  for (const [x,d] of [[1.74,-1.62], [3.58,-2.48], [-3.51,-1.28], [-2.31,2.34], [4.07,1.84], [.63,-3.52]]) {
    const bush = place(details,point(x,d))
    shade(x,d,.67)
    for(let j=0;j<6;j++) {
      const angle = j*2.39
      const size = .56+random()*.66
      const bloom = group(bush,Math.sin(angle)*j*.095,.216*size,Math.cos(angle)*j*.095)
      bloom.scale.setScalar(size)
      const color = [0xfffdf6,0xff698a,0xffe134,0xffffff,0xff8741,0xfff4f0][j]
      clump(bloom,style.leaf,0,-.142,0,.031,.201,.034)
      for(const k of [-1,1]) {
        clump(bloom,style.leaf,.077*k,-.125,0,.109,.049,.057).rotation.z = .59*k
      }
      const face = group(bloom)
      face.rotation.x = -.86+random()*.49
      face.rotation.y = random()-.5
      for(let i=0;i<5;i++) {
        const a = i*tau/5
        clump(face,color,Math.sin(a)*.092,Math.cos(a)*.092,0,.068,.094,.054).rotation.z = -a
      }
      clump(face,0xffaf04,0,0,.045,.064,.064,.05)
    }
  }
  bake(details)
  return trees
}
