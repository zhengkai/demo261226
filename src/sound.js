// Short synthesized game effects. Audio is only started by a user gesture.
export function soundEffects() {
  let context
  function unlock() {
    if (!window.AudioContext) return
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume()
  }
  function play(name) {
    if (!context) return
    const pitches = {
      jump: [360,920,.18], hit: [244,90,.32], star: [1350,1860,.27],
      change: [540,1100,.14], land: [155,70,.07], won: [880,2080,.59],
    }
    const [low,high,duration] = pitches[name]
    const time = context.currentTime
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = name === 'hit' ? 'triangle' : 'sine'
    oscillator.frequency.setValueAtTime(low,time)
    oscillator.frequency.exponentialRampToValueAtTime(high,time+duration*.72)
    gain.gain.setValueAtTime(.0001,time)
    gain.gain.exponentialRampToValueAtTime(name === 'land' ? .034 : .091,time+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start()
    oscillator.stop(time+duration)
  }
  return { unlock, play, close: () => context?.close() }
}
