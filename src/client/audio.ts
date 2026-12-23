const BAR_WIDTH = 2
const BAR_GAP = 1
const CURSOR_WIDTH = 2
/** Enough detail for bars, and little memory. */
const SAMPLE_RATE = 8000

interface Bar {
  above: number
  below: number
}

function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

/** The loudest sample under each bar, relative to the loudest of all. `count` may be a fraction. Stereo shows left above right. */
function measure(audio: AudioBuffer, count: number): Bar[] {
  const left = audio.getChannelData(0)
  const right = audio.numberOfChannels > 1 ? audio.getChannelData(1) : left
  const bars = Array.from({ length: Math.ceil(count) + 1 }, () => ({ above: 0, below: 0 }))
  let peak = 0
  for (let index = 0; index < left.length; index++) {
    const bar = bars[Math.round((index * count) / left.length)]!
    const above = Math.abs(left[index]!)
    const below = Math.abs(right[index]!)
    if (above > bar.above) bar.above = above
    if (below > bar.below) bar.below = below
    peak = Math.max(peak, above, below)
  }
  const scale = peak ? 1 / peak : 1
  return bars.slice(0, Math.round(count)).map(({ above, below }) => ({ above: above * scale, below: below * scale }))
}

function startPlayer(player: HTMLElement): void {
  const find = <T extends HTMLElement>(name: string) => player.querySelector<T>(`[data-${name}]`)!
  const source = player.dataset['player']!
  const waveform = find('waveform')
  const canvas = waveform.querySelector('canvas')!
  const context = canvas.getContext('2d')!
  const playButton = find('play')
  const [playIcon, pauseIcon] = playButton.querySelectorAll('svg')
  const playLabel = playButton.getAttribute('aria-label')!
  const speed = find<HTMLSelectElement>('speed')
  const volume = find<HTMLInputElement>('volume')
  const loading = find('loading')
  const errorMessage = find('error')

  const audio = new Audio()
  audio.preload = 'none'
  let decoded: AudioBuffer | undefined
  let bars: Bar[] = []

  const duration = () => (Number.isFinite(audio.duration) ? audio.duration : 0)

  function draw(): void {
    const ratio = Math.max(1, devicePixelRatio)
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (bars.length === 0) return
    const progress = duration() ? audio.currentTime / duration() : 0
    const playedWidth = progress * waveform.clientWidth * ratio
    const middle = canvas.height / 2

    context.beginPath()
    bars.forEach(({ above, below }, index) => {
      const top = Math.round(above * middle)
      const height = top + Math.round(below * middle) || 1
      context.roundRect(index * (BAR_WIDTH + BAR_GAP) * ratio, middle - top, BAR_WIDTH * ratio, height, 1)
    })
    const colors = context.createLinearGradient(0, 0, canvas.width, 0)
    const edge = Math.min(1, playedWidth / canvas.width)
    colors.addColorStop(edge, '#ffb43f')
    colors.addColorStop(edge, '#fecb3e')
    context.fillStyle = colors
    context.fill()

    context.fillStyle = '#ffffff'
    context.fillRect(Math.min(playedWidth, canvas.width - CURSOR_WIDTH * ratio), 0, CURSOR_WIDTH * ratio, canvas.height)
  }

  function resize(): void {
    const ratio = Math.max(1, devicePixelRatio)
        canvas.width = waveform.clientWidth * ratio
    canvas.height = waveform.clientHeight * ratio
    if (decoded) bars = measure(decoded, waveform.clientWidth / (BAR_WIDTH + BAR_GAP))
    draw()
  }

  function showTime(): void {
    const total = duration()
    const current = audio.ended ? 0 : audio.currentTime
    find('time').textContent = `${formatTime(current)} / ${formatTime(total)}`
    waveform.setAttribute('aria-valuemax', String(Math.floor(total)))
    waveform.setAttribute('aria-valuenow', String(Math.floor(current)))
    waveform.setAttribute('aria-valuetext', `${formatTime(current)} of ${formatTime(total)}`)
  }

  function showPlaying(): void {
    const isPlaying = !audio.paused && !audio.ended
    playIcon!.classList.toggle('hidden', isPlaying)
    pauseIcon!.classList.toggle('hidden', !isPlaying)
    playButton.setAttribute('aria-label', isPlaying ? playLabel.replace('Play', 'Pause') : playLabel)
  }

  function animate(): void {
    draw()
    if (!audio.paused) requestAnimationFrame(animate)
  }

  function fail(error: unknown): void {
    console.error('Unable to load audio:', error)
    // Back to the start, so that the next click tries again.
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    loading.hidden = true
    errorMessage.hidden = false
    showPlaying()
  }

  async function loadWaveform(): Promise<void> {
    const response = await fetch(source)
    if (!response.ok) throw new Error(`${response.status} for ${source}`)
    decoded = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await response.arrayBuffer())
    resize()
  }

  function toggle(): void {
    if (!audio.paused) {
      audio.pause()
      return
    }
    const isFirst = !audio.hasAttribute('src')
    if (isFirst) {
      // Nothing is downloaded before the first play.
      audio.src = source
      errorMessage.hidden = true
      loading.hidden = false
      audio.volume = Number(volume.value)
    }
    audio.playbackRate = Number(speed.value)
    // Safari allows play() only inside the click, so do not wait for anything before it.
    audio.play().catch((error: DOMException) => {
      // Pausing before the audio starts is not a failure.
      if (error.name !== 'AbortError') fail(error)
    })
    if (isFirst && !decoded) {
      loadWaveform()
        .catch((error: unknown) => console.error('Unable to draw the waveform:', error))
        .finally(() => {
          loading.hidden = true
        })
    } else loading.hidden = true
  }

  function seek(seconds: number): void {
    if (!duration()) return
    audio.currentTime = Math.min(duration(), Math.max(0, seconds))
    showTime()
    draw()
  }

  playButton.addEventListener('click', toggle)
  for (const button of player.querySelectorAll<HTMLElement>('[data-skip]')) {
    button.addEventListener('click', () => seek(audio.currentTime + Number(button.dataset['skip'])))
  }
  speed.addEventListener('change', () => {
    audio.playbackRate = Number(speed.value)
  })
  volume.addEventListener('input', () => {
    audio.volume = Number(volume.value)
  })
  waveform.addEventListener('click', (event) => {
    const { left, width } = waveform.getBoundingClientRect()
    seek(((event.clientX - left) / width) * duration())
  })
  waveform.addEventListener('keydown', (event) => {
    const steps: Readonly<Record<string, number>> = {
      ArrowLeft: audio.currentTime - 5,
      ArrowDown: audio.currentTime - 5,
      ArrowRight: audio.currentTime + 5,
      ArrowUp: audio.currentTime + 5,
      Home: 0,
      End: duration(),
    }
    const target = steps[event.key]
    if (target === undefined) return
    event.preventDefault()
    seek(target)
  })

  audio.addEventListener('loadedmetadata', () => {
    const badge = find('duration')
    badge.textContent = formatTime(duration())
    badge.hidden = false
    showTime()
  })
  audio.addEventListener('timeupdate', showTime)
  audio.addEventListener('play', () => {
    showPlaying()
    animate()
  })
  audio.addEventListener('pause', showPlaying)
  audio.addEventListener('ended', () => {
    showPlaying()
    showTime()
  })
  audio.addEventListener('error', () => {
    if (audio.hasAttribute('src')) fail(audio.error)
  })
  new ResizeObserver(resize).observe(waveform)
}

for (const player of document.querySelectorAll<HTMLElement>('[data-player]')) startPlayer(player)
