type Flight = {
  texture: HTMLImageElement
  from: DOMRect
  to: () => DOMRect
  radius: [from: number, to: number]
  hide: HTMLElement[]
  reveal: HTMLImageElement
  duration: number
  returning?: boolean
}

const GRID = 24
const BEND = 0.16
const CROSSFADE = 180
const MAX_TEXTURE = 1600

const vertex = `#version 300 es
uniform vec4 rect;
uniform vec2 view;
uniform vec2 lag;
out vec2 point;
void main() {
  int cell = gl_VertexID / 6;
  int corner = gl_VertexID % 6;
  vec2 offset = vec2(corner == 1 || corner == 3 || corner == 4, corner == 2 || corner == 4 || corner == 5);
  point = (vec2(cell % ${GRID}, cell / ${GRID}) + offset) / float(${GRID});
  vec2 side = point * 2.0 - 1.0;
  vec2 position = rect.xy + point * rect.zw + lag * rect.zw * (side * side).yx;
  vec2 clip = position / view * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec4 rect;
uniform vec2 crop;
uniform float radius;
in vec2 point;
out vec4 color;
void main() {
  vec2 edge = abs(point - 0.5) * rect.zw - rect.zw * 0.5 + radius;
  float distance = length(max(edge, 0.0)) + min(max(edge.x, edge.y), 0.0) - radius;
  color = texture(photo, (point - 0.5) * crop + 0.5) * clamp(0.5 - distance, 0.0, 1.0);
}`

const shrink = (image: HTMLImageElement) => {
  const scale = Math.min(1, MAX_TEXTURE / Math.max(image.naturalWidth, image.naturalHeight))
  const copy = document.createElement("canvas")
  copy.width = Math.max(1, Math.round(image.naturalWidth * scale))
  copy.height = Math.max(1, Math.round(image.naturalHeight * scale))
  copy.getContext("2d")!.drawImage(image, 0, 0, copy.width, copy.height)
  return copy
}

const opening = (time: number) => ({
  eased: 1 - (1 - time) ** 4,
  bend: Math.min(1, time * 8) * (1 - time) ** 3,
})

const closing = (time: number) => {
  const warped = 1 - (1 - time) ** 1.5
  return { eased: warped * warped * (3 - 2 * warped), bend: 2.4 * warped * (1 - warped) }
}

const setup = (canvas: HTMLCanvasElement, texture: HTMLImageElement) => {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true })
  if (!gl) return null

  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shrink(texture))
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.viewport(0, 0, canvas.width, canvas.height)

  const at = (name: string) => gl.getUniformLocation(program, name)
  return {
    gl,
    uniforms: { rect: at("rect"), view: at("view"), lag: at("lag"), crop: at("crop"), radius: at("radius") },
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

export const bendZoom = ({ texture, from, to, radius, hide, reveal, duration, returning = false }: Flight): (() => void) | null => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null
  if (!("popover" in HTMLElement.prototype) || !texture.complete || !texture.naturalWidth || !from.width) return null

  const width = innerWidth
  const height = innerHeight
  const target = to()
  if (!target.width || target.bottom < 0 || target.top > height || target.right < 0 || target.left > width) return null

  const canvas = document.createElement("canvas")
  const ratio = Math.min(devicePixelRatio, 2)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)

  let scene: ReturnType<typeof setup>
  try {
    scene = setup(canvas, texture)
  } catch {
    return null
  }
  if (!scene) return null
  const { gl, uniforms } = scene

  canvas.popover = "manual"
  canvas.setAttribute("aria-hidden", "true")
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0 auto auto 0",
    width: `${width}px`,
    height: `${height}px`,
    maxWidth: "none",
    maxHeight: "none",
    margin: "0",
    padding: "0",
    border: "0",
    background: "none",
    pointerEvents: "none",
  })
  document.body.append(canvas)
  canvas.showPopover()

  const dx = target.x + target.width / 2 - (from.x + from.width / 2)
  const dy = target.y + target.height / 2 - (from.y + from.height / 2)
  const travel = Math.hypot(dx, dy)
  const lag = travel < 40 ? [0, 1] : [-dx / travel, -dy / travel]
  const photoRatio = texture.naturalWidth / texture.naturalHeight

  let frame = 0
  let started = -1
  const curve = returning ? closing : opening
  let done = false
  let landed = false

  const show = () => {
    for (const element of hide) element.style.visibility = ""
  }

  const finish = () => {
    if (done) return
    done = true
    cancelAnimationFrame(frame)
    show()
    canvas.remove()
    gl.getExtension("WEBGL_lose_context")?.loseContext()
  }

  const handOver = async () => {
    if (reveal.complete || reveal.loading !== "lazy") await reveal.decode().catch(() => {})
    if (done) return
    show()
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    if (done) return
    canvas.animate({ opacity: [1, 0] }, { duration: CROSSFADE, easing: "ease-out", fill: "forwards" }).onfinish = finish
  }

  const draw = (now: number) => {
    if (started < 0 && now > 0) started = now
    const time = now > 0 ? Math.min(1, (now - started) / duration) : 0
    if (time === 1 && !landed) {
      landed = true
      handOver()
    }

    const { eased, bend: amount } = curve(time)
    const bend = BEND * amount
    const end = to()
    const w = mix(from.width, end.width, eased)
    const h = mix(from.height, end.height, eased)
    const boxRatio = w / h

    gl.uniform4f(uniforms.rect, mix(from.x, end.x, eased), mix(from.y, end.y, eased), w, h)
    gl.uniform2f(uniforms.view, width, height)
    gl.uniform2f(uniforms.lag, lag[0] * bend, lag[1] * bend)
    gl.uniform2f(uniforms.crop, Math.min(1, boxRatio / photoRatio), Math.min(1, photoRatio / boxRatio))
    gl.uniform1f(uniforms.radius, mix(radius[0], radius[1], eased))
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, GRID * GRID * 6)
    frame = requestAnimationFrame(draw)
  }

  for (const element of hide) element.style.visibility = "hidden"
  draw(0)
  return finish
}
