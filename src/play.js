import { Quaternion, MathUtils } from 'three'
import { vec, tau, up } from './shapes.js'
import { radius, track, point } from './world.js'

export function levelItems(level) {
  const stars = [[-2.08,.01,1.51], [2.07,.38,1.31], [track(5.52,level)-.44,5.52,2.46]]
  const thorns = []
  for (let i=0;i<7;i++) {
    const d = 11 + i*6.76
    stars.push([track(d,level),d,i%3===level ? 2.61 : 1.19])
    if (i%2===0 || level>0) thorns.push([track(d-2,level),d-2])
  }
  return {
    stars: stars.map(([x,d,height]) => ({normal:point(x,d),height,taken:false})),
    thorns: thorns.map(([x,d]) => ({normal:point(x,d)})),
  }
}

export class Round {
  constructor(level) {
    Object.assign(this,levelItems(level))
    this.rotation = new Quaternion()
    this.velocity = vec()
    this.recoil = vec()
    this.time = this.height = this.landing = this.vertical = this.gait = 0
    this.buffer = this.immune = this.count = this.turn = 0
    this.hearts = 3
    this.status = 'playing'
  }

  jump() {
    this.buffer = .15
  }

  advance(dt, x, z, effect) {
    if (this.status !== 'playing') return
    const input = vec(x,0,z).clampLength(0,1)
    this.time += dt
    this.immune = Math.max(0,this.immune-dt)
    this.landing = Math.max(0,this.landing-dt*6)
    if (this.buffer>0 && this.height===0) {
      this.vertical = 9
      this.buffer = 0
      effect('jump')
    }
    this.buffer -= dt
    this.vertical -= 21*dt
    this.height += this.vertical*dt
    if (this.height<0) {
      if (this.vertical < -3) {
        this.landing = 1
        effect('land')
      }
      this.height = this.vertical = 0
    }
    this.velocity.lerp(input,1-Math.exp(-dt*(this.height ? 8 : 16)))
    this.gait = this.velocity.length()
    if (input.lengthSq() > .01) {
      const angle = Math.atan2(input.x,input.z)-this.turn
      this.turn += Math.atan2(Math.sin(angle),Math.cos(angle)) * (1-Math.exp(-dt*18))
      this.turn %= tau
    }
    const step = this.velocity.clone().multiplyScalar(4.84).add(this.recoil)
    this.recoil.multiplyScalar(Math.exp(-dt*6))
    // Roll the world beneath the local tangent plane, so controls never flip at a pole.
    if (step.lengthSq() > 1e-7) {
      const axis = vec().crossVectors(step,up).normalize()
      const angle = step.length()*dt/(radius+this.height)
      this.rotation.premultiply(new Quaternion().setFromAxisAngle(axis,angle)).normalize()
    }
    this.jumpHint = false
    let nearest = null, distance = Infinity
    for (const item of this.stars) {
      if (item.taken) continue
      const normal = item.normal.clone().applyQuaternion(this.rotation)
      const d = normal.distanceTo(up)*radius
      if (d < .88 && Math.abs(item.height-this.height-1) < 1.12) {
        item.taken = true
        this.count++
        effect('star',normal.multiplyScalar(radius+item.height))
        if (this.count===this.stars.length) this.status = 'won'
      } else if (d<distance) {
        this.jumpHint = item.height>2.2 && d<1.08 && this.height===0
        distance = d
        nearest = normal
      }
    }
    this.hint = nearest && distance > 2.7 ? Math.atan2(nearest.x,nearest.z) : null
    if (this.height>.8 || this.immune || this.status!=='playing') return
    for (const item of this.thorns) {
      const normal = item.normal.clone().applyQuaternion(this.rotation)
      if (normal.distanceTo(up)*radius > .805) continue
      this.hearts--
      this.immune = 2.3
      this.vertical = 5.2
      this.recoil.copy(normal).setY(0)
      if (this.recoil.lengthSq()<1e-8) this.recoil.set(0,0,-1)
      this.recoil.normalize().multiplyScalar(-10)
      effect('hit')
      if (!this.hearts) this.status = 'lost'
      break
    }
  }

  get airtime() {
    return MathUtils.smoothstep(this.height,0,.62)
  }
}
