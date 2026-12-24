const canvas = document.querySelector('#avatar')
const portrait = document.querySelector('#portrait')
const sceneStatus = document.querySelector('#scene-status b')
const speech = document.querySelector('#speech')
const voice = document.querySelector('#voice')
const voiceLabel = document.querySelector('#voice-label')
const voiceStatus = document.querySelector('#voice-status')
const outfits = [...document.querySelectorAll('.outfit')]
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false })

const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = (position * vec2(1., -1.) + 1.) * .5;
  gl_Position = vec4(position, 0., 1.);
}
`

const fragmentSource = `
precision highp float;
varying vec2 uv;
uniform sampler2D baseImage;
uniform sampler2D blinkImage;
uniform sampler2D mouthImage;
uniform sampler2D roseImage;
uniform vec2 viewSize;
uniform vec2 look;
uniform float blink;
uniform float mouth;
uniform float time;
uniform vec2 costume;

const vec2 imageSize = vec2(720., 1280.);

float oval(vec2 p, vec2 center, vec2 radius) {
  float d = length((p - center) / radius);
  return 1. - smoothstep(.58, 1., d);
}

vec2 rotatePoint(vec2 p, float angle) {
  float s = sin(angle), c = cos(angle);
  return vec2(c*p.x - s*p.y, s*p.x + c*p.y);
}

vec3 recolor(vec3 color, vec2 p) {
  float dark = 1. - smoothstep(.33, .57, color.r);
  float cool = 1. - smoothstep(.066, .155, color.r - color.b);
  float material = dark * cool;
  float clothes = oval(p, vec2(126., 695.), vec2(113., 184.));
  clothes = max(clothes, oval(p, vec2(591., 708.), vec2(112., 178.)));
  clothes = max(clothes, oval(p, vec2(379., 707.), vec2(139., 124.)));
  clothes = max(clothes, oval(p, vec2(360., 1011.), vec2(130., 224.)));
  clothes = max(clothes, oval(p, vec2(635., 1146.), vec2(225., 170.)));
  clothes = max(clothes, oval(p, vec2(84., 1146.), vec2(230., 170.)));
  float ornaments = max(oval(p, vec2(186., 292.), vec2(75., 92.)),
    oval(p, vec2(611., 311.), vec2(76., 70.)));
  float weight = material * max(clothes, ornaments * .83);
  float detail = dot(color, vec3(.2126, .7152, .0722));
  vec3 jade = max(vec3(0.), color + vec3(-.086, .29, .194) * (.66 + detail));
  return mix(color, jade, weight * costume.y);
}

void main() {
  vec2 p = (uv - vec2(.5, 0.)) * viewSize + vec2(360., 1.);
  float head = oval(p, vec2(381., 328.), vec2(306., 355.));
  float torso = oval(p, vec2(360., 756.), vec2(420., 505.));
  float breath = sin(time * 1.75);
  p -= head * vec2(look.x * 23. + sin(time * 1.03) * 1.8,
    look.y * 17. + breath * 1.9);
  p.x -= head * look.x * (p.y - 325.) * .052;
  p.y += torso * breath * 2.8;
  p.x += sin(p.y * .018 + time * 1.57) * torso * 1.35;
  vec2 leftEye = vec2(330., 369.);
  vec2 rightEye = vec2(456., 383.);
  float leftIris = oval(p, leftEye, vec2(21., 20.));
  float rightIris = oval(p, rightEye, vec2(21., 20.));
  vec2 gaze = vec2(look.x * 8.5, look.y * 5.5);
  vec3 color = texture2D(baseImage, (p - gaze * max(leftIris,rightIris))/imageSize).rgb;

  if (blink > .001) {
    float leftMask = oval(p, vec2(326., 367.), vec2(52., 23.));
    float rightMask = oval(p, vec2(454., 382.), vec2(53., 23.));
    vec2 leftSample = rotatePoint(p - vec2(326., 367.), -.12) + vec2(312., 377.);
    vec2 rightSample = rotatePoint(p - vec2(454., 382.), -.18) + vec2(445., 383.);
    vec3 leftLid = texture2D(blinkImage, leftSample / imageSize).rgb;
    vec3 rightLid = texture2D(blinkImage, rightSample / imageSize).rgb;
    color = mix(color, leftLid, leftMask * blink);
    color = mix(color, rightLid, rightMask * blink);
  }

  if (mouth > .005) {
    vec2 lip = p - vec2(381., 483.);
    float stretch = mix(.77, 1.22, mouth);
    vec2 source = rotatePoint(vec2(lip.x * .96, lip.y / stretch), -.31) + vec2(384., 492.);
    float mask = oval(p, vec2(381., 483.), vec2(51., 20. + mouth * 9.));
    vec3 lips = texture2D(mouthImage, source / imageSize).rgb;
    color = mix(color, lips, mask * smoothstep(0., .32, mouth));
  }

  color = recolor(color, p);
  float dressMask = smoothstep(492., 605., p.y);
  float ribbons = max(oval(p, vec2(192., 267.), vec2(42., 39.)),
    oval(p, vec2(616., 311.), vec2(53., 48.)));
  vec3 rose = texture2D(roseImage, p / imageSize).rgb;
  color = mix(color, rose, max(dressMask, ribbons) * costume.x);
  float edgeWidth = clamp((viewSize.x - 720.) * .32, 3., 77.);
  float edge = smoothstep(0., edgeWidth, p.x) * smoothstep(0., edgeWidth, 720. - p.x);
  gl_FragColor = vec4(color, edge);
}
`

const image = (src) => new Promise((resolve, reject) => {
  const result = new Image()
  result.onload = () => resolve(result)
  result.onerror = reject
  result.src = src
})

let context, analyser, samples
let targetDress = 0
const target = { x: 0, y: 0 }
let playing = false
let mouthAmount = 0
let replyLevel = 0
let replyUpdated = -Infinity
const wardrobe = ['midnight', 'rose', 'jade']

function setOutfit(outfit) {
  const index = wardrobe.indexOf(outfit)
  if (index < 0) return
  targetDress = index
  outfits.forEach((button) => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.outfit) === index))
  })
}

if (!voice && window.parent !== window) {
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== window.location.origin) return
    const message = event.data
    if (message?.channel !== 'tsukinagi-koharu-v1') return
    if (message.type === 'outfit') setOutfit(message.outfit)
    if (message.type === 'voice' && Number.isFinite(message.level)) {
      replyLevel = Math.min(1, Math.max(0, message.level))
      replyUpdated = performance.now()
    }
  })
}

function shader(type, source) {
  const compiled = gl.createShader(type)
  gl.shaderSource(compiled, source)
  gl.compileShader(compiled)
  if (!gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(compiled))
  }
  return compiled
}

function texture(program, name, bitmap, index) {
  gl.activeTexture(gl.TEXTURE0 + index)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bitmap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.uniform1i(gl.getUniformLocation(program, name), index)
}

function updateVoiceUI(active) {
  playing = active
  voice.setAttribute('aria-pressed', String(active))
  voiceLabel.textContent = active ? 'Pause voice' : speech.currentTime > 0 && !speech.ended ? 'Resume voice' : 'Play Koharu’s voice'
  voiceStatus.textContent = active ? 'Koharu is speaking.' : speech.ended ? 'Voice preview finished.' : 'Voice paused.'
  sceneStatus.textContent = active ? 'Speaking' : portrait.classList.contains('ready') ? 'Live' : 'Still portrait'
}

async function toggleVoice() {
  if (!speech.paused) {
    speech.pause()
    return
  }
  try {
    if (!context) {
      context = new AudioContext()
      analyser = context.createAnalyser()
      analyser.fftSize = 1024
      samples = new Float32Array(analyser.fftSize)
      const source = context.createMediaElementSource(speech)
      source.connect(analyser)
      analyser.connect(context.destination)
    }
    await Promise.all([context.resume(), speech.play()])
  } catch (error) {
    voiceStatus.textContent = 'Voice playback is unavailable. Try pressing play again.'
    voiceLabel.textContent = 'Retry voice'
    console.error(error)
  }
}

function mouthFromAudio() {
  if (!voice) return performance.now() - replyUpdated < 250 ? replyLevel : 0
  if (!playing || !analyser) return 0
  analyser.getFloatTimeDomainData(samples)
  let sumOfSquares = 0
  for (const sample of samples) sumOfSquares += sample * sample
  const rms = Math.sqrt(sumOfSquares / samples.length)
  return Math.min(1, Math.max(0, (rms - .009) * 12))
}

function trackPointer(event) {
  const bounds = portrait.getBoundingClientRect()
  const clamp = (value) => Math.min(1, Math.max(-1, value))
  target.x = clamp(((event.clientX - bounds.left) / bounds.width - .5) * 3)
  target.y = clamp(((event.clientY - bounds.top) / bounds.height - .36) * 2.6)
}

function resetGaze() {
  target.x = 0
  target.y = 0
}

function resize() {
  const bounds = portrait.getBoundingClientRect()
  const ratio = Math.min(devicePixelRatio, 1.6, 1800 / Math.max(bounds.width, bounds.height))
  canvas.width = Math.max(1, Math.round(bounds.width * ratio))
  canvas.height = Math.max(1, Math.round(bounds.height * ratio))
  gl.viewport(0, 0, canvas.width, canvas.height)
}

async function start() {
  if (voice && speech) {
    voice.disabled = false
    voice.setAttribute('aria-pressed', 'false')
    voice.addEventListener('click', toggleVoice)
    speech.addEventListener('playing', () => updateVoiceUI(true))
    speech.addEventListener('pause', () => updateVoiceUI(false))
    speech.addEventListener('ended', () => updateVoiceUI(false))
  }
  if (!gl) throw new Error('WebGL is unavailable')

  const bitmaps = await Promise.all(['koharu.webp', 'blink.webp', 'speech.webp', 'rose.webp'].map(image))
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSource))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSource))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program))
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const uniform = Object.fromEntries(['viewSize','look','blink','mouth','time','costume'].map(
    (name) => [name, gl.getUniformLocation(program, name)]
  ))
  bitmaps.forEach((bitmap, index) => texture(program, ['baseImage','blinkImage','mouthImage','roseImage'][index], bitmap, index))

  let touchRelease
  portrait.addEventListener('pointermove', trackPointer)
  portrait.addEventListener('pointerdown', (event) => {
    clearTimeout(touchRelease)
    trackPointer(event)
  })
  portrait.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') resetGaze()
  })
  portrait.addEventListener('pointercancel', resetGaze)
  portrait.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'mouse') touchRelease = setTimeout(resetGaze, 850)
  })
  outfits.forEach((button) => {
    button.disabled = false
    button.addEventListener('click', () => setOutfit(wardrobe[Number(button.dataset.outfit)]))
  })

  const gaze = { x: 0, y: 0 }
  const color = { rose: 0, jade: 0 }
  let nextBlink = 2.7
  let previous = 0
  const startTime = performance.now()
  resize()
  new ResizeObserver(resize).observe(portrait)
  portrait.classList.add('ready')
  sceneStatus.textContent = 'Live'

  function draw(now) {
    const seconds = (now - startTime) / 1000
    const delta = Math.min(.07, Math.max(0, seconds - previous))
    previous = seconds
    const ease = 1 - Math.exp(-delta * 9)
    const motionScale = reducedMotion.matches ? .48 : 1
    gaze.x += (target.x * motionScale - gaze.x) * ease
    gaze.y += (target.y * motionScale - gaze.y) * ease
    color.rose += ((targetDress === 1 ? 1 : 0) - color.rose) * ease
    color.jade += ((targetDress === 2 ? 1 : 0) - color.jade) * ease
    const targetMouth = mouthFromAudio()
    mouthAmount += (targetMouth - mouthAmount) * (1 - Math.exp(-delta * (targetMouth > mouthAmount ? 23 : 14)))

    let blink = 0
    const blinkTime = seconds - nextBlink
    if (blinkTime > .22) nextBlink = seconds + 2.8 + Math.random() * 2.7
    else if (blinkTime >= 0) blink = Math.pow(Math.sin(Math.PI * blinkTime / .22), .65)

    const aspect = canvas.width / canvas.height
    const height = Math.min(1190, Math.max(960, 720 / aspect))
    gl.uniform2f(uniform.viewSize, height * aspect, height)
    gl.uniform2f(uniform.look, gaze.x, gaze.y)
    gl.uniform1f(uniform.blink, blink)
    gl.uniform1f(uniform.mouth, mouthAmount)
    gl.uniform1f(uniform.time, reducedMotion.matches ? 0 : seconds)
    gl.uniform2f(uniform.costume, color.rose, color.jade)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}

start().catch((error) => {
  console.error(error)
  sceneStatus.textContent = 'Still portrait'
})
