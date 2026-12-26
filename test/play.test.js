import test from 'node:test'
import assert from 'node:assert/strict'
import { Round } from '../src/play.js'
import { radius, worlds } from '../src/world.js'
import { up } from '../src/shapes.js'

const dt = 1/120
function advance(round, n, x=0, z=0) {
  for(let i=0;i<n;i++) round.advance(dt,x,z,()=>{})
}

test('straight and diagonal controls have the same speed over a complete orbit',()=>{
  const straight = new Round(0), diagonal = new Round(0)
  for(const game of [straight,diagonal]) game.thorns = []
  advance(straight,1471,1,0)
  advance(diagonal,1471,1,1)
  assert.ok(straight.rotation.angleTo(new Round(0).rotation)<.01)
  assert.ok(Math.abs(straight.rotation.w-diagonal.rotation.w)<1e-8)
})

test('a raised star requires a jump and is awarded just once',()=>{
  const game = new Round(0)
  game.stars[2].normal.copy(up)
  advance(game,20)
  assert.equal(game.count,0)
  game.jump()
  advance(game,50)
  assert.ok(game.height>1.8)
  assert.equal(game.count,1)
  game.jump()
  advance(game,65)
  assert.equal(game.height,0)
  assert.equal(game.count,1)
})

test('damage, temporary invulnerability, losing and stopping play',()=>{
  const game = new Round(0)
  game.thorns[0].normal.copy(up)
  advance(game,2)
  assert.equal(game.hearts,2)
  advance(game,300)
  game.thorns[0].normal.copy(up).applyQuaternion(game.rotation.clone().invert())
  advance(game,301)
  assert.equal(game.hearts,1)
  game.thorns[0].normal.copy(up).applyQuaternion(game.rotation.clone().invert())
  advance(game,1)
  assert.equal(game.status,'lost')
  const endTime = game.time
  advance(game,120,1,0)
  assert.equal(game.time,endTime)
})

for(const [level,world] of worlds.entries()) {
  test(world.name+' can be cleared by running and jumping',()=>{
    const game = new Round(level)
    const order = [0,1,2,3,4,5,6,7,8,9]
    for (const index of order) {
      const target = game.stars[index]
      for(let frames=0;frames<600 && !target.taken;frames++) {
        const direction = target.normal.clone().applyQuaternion(game.rotation)
        const distance = direction.distanceTo(up)*radius
        const obstacle = game.thorns.some(item=>item.normal.clone().applyQuaternion(game.rotation).distanceTo(up)*radius<1.78)
        if (game.height===0 && (obstacle || distance<1.25 && target.height>2.2)) game.jump()
        direction.setY(0).normalize().multiplyScalar(Math.min(1,distance))
        advance(game,1,direction.x,direction.z)
      }
      assert.ok(target.taken,'unreachable star '+index)
    }
    assert.equal(game.count,10)
    assert.equal(game.status,'won')
  })
}
