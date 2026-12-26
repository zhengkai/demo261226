<script setup>
import { reactive, ref, onMounted, onUnmounted } from 'vue'
import { game } from './game.js'
import { friends } from './hero.js'
import { worlds } from './world.js'
import { soundEffects } from './sound.js'

const canvas = ref()
const ui = reactive({ index:0, level:0, panel:'', paused:false, count:0, total:10, hearts:3, mute:false })
const sound = soundEffects()
const keys = new Set()
const stick = reactive({x:0,y:0,id:null})
const touch = ref(matchMedia('(pointer:coarse)').matches)
let engine

function controls() {
  const down = (a,b)=>Number(keys.has(a)||keys.has(b))
  return [down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stick.x,
    down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+stick.y]
}
function clearInput() {
  keys.clear()
  Object.assign(stick,{x:0,y:0,id:null})
}
function panel(name='') {
  clearInput()
  ui.panel = name
}
function choose(i) {
  ui.index = i
  panel()
}
function restart(level) {
  clearInput()
  engine.begin(level)
}
function togglePause() {
  clearInput()
  ui.paused = !ui.paused
}
function syncVisibility() {
  clearInput()
  engine.setHidden(document.hidden)
}
function keydown(e) {
  if (document.hidden || e.metaKey || e.ctrlKey || e.altKey) return
  if (!ui.mute) sound.unlock()
  if (e.code==='Escape' && !e.repeat) {
    if (ui.panel==='choose') panel()
    else if (!ui.panel) togglePause()
    return
  }
  if (ui.panel || ui.paused) return
  if (e.code==='Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (e.code==='Space') engine.jump()
  if (e.code==='KeyQ') ui.index = (ui.index+1)%friends.length
  keys.add(e.code)
}
function keyup(e) {
  keys.delete(e.code)
}
function pointer(e) {
  if (!ui.mute) sound.unlock()
  if (e.pointerType==='touch') touch.value = true
}
function move(e) {
  if (stick.id!==e.pointerId) return
  const rect=e.currentTarget.getBoundingClientRect()
  const x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2
  const scale=Math.max(rect.width*.29,Math.hypot(x,y))
  stick.x=x/scale
  stick.y=y/scale
}
function grab(e) {
  stick.id=e.pointerId
  e.currentTarget.setPointerCapture(e.pointerId)
  move(e)
}
function toggleSound() {
  ui.mute=!ui.mute
  if (!ui.mute) {
    sound.unlock()
    sound.play('change')
  }
}
const events={ keydown, keyup, blur:clearInput, pointerdown:pointer }
onMounted(()=>{
  if (!canvas.value.getContext('webgl2',{ alpha:true, antialias:true })) {
    ui.panel = 'unsupported'
    return
  }
  engine=game(canvas.value,ui,controls,sound)
  for (const [key,fn] of Object.entries(events)) window.addEventListener(key,fn)
  document.addEventListener('visibilitychange',syncVisibility)
  syncVisibility()
})
onUnmounted(()=>{
  engine?.destroy()
  sound.close()
  document.removeEventListener('visibilitychange',syncVisibility)
  for (const [key,fn] of Object.entries(events)) window.removeEventListener(key,fn)
})
</script>

<template>
  <canvas ref="canvas" aria-label="星喵漫游记，绕星球收集金星"></canvas>
  <svg width="0" height="0" class="defs" aria-hidden="true">
    <defs>
      <linearGradient id="pink" x2="0" y2="1">
        <stop stop-color="#ffacbe"/><stop offset=".4" stop-color="#ff577b"/><stop offset="1" stop-color="#fb214e"/>
      </linearGradient>
      <linearGradient id="gold" x2=".25" y2="1">
        <stop stop-color="#fffeb2"/><stop offset=".5" stop-color="#ffdf3a"/><stop offset="1" stop-color="#ff9d00"/>
      </linearGradient>
      <symbol id="heart" viewBox="0 0 26 25">
        <path d="M13 22.3C10.8 21 2 14 1.6 9.1C.8 1.6 9.5 0 13 5.8C16.5 0 25.2 1.6 24.4 9.1C24 14 15.2 21 13 22.3Z" fill="url(#pink)" stroke="#ffdbed" stroke-width="1.6"/>
        <path d="M5.3 9Q5.5 6 8 6" stroke="white" stroke-width="2.3" stroke-linecap="round" fill="none"/>
      </symbol>
      <symbol id="star" viewBox="0 0 40 40">
        <path d="m18 4q2-4 4 0l4.1 8.7 9.4 1.4q4.2.6 1.1 3.6l-6.8 6.8 1.6 9.5q.7 4.1-3 2.1L20 31.6l-8.4 4.5q-3.7 2-3-2.1l1.6-9.5-6.8-6.8q-3.1-3 1.1-3.6l9.4-1.4Z" fill="url(#gold)" stroke="#fff2a5" stroke-width="2"/>
        <path d="m16.5 15 3.6-7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      </symbol>
    </defs>
  </svg>
  <header v-if="!ui.panel">
    <button class="profile glass" aria-label="选择角色" @click="panel('choose')">
      <span class="portrait" :class="'face'+ui.index"></span>
      <span class="info">
        <span class="name">{{ friends[ui.index].name }}
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-4-4M21 16H4l4 4"/></svg>
        </span>
        <span class="hearts"><svg v-for="n in 3" :key="n" :class="{lost:n>ui.hearts}"><use href="#heart"/></svg></span>
      </span>
    </button>
    <h1><i></i>{{ worlds[ui.level].name }}<i></i></h1>
    <div class="tools">
      <div class="score glass" aria-label="已收集星星">
        <svg><use href="#star"/></svg><b :key="ui.count">{{ ui.count }}</b><span>/</span>{{ ui.total }}
      </div>
      <button class="circle glass" :aria-label="ui.mute?'打开音效':'关闭音效'" @click="toggleSound">
        <svg viewBox="0 0 24 24" fill="white">
          <path d="M3 8h3l5-4q2-1 2 1v14q0 2-2 1l-5-4H3q-1 0-1-1V9q0-1 1-1"/>
          <path :d="ui.mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14'" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/>
        </svg>
      </button>
      <button class="circle glass" :aria-label="ui.paused?'继续游戏':'暂停游戏'" @click="togglePause">
        <svg v-if="ui.paused" viewBox="0 0 24 24" fill="white"><path d="M6 3L21 12L6 21Z"/></svg>
        <svg v-else viewBox="0 0 24 24" fill="white"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>
      </button>
    </div>
  </header>
  <div v-if="!ui.panel && ui.jumpHint" class="hint glass">跳起来摘星星！</div>
  <div v-if="!ui.panel && !touch" class="tips glass">
    <span><kbd v-for="k in 'WASD'" :key="k">{{ k }}</kbd>移动</span>
    <span><kbd>Space</kbd>跳跃</span>
    <span><kbd>Q</kbd>切换角色</span>
  </div>
  <div v-if="!ui.panel && !ui.paused && touch" class="mobile">
    <div class="stick glass" @pointerdown="grab" @pointermove="move" @lostpointercapture="clearInput">
      <div :style="{transform:'translate('+stick.x*64+'%,'+stick.y*64+'%)'}"></div>
    </div>
    <button class="jump glass" @pointerdown="engine.jump()">跳跃</button>
  </div>
  <div v-if="ui.panel" class="overlay">
    <section class="glass" role="dialog" aria-modal="true">
      <template v-if="ui.panel==='unsupported'">
        <h2>需要 WebGL 2</h2>
        <p>请开启浏览器的硬件加速并重新加载，或用支持 WebGL 2 的浏览器打开游戏。</p>
      </template>
      <template v-else-if="ui.panel==='choose'">
        <h2>选择小伙伴</h2>
        <div class="choices">
          <button v-for="(friend,i) in friends" :key="i" :class="{selected:i===ui.index}" @click="choose(i)">
            <span class="portrait" :class="'face'+i"></span>{{ friend.name }}
          </button>
        </div>
        <button class="primary" @click="panel()">返回游戏</button>
        <button class="secondary" @click="restart(ui.level)">重新开始本关</button>
      </template>
      <template v-else-if="ui.panel==='won'">
        <svg class="prize"><use href="#star"/></svg>
        <h2>{{ ui.level===worlds.length-1 ? '点亮了整片星空！' : '星星收集齐啦！' }}</h2>
        <p>{{ ui.level===worlds.length-1?'三颗星球都留下了你的足迹。':'你点亮了'+worlds[ui.level].name+'！' }}</p>
        <button class="primary" @click="restart((ui.level+1)%worlds.length)">{{ ui.level===worlds.length-1 ? '再玩一次' : '前往'+worlds[ui.level+1].name }}</button>
      </template>
      <template v-else>
        <h2>休息一下吧</h2>
        <p>已经找到 {{ ui.count }} 颗星星，跳起来躲开刺球哦！</p>
        <button class="primary" @click="restart(ui.level)">再试一次</button>
      </template>
    </section>
  </div>
</template>
