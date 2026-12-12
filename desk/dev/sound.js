export function club(button) {
  let audio,
    context,
    filter,
    gain,
    source,
    space,
    playing = false,
    attempt = 0,
    openFilter = false,
    dark = false
  function prepare() {
    context = new AudioContext()
    audio = new Audio()
    audio.crossOrigin = 'anonymous'
    audio.loop = true
    audio.src =
      (import.meta.env.VITE_BUCKET_URL ||
        'https://braelyn.t3.storage.dev/desk') + '/berghain.mp3'
    source = context.createMediaElementSource(audio)
    filter = context.createBiquadFilter()
    filter.frequency.value = openFilter ? 5200 : 360
    gain = context.createGain()
    gain.gain.value = dark ? 0.015 : 0.54
    space = context.createPanner()
    space.positionY.value = -2
    space.positionZ.value = -4
    space.refDistance = 4
    const reverb = context.createConvolver()
    const ir = context.createBuffer(
      2,
      Math.floor(context.sampleRate * 1.9),
      context.sampleRate,
    )
    for (let channel = 0; channel < 2; channel++) {
      const data = ir.getChannelData(channel)
      for (let i = 0; i < data.length; i++)
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
    }
    reverb.buffer = ir
    const wet = context.createGain()
    wet.gain.value = 0.23
    source
      .connect(filter)
      .connect(space)
      .connect(gain)
      .connect(context.destination)
    space.connect(reverb).connect(wet).connect(gain)
  }
  function status(msg) {
    button.querySelector('span').textContent = msg
    button.setAttribute('aria-pressed', String(playing))
  }
  button.onclick = async () => {
    const id = ++attempt
    if (playing) {
      audio.pause()
      playing = false
      status('Sound off')
      return
    }
    try {
      if (!context) prepare()
      status('Tuning…')
      await context.resume()
      if (audio.error) audio.load()
      await audio.play()
      if (id !== attempt) return
      playing = true
      status('Sound on')
    } catch {
      playing = false
      status('Retry sound')
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (playing) {
      if (document.hidden) audio.pause()
      else
        audio.play().catch(() => {
          playing = false
          status('Retry sound')
        })
    }
  })
  return {
    listen({ x, y, z }) {
      if (!space) return
      // Listener coordinates follow the camera, with the dance floor below.
      space.positionX.value = -x
      space.positionY.value = -1.5 - y
      space.positionZ.value = -1.2 - z
    },
    get beat() {
      return playing ? Math.exp(-(((audio.currentTime * 140) / 60) % 1) * 6) : 0
    },
    blackout(off) {
      dark = off
      if (gain)
        gain.gain.setTargetAtTime(off ? 0.015 : 0.54, context.currentTime, 0.12)
    },
    approach(open) {
      openFilter = open
      if (filter)
        filter.frequency.setTargetAtTime(
          open ? 5200 : 360,
          context.currentTime,
          0.46,
        )
    },
  }
}
