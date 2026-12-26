/** What `renderer.ts` and `media.ts` ask the graphics card in the same way. */
/** Starts to prepare a program. Whether it is right is asked later. */
export declare function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram;
/** Finishes the texture that is bound: how it is read, and that what is drawn in `buffer` goes to it. */
export declare function attach(gl: WebGL2RenderingContext, texture: WebGLTexture, buffer: WebGLFramebuffer, filter: number): void;
