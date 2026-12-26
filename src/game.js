import * as T from 'three'
import { attach, ball, bake, group, mesh, star, tau, texture, vec } from './shapes.js'
import { garden, place, radius, shadow } from './world.js'
import { hero, friends } from './hero.js'
import { Round } from './play.js'

function collectible(planet, item) {
  const base = place(planet,item.normal)
  shadow(base,1.02,.36)
  const jewel = group(base,0,item.height,0)
  star(jewel,new T.MeshLambertMaterial({color:0xfc9114,emissive:0x8f4000}),.402,0,0,0)
  const front = star(jewel,new T.MeshBasicMaterial({vertexColors:true}),.351,0,0,.052)
  const positions = front.geometry.attributes.position
  const colors = []
  for (let i=0; i<positions.count; i++) {
    const f = T.MathUtils.clamp(positions.getY(i)*1.8+.5,0,1)
    colors.push(...new T.Color(0xffb60a).lerp(new T.Color(0xfffb65),f).toArray())
  }
  front.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const shine = new T.MeshBasicMaterial({color:0xffffeb})
  ball(jewel,shine,-.062,.168,.153,.027,.073,.012,true).rotation.z = -.52
  ball(jewel,shine,-.12,.088,.15,.022,.02,.012,true)
  const glow = texture(128,128,ctx=>{
    const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'#fffac1ff')
    gradient.addColorStop(.45,'#ffcf3873')
    gradient.addColorStop(1,'#ffcf3800')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,128,128)
  })
  const halo = attach(jewel,new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
  halo.scale.setScalar(1.64)
  const sparkles = []
  for(let i=0;i<5;i++) {
    const angle = tau*i/5+.36
    const sparkle = group(jewel,Math.sin(angle)*.53,Math.cos(angle)*.49,.11)
    ball(sparkle,0xfffdb0,0,0,0,.021,.109,.02,true)
    ball(sparkle,0xfffdb0,0,0,0,.068,.022,.02,true)
    bake(sparkle)
    sparkles.push(sparkle)
  }
  const inverse = new T.Quaternion()
  return (time, rotation, camera) => {
    const p = item.normal.clone().applyQuaternion(rotation)
    base.visible = !item.taken && p.y>.57
    if (!base.visible) return
    jewel.scale.setScalar(T.MathUtils.smoothstep(p.y,.57,.8))
    jewel.position.y = item.height+.089*Math.sin(time*2.75)
    inverse.multiplyQuaternions(rotation,base.quaternion).invert()
    jewel.quaternion.copy(inverse).multiply(camera.quaternion)
    jewel.rotateY(Math.sin(time*2+item.height*6)*.46)
    jewel.rotateZ(Math.sin(time*1.54)*.145)
    sparkles.forEach((spark,i) => spark.scale.setScalar(.61+.51*Math.sin(time*4+i*2)))
  }
}

function thorn(planet,item) {
  const base = place(planet,item.normal)
  const body = group(base,0,.37,0)
  ball(body,0x52316e,0,0,0,.39,.35,.375)
  for(let i=0;i<12;i++) {
    const point = group(body)
    point.rotation.z=(i%3-1)*.96
    point.rotation.x=i*2.4
    mesh(point,new T.ConeGeometry(.107,.29,8),0x9a61bf,0,.414,0)
  }
  for(const side of [-1,1]) {
    ball(body,0xfff3b6,.126*side,.019,.355,.072,.099,.033)
    ball(body,0x251332,.117*side,.004,.386,.027,.051,.016)
  }
  bake(body)
  shadow(base,1.23)
  return time => {
    body.rotation.y = time*.97
    body.position.y = .408+Math.sin(time*4)*.08
  }
}

function makeParticles(scene) {
  const dots = []
  const shape = new T.OctahedronGeometry(.075)
  const materials = [0xfffd93,0xffbc44,0xffffff,0xffa4b7].map(color => new T.MeshBasicMaterial({ color }))
  for (let i=0;i<64;i++) {
    const object = mesh(scene,shape,materials[i%4])
    object.visible = false
    dots.push({ object, speed:vec(), life:0 })
  }
  let cursor = 0
  function burst(where, n) {
    for(let i=0;i<n;i++) {
      const dot = dots[cursor++ % dots.length]
      dot.object.position.copy(where)
      dot.speed.set((Math.random()-.5)*5,Math.random()*4.5,(Math.random()-.5)*5)
      dot.life = n>10 ? .8 : .28
    }
  }
  function animate(dt) {
    for(const dot of dots) {
      dot.life -= dt
      dot.object.visible=dot.life>0
      if (dot.life<=0) continue
      dot.object.position.addScaledVector(dot.speed, dt)
      dot.speed.y-=dt*7
      dot.object.rotation.y+=dt*9
      dot.object.scale.set(dot.life,dot.life*2,dot.life)
    }
  }
  return { animate, burst }
}

function dispose(root) {
  root.traverse(obj=>{
    if (!obj.material) return
    if (obj.isInstancedMesh) obj.dispose()
    obj.geometry.dispose()
    obj.material.map?.dispose()
    obj.material.dispose()
  })
  root.removeFromParent()
}

export function game(canvas, ui, controls, sound) {
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true })
  const camera = new T.PerspectiveCamera(40,1,.15,55)
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xfff7ff,0xffe1ff,2.26))
  const sun = attach(scene,new T.DirectionalLight(0xfff0e4,1.67),-7,radius+12,4)
  sun.target.position.y = radius
  scene.add(sun.target)
  const rim = attach(scene,new T.DirectionalLight(0xd8faff,1.13),5,radius+3,-6)
  rim.target = sun.target
  const heroes = friends.map((_,i)=>hero(scene,i))
  const feet = group(scene,0,radius,0)
  const contact = shadow(feet,1.32,.68)
  const marker = group(scene)
  const pointer = new T.Shape()
  pointer.moveTo(0,-.148)
  pointer.lineTo(.194,.12)
  pointer.lineTo(0,.052)
  pointer.lineTo(-.194,.12)
  pointer.closePath()
  const arrowShape = new T.ShapeGeometry(pointer)
  for (const [color,size] of [[0x353074,1.34],[0xfff566,1]]) {
    const arrow = mesh(marker,arrowShape,new T.MeshBasicMaterial({color,side:T.DoubleSide,depthTest:false,transparent:true}),0,-1.43,0)
    arrow.scale.setScalar(size)
    arrow.renderOrder = size===1 ? 4 : 3
  }
  const particles = makeParticles(scene)
  const petals = new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xffbbd7}),40)
  petals.frustumCulled = false
  scene.add(petals)
  const petal = new T.Object3D()
  let round, planet, trees, animations, previous, frame, dirty=true
  let distance, index = ui.index

  function begin(level) {
    if (planet) dispose(planet)
    planet = group(scene)
    round = new Round(level)
    trees = garden(planet,level)
    animations = [...round.stars.map(item=>collectible(planet,item)),...round.thorns.map(item=>thorn(planet,item))]
    Object.assign(ui,{ level, count:0, total:round.stars.length, hearts:3, panel:'', paused:false })
    dirty = true
  }

  function resize() {
    const {clientWidth:w,clientHeight:h} = canvas
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75,Math.sqrt(2900000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    distance = 10.95*Math.max(1,Math.min(1.85,(1.18/camera.aspect)**.58))
    camera.updateProjectionMatrix()
    dirty = true
  }
  function effect(type, where) {
    if (!ui.mute) sound.play(type)
    particles.burst(where || vec(0,radius+.1,0),type==='star' || type==='change' ? 30 : 8)
  }
  function tick(now) {
    frame = requestAnimationFrame(tick)
    const paused = ui.paused || ui.panel
    const dt = paused ? 0 : Math.min(.08, (now - (previous ?? now))/1000)
    previous = paused ? undefined : now
    if (paused && !dirty) return
    dirty = false
    if (ui.index!==index) {
      index = ui.index
      effect('change',vec(0,radius+.8,0))
    }
    const [x,z] = controls()
    for (let left=dt;left>0;left-=1/120) round.advance(Math.min(1/120,left),x,z,effect)
    ui.count=round.count
    ui.hearts=round.hearts
    if (round.status !== 'playing' && !ui.panel) {
      ui.panel = round.status
      if (ui.panel==='won' && !ui.mute) sound.play('won')
    }
    const { rotation, height, time, turn, gait, immune, airtime, landing } = round
    planet.quaternion.copy(rotation)
    const aim = radius + .86 + height*.47
    camera.position.set(0,aim+distance*.491,distance*.871)
    camera.lookAt(0,aim,0)
    for (const animate of animations) animate(time,rotation,camera)
    for (const tree of trees) {
      const p = tree.parent.position.clone().applyQuaternion(rotation)
      tree.visible = p.y>1.22
      const block = Math.max(Math.abs(p.x)/2.42,(1.9-p.z)/1.64)
      tree.scale.setScalar(tree.userData.size*T.MathUtils.smoothstep(block,.22,1))
    }
    heroes.forEach(({pivot,pose}, i) => {
      pivot.visible = i===index
      if (!pivot.visible) return
      pivot.position.y = radius + height
      pivot.rotation.y = turn
      pivot.rotation.z = immune>1.6 ? Math.sin(time*35)*.085 : 0
      pivot.scale.setScalar(immune && Math.sin(time*29)<0 ? .92 : 1)
      pose(time,dt,gait,airtime,landing)
    })
    marker.visible = round.hint != null
    marker.position.y = radius+1.05+height
    marker.quaternion.copy(camera.quaternion)
    marker.rotateZ(round.hint ?? 0)
    marker.scale.setScalar(1+.037*Math.sin(5*time))
    ui.jumpHint = round.jumpHint
    contact.material.opacity = .69-.185*height
    petals.visible = ui.level===0
    if (petals.visible) {
      for(let i=0; i<petals.count;i++) {
        const phase = i*27.4 + time
        const x = (i*11.21 + time*.46)%20 - 10
        petal.position.set(x+Math.sin(phase)*.35,radius+5-(i*7.8+time*.57)%9,-5+Math.sin(i*34)*6)
        petal.rotation.set(phase*2,time*.56+i,phase)
        petal.scale.set(.045,.086,.015)
        petal.updateMatrix()
        petals.setMatrixAt(i,petal.matrix)
      }
    }
    petals.instanceMatrix.needsUpdate = true
    particles.animate(dt)
    renderer.render(scene,camera)
  }
  resize()
  begin(0)
  window.addEventListener('resize',resize)
  return {
    begin,
    setHidden(hidden) {
      if (frame !== undefined) cancelAnimationFrame(frame)
      previous = undefined
      frame = hidden ? undefined : requestAnimationFrame(tick)
    },
    jump:()=>round.jump(),
    destroy() {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',resize)
      dispose(scene)
      renderer.dispose()
    },
  }
}
