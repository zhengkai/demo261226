import * as T from 'three'
import { ball, bake, cylinder, group, lock, mesh, star, tau, texture } from './shapes.js'

export const friends = [
  { name: '星喵', hair: 0xf5f8ff, coat: 0x1265cc, edge: 0x25ddff, trim: 0x183877, eyes: ['#1689df', '#ff9b16'] },
  { name: '绯樱', hair: 0xfff8fc, coat: 0xe3183f, edge: 0xffe8ed, trim: 0x99143b, eyes: ['#ec1641', '#ec1641'] },
  { name: '小葵', hair: 0xffcb21, coat: 0xfffaf2, edge: 0xffc412, trim: 0xd87717, eyes: ['#ec930b', '#ec930b'] },
]
const gold = 0xffb41c, skin = 0xffdecc

function expression(eyes, blink) {
  return texture(512, 440, ctx => {
    function oval(x, y, w, h, fill, angle = 0) {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.ellipse(x, y, w, h, angle, 0, tau)
      ctx.fill()
    }
    ctx.lineCap = 'round'
    for (const s of [-1, 1]) {
      const x = 256 + s * 86
      oval(x + s * 23, 274, 32, 12, '#ff9196')
      for (let i = -1; i <= 1; i++) oval(x + s * 23 + i * 11, 274, 2, 6, '#ffced0', .36)
      oval(x, 156, 32, 4, '#98747c', s * .1)
      if (blink) {
        oval(x, 230, 37, 6, '#35253a')
        continue
      }
      oval(x, 222, 43, 47, '#fffafc')
      oval(x, 220, 34, 48, '#312337')
      const gradient = ctx.createLinearGradient(x, 200, x, 268)
      gradient.addColorStop(0, '#251e42')
      gradient.addColorStop(.57, eyes[s < 0 ? 0 : 1])
      gradient.addColorStop(1, s < 0 && eyes[0] !== eyes[1] ? '#8dfdff' : '#ffe594')
      oval(x, 220, 30, 45, gradient)
      oval(x, 217, 13, 29, '#211636')
      oval(x - 12, 201, 11, 12, 'white')
      oval(x + 15, 240, 6, 6, 'white')
      ctx.beginPath()
      ctx.moveTo(x - 39 * s, 210)
      ctx.quadraticCurveTo(x - 20 * s, 145, x + 53 * s, 187)
      ctx.lineTo(x + 40 * s, 200)
      ctx.quadraticCurveTo(x - 4 * s, 163, x - 39 * s, 210)
      ctx.fillStyle = '#2d2033'
      ctx.fill()
    }
    ctx.strokeStyle = '#9c4140'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(234, 286)
    ctx.quadraticCurveTo(256, 308, 278, 286)
    ctx.stroke()
  })
}

function makeHead(body, id, style) {
  const head = group(body, 0, 1.35, 0)
  const { hair, eyes } = style
  ball(head, hair, 0, .035, -.085, .606, .576, .55)
  const faceSkin = new T.MeshLambertMaterial({ color:0xffdecc, emissive:0xffc8ae, emissiveIntensity:.32 })
  ball(head, faceSkin, 0, -.04, .066, .518, .469, .48)
  const maps = [expression(eyes, false), expression(eyes, true)]
  const features = new T.MeshBasicMaterial({ map: maps[0], transparent: true, depthWrite: false })
  const face = mesh(head, new T.SphereGeometry(1, 48, 36, Math.PI / 2 - 1.25, 2.5,
    Math.PI / 2 - 1.075, 2.15), features, 0, -.04, .066)
  face.scale.set(.524, .475, .486)
  const ears = []
  for (const s of [-1, 1]) {
    if (id === 0) {
      const ear = group(head, .365 * s, .395, 0)
      ear.rotation.z = -.55 * s
      lock(ear, hair, [[0,-.14,0], [0,.04,0], [0,.506,0]], [.17,.235,.003], .6)
      lock(ear, 0x249cdb, [[0,-.02,.098], [0,.07,.102], [0,.42,.03]], [.1,.163,0], .35)
      lock(ear, 0xd2f7ff, [[0,-.04,.15], [-.07*s,.04,.16], [-.07*s,.17,.12]], [.04,.06,0], .35)
      bake(ear)
      ears.push(ear)
    }
    lock(head, hair, [[.23*s,.445,.12], [.477*s,.205,.245], [.55*s,-.145,.22],
      [.43*s,-.468,.19]], [.115,.155,.106,0], .86)
    lock(head, hair, [[.32*s,.395,.13], [.51*s,.17,.25], [.692*s,.03,.165]],
      [.06,.108,0], .7)
    lock(head, hair, [[.415*s,.256,.25], [.496*s,-.07,.328], [.39*s,-.33,.342]],
      [.05,.087,0])
    lock(head, hair, [[.27*s,.42,.26], [.36*s,.245,.396], [.468*s,.016,.36]],
      [.105,.116,0], .8)
    for (let i = 0; i < 5; i++) {
      const tuft = group(head)
      tuft.rotation.y = s * (1.25 + i * .42)
      lock(tuft, hair, [[0,.22,.37], [0,-.064,.464], [.07*s,-.32,.428],
        [.118*s,-.49 + Math.cos(i*2)*.08,.38]], [.08,.145,.108,0], .85)
    }
  }
  for (const [x, end, y] of [[-.22,-.378,.074], [.16,.338,.095], [.016,.114,.032], [-.108,-.046,-.054]]) {
    lock(head, hair, [[x*.24,.58,.11], [x,.401,.342], [x*1.27,.22,.479-x*x*.31],
      [end,y,.56-end*end]], [.052,.133,.113,0], .8)
  }
  lock(head, hair, [[-.08,.54,0], [.058,.684,-.015], [.265,.56,0]], [.03,.057,0])
  let pony
  if (id > 0) {
    const flower = group(head, .407, .39, .274)
    flower.rotation.set(-.43,.55,.13)
    for (let i = 0; i < 5; i++) {
      const petal = group(flower)
      petal.rotation.z = tau * i / 5
      ball(petal, id === 1 ? 0xf22041 : 0xfffdf7, 0, .116, 0, .088, .127, .058)
    }
    ball(flower, gold, 0, 0, .06, .074)
    if (id === 2) {
      pony = group(head, .36,.36,-.18)
      lock(pony, hair, [[0,-.04,0], [.198,.085,-.157], [.35,-.435,-.23],
        [.322,-1.033,-.225], [.142,-1.31,-.275]], [.055,.15,.192,.129,0])
      bake(pony)
    }
  }
  bake(head)
  return (time, run, jump) => {
    features.map = maps[+(time % 3.4 > 3.26)]
    head.rotation.x = -.23 + run * .12 - jump * .1
    head.rotation.z = Math.sin(2*time) * .038
    ears.forEach((ear, i) => {
      ear.rotation.x = -.08 + Math.sin(time * 3 + i) * .065 + .35 * jump
    })
    if (pony) pony.rotation.x = .13 + run*.64 + Math.sin(time*5)*.12 + jump*.37
  }
}

export function hero(parent, id) {
  const pivot = group(parent)
  const body = group(pivot)
  const style = friends[id]
  const { coat, trim, edge } = style
  const animateHead = makeHead(body, id, style)
  const arms = [], legs = []
  for (const s of [-1, 1]) {
    const arm = group(body, .236*s,.798,0)
    cylinder(arm, coat, .089,.112,.29, 0,-.14,0)
    ball(arm, coat, 0,0,0,.089)
    cylinder(arm, edge, .113,.113,.06, 0,-.29,0)
    ball(arm, skin, 0,-.355,0, .088,.097,.09)
    arms.push(arm)
    bake(arm)
    const leg = group(body, .117*s,.433,0)
    cylinder(leg, id ? 0xffece5 : 0x1b2556, .091,.068,.301, 0,-.141,0)
    cylinder(leg, trim, .104,.096,.175, 0,-.264,0)
    cylinder(leg, id === 2 ? edge : gold, .109,.109,.034, 0,-.196,0)
    ball(leg, trim, 0,-.337,.035, .107,.105,.155)
    ball(leg, 0x302344, 0,-.395,.035,.109,.047,.155)
    bake(leg)
    legs.push(leg)
  }
  cylinder(body, coat, .205,.236,.41, 0,.672,0)
  cylinder(body, id === 2 ? edge : coat, .214,.341,.238, 0,.455,0)
  cylinder(body, id === 2 ? coat : edge, .326,.35,.045, 0,.35,0)
  cylinder(body, trim, .226,.235,.071, 0,.576,0)
  ball(body, gold, 0,.573,.234,.064,.046,.019)
  cylinder(body, edge, .3,.259,.117, 0,.861,0)
  cylinder(body, coat, .294,.305,.084, 0,.822,0)
  star(body, gold, .112, 0,.773,.309)
  star(body, gold, .105, 0,.706,-.227).rotation.y = Math.PI
  const extra = group(body, 0, id ? .857 : .46,-.185)
  if (!id) {
    lock(extra, style.hair, [[0,0,0], [.39,-.147,-.14], [.789,.028,-.188],
      [.964,.261,-.196], [.916,.412,-.195], [.801,.311,-.181]], [.05,.059,.069,.072,.06,0])
    ball(extra, gold,.91,.154,-.197,.092)
  } else if (id === 1) {
    lock(extra, coat, [[0,0,0],[0,-.365,-.126],[0,-.66,-.245]], [.197,.356,.435],.135)
  }
  bake(extra)
  bake(body)
  let phase = 0
  function pose(time, dt, run, jump, landing) {
    phase += dt * run * 14
    const stride = Math.sin(phase) * run
    const breath = Math.sin(time * 3.24)
    body.position.y = .018 + breath*.015 + Math.abs(stride)*.107
    body.scale.y = 1 - .13*landing
    body.rotation.x = run * .12 + jump * .05
    body.rotation.z = stride * .058
    animateHead(time, run, jump)
    extra.rotation.y = Math.sin(time * 3.4)*.193
    extra.rotation.x = (id ? .35 : .02) + run*.45 + .1*breath
    arms.forEach((arm,i) => {
      const s = i ? 1 : -1
      arm.rotation.z = s * (.38 + .06*breath + jump*1.22 + run*.12)
      arm.rotation.x = -s*stride*1.04 - jump*.38
      legs[i].rotation.x = s * stride * .91 + jump * (s*.78+.16)
    })
  }
  return { pivot, pose }
}
