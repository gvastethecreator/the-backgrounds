/** What `renderer.ts` and `media.ts` ask the graphics card in the same way. */

/** One triangle that covers all of the picture. */
const VERTEX = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID<<1&2,gl_VertexID&2)*2.-1.,0,1);}`;

/** What every shader of a plan can use. */
const HEADER = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uSize,uFrame,uValue;uniform vec3 uPointer;uniform float uTexel,uPx,uPhase,uLoop,uStep,uScroll;out vec4 result;
`;

/** Starts to prepare a program. Whether it is right is asked later. */
export function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, HEADER + fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    // Only marks it: the program keeps it alive, and its log readable.
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return program;
}

/** Finishes the texture that is bound: how it is read, and that what is drawn in `buffer` goes to it. */
export function attach(gl: WebGL2RenderingContext, texture: WebGLTexture, buffer: WebGLFramebuffer, filter: number): void {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
}
