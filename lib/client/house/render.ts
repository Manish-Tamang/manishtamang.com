// A tiny WebGL2 renderer for one still model: flat colours, one sun, one shadow map.
// It only draws when the view changes, so an idle page costs nothing.
import { buildHouse } from "./model"

const FLOATS = 9
const SHADOW = 2048
const SUN = [-0.5, 0.78, 0.5]

const vertex = `#version 300 es
layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec3 color;
uniform mat4 view, sun; out vec3 n, c, p; out vec4 s;
void main() { n = normal; c = color; p = position; s = sun * vec4(position + normal * 0.03, 1.0); gl_Position = view * vec4(position, 1.0); }`

const fragment = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 n, c, p; in vec4 s; uniform vec3 eye, light; uniform sampler2DShadow shade; out vec4 color;
void main() {
  vec3 m = normalize(n); if (dot(m, eye - p) < 0.0) m = -m;
  float facing = dot(m, light), lit = 0.0;
  vec3 q = s.xyz * 0.5 + 0.5;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++)
    lit += texture(shade, vec3(q.xy + vec2(x, y) / ${SHADOW}.0, q.z - 0.0016));
  lit = lit / 9.0 * smoothstep(0.0, 0.12, facing) * max(facing, 0.0);
  vec3 ambient = mix(vec3(0.46, 0.38, 0.34), vec3(0.62, 0.68, 0.8), m.y * 0.5 + 0.5);
  vec3 base = pow(c, vec3(2.2));
  color = vec4(pow(base * (ambient * 0.78 + vec3(1.1, 0.98, 0.78) * lit), vec3(1.0 / 2.2)), 1.0);
}`

const depthOnly = `#version 300 es
precision lowp float; void main() {}`

type Matrix = Float32Array

const multiply = (a: Matrix, b: Matrix) => {
  const out = new Float32Array(16)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) out[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]
  return out
}

const lookAt = (eye: number[], target: number[]) => {
  const unit = (v: number[]) => v.map((value) => value / Math.hypot(...v))
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const z = unit(eye.map((value, i) => value - target[i]))
  const x = unit(cross([0, 1, 0], z))
  const y = cross(z, x)
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1])
}

export function mountHouse(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true })
  if (!gl) return null

  const program = (fragmentSource: string) => {
    const result = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(result, shader)
    }
    gl.linkProgram(result)
    return gl.getProgramParameter(result, gl.LINK_STATUS) ? result : null
  }
  const main = program(fragment)
  const caster = program(depthOnly)
  if (!main || !caster) return null

  const vertices = buildHouse()
  const count = vertices.length / FLOATS
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, FLOATS * 4, i * 12)
  }
  gl.enable(gl.DEPTH_TEST)

  // The sun never moves, so its shadows are drawn once
  const length = Math.hypot(...SUN)
  const light = SUN.map((value) => value / length)
  const reach = 19
  const flat = new Float32Array([1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -1 / 30, 0, 0, 0, -1, 1])
  const sun = multiply(flat, lookAt(light.map((value, i) => value * 30 + [1.6, 0, -0.9][i]), [1.6, 0, -0.9]))
  const map = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, map)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const target = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0)
  gl.viewport(0, 0, SHADOW, SHADOW)
  gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.useProgram(caster)
  gl.uniformMatrix4fv(gl.getUniformLocation(caster, "view"), false, sun)
  gl.drawArrays(gl.TRIANGLES, 0, count)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  gl.useProgram(main)
  const uniform = (name: string) => gl.getUniformLocation(main, name)
  gl.uniformMatrix4fv(uniform("sun"), false, sun)
  gl.uniform3fv(uniform("light"), light)
  const [viewAt, eyeAt] = [uniform("view"), uniform("eye")]

  /** `turn` and `tilt` are in radians; a turn of 0 looks straight at the front. */
  const draw = (turn: number, tilt: number) => {
    const ratio = Math.min(devicePixelRatio || 1, 2)
    const [width, height] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)]
    if (!width || !height) return
    if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height]
    const middle = [1.6, 0.6, -0.9]
    const distance = 62
    const eye = [
      middle[0] + Math.sin(turn) * Math.cos(tilt) * distance,
      middle[1] + Math.sin(tilt) * distance,
      middle[2] + Math.cos(turn) * Math.cos(tilt) * distance,
    ]
    const zoom = 3.45
    const [near, far] = [30, 100]
    const lens = new Float32Array([zoom, 0, 0, 0, 0, (zoom * width) / height, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0])
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(viewAt, false, multiply(lens, lookAt(eye, middle)))
    gl.uniform3fv(eyeAt, eye)
    gl.drawArrays(gl.TRIANGLES, 0, count)
  }

  return { draw, triangles: count / 3 }
}
