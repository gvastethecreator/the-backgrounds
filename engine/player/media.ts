/**
 * The pictures and videos of the person, as textures. An export only carries this file if its scene has one.
 *
 * Like every image between passes, a texture holds linear light multiplied by its opacity: the
 * card turns it into that when it reads, so filtering and making it smaller are right too.
 */
import { attach, link } from "./card.ts";
import type { MediaFile, Plan } from "./plan.ts";

/** Upright, since a file starts at the top, and with its opacity multiplied. Writing to sRGB encodes it again. */
const FRAGMENT = `uniform sampler2D file;
void main(){
ivec2 p=ivec2(gl_FragCoord);p.y=textureSize(file,0).y-1-p.y;
vec4 c=texelFetch(file,p,0);
result=vec4(mix(c.rgb/12.92,pow((c.rgb+.055)/1.055,vec3(2.4)),step(.04045,c.rgb))*c.a,c.a);
}`;

/** Seconds past the start of a frame to ask for, so that rounding never gives the one before. */
const INSIDE = 0.002;
/** Further than this from where it should be, in seconds, a video jumps there when it starts to play. */
const FAR = 0.3;

interface Loaded extends MediaFile {
  /** What a picture brings, until it is in its texture. */
  picture?: ImageBitmap;
  video?: HTMLVideoElement;
  ready?: boolean;
  error?: Error;
  /** A video has a frame that its texture does not. */
  fresh?: boolean;
  /** Seconds of a video for each second of the player. */
  rate: number;
  /** The second of a still video that was last asked for. */
  aimed?: number;
  /** The first command also pauses a video started while it was loading. */
  asked?: boolean;
  /** It was playing, and has not been taken anywhere since. */
  stopped?: boolean;
  /** It stands at a frame that was waited for: the next one to come is that of the next jump. */
  sure?: boolean;
  /** Who waits for the next frame to be in sight, after a jump. */
  arrive?: () => void;
  /** The second of the frame of a video that is in sight. After a pause `currentTime` can be a frame behind. */
  shown?: number;
  width?: number;
  height?: number;
  raw: WebGLTexture;
  texture: WebGLTexture;
  buffer: WebGLFramebuffer;
}

export type Media = ReturnType<typeof createMedia>;

export function createMedia(gl: WebGL2RenderingContext) {
  /** By their address. */
  const files = new Map<string, Loaded>();
  let names: Record<string, MediaFile> = {};
  let playing = false;
  let program: WebGLProgram | undefined;

  const open = ({ src, seconds }: MediaFile): Loaded => {
    const file: Loaded = {
      src,
      seconds,
      rate: 1,
      raw: gl.createTexture(),
      texture: gl.createTexture(),
      buffer: gl.createFramebuffer(),
    };
    const fail = () => {
      file.error = new Error(`The ${seconds ? "video" : "picture"} cannot be read: ${src.slice(0, 80)}`);
      file.arrive?.();
    };
    if (seconds) {
      const video = document.createElement("video");
      file.video = video;
      video.crossOrigin = "anonymous";
      video.muted = video.loop = video.playsInline = true;
      video.preload = "auto";
      video.onloadeddata = () => (file.ready = file.fresh = true);
      video.onerror = fail;
      // This, and not `seeked`, which a busy machine can say before there is a frame to read.
      const presented: VideoFrameRequestCallback = (_, { mediaTime }) => {
        file.fresh = true;
        file.shown = mediaTime;
        file.arrive?.();
        file.arrive = undefined;
        if (!playing && !media.exact) media.changed();
        video.requestVideoFrameCallback(presented);
      };
      video.requestVideoFrameCallback(presented);
      video.src = src;
      if (playing) start(video);
    } else {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = src;
      image
        .decode()
        .then(() => createImageBitmap(image, { premultiplyAlpha: "none" }))
        .then((picture) => {
          file.picture = picture;
          file.ready = file.fresh = true;
        })
        .catch(fail);
    }
    files.set(src, file);
    return file;
  };

  const forget = (file: Loaded) => {
    gl.deleteTexture(file.raw);
    gl.deleteTexture(file.texture);
    gl.deleteFramebuffer(file.buffer);
    close(file);
  };

  const close = (file: Loaded) => {
    files.delete(file.src);
    file.picture?.close();
    if (file.video) {
      // Wake a waiting draw before the decoder goes away. It must not ask for another frame.
      if (file.arrive) {
        file.error ??= new DOMException("", "AbortError");
        file.arrive();
      }
      file.video.onerror = null;
      file.video.pause();
      // This is how a browser lets go of the decoder.
      file.video.removeAttribute("src");
      file.video.load();
    }
  };

  /** Puts in the texture what the file shows now. */
  const upload = (file: Loaded) => {
    const { picture, video } = file;
    const width = picture?.width ?? video!.videoWidth;
    const height = picture?.height ?? video!.videoHeight;
    gl.activeTexture(gl.TEXTURE0);
    if (file.width !== width || file.height !== height) {
      gl.deleteTexture(file.texture);
      file.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, file.texture);
      gl.texStorage2D(
        gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(width, height))) + 1, gl.SRGB8_ALPHA8, width, height,
      );
      attach(gl, file.texture, file.buffer, gl.LINEAR_MIPMAP_LINEAR);
      file.width = width;
      file.height = height;
    }
    gl.bindTexture(gl.TEXTURE_2D, file.raw);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture ?? video!);
    gl.bindFramebuffer(gl.FRAMEBUFFER, file.buffer);
    gl.viewport(0, 0, width, height);
    gl.useProgram((program ??= link(gl, FRAGMENT)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, file.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    file.fresh = false;
    if (!picture) return;
    picture.close();
    file.picture = undefined;
    gl.deleteTexture(file.raw);
  };

  const used = () => new Set(Object.values(names).map(({ src }) => files.get(src)!));
  const videos = () => [...used()].filter((file) => file.video);

  /** The second of a video that belongs to a second of the player. */
  const placeOf = ({ rate, seconds }: Loaded, time: number) =>
    (((time * rate) % seconds!) + seconds!) % seconds!;
  /** From where a video is to where it should be, by the shortest way. */
  const missing = (file: Loaded, time: number, from = file.video!.currentTime) => {
    const far = placeOf(file, time) - from;
    return far - file.seconds! * Math.round(far / file.seconds!);
  };

  /** Takes a video to a second of its own. Answers when that frame can be read. */
  const jump = (file: Loaded, place: number) =>
    new Promise<void>((done) => {
      // Whoever waited for another one is let go.
      file.arrive?.();
      file.arrive = done;
      file.aimed = place;
      file.stopped = file.sure = false;
      file.video!.currentTime = place;
    });

  /** Muted, it is always let. Refused, to save battery for instance, it stays at its first frame. */
  const start = (video: HTMLVideoElement) => void video.play().catch(() => {});

  const media = {
    /** Someone is waiting for an exact picture: each drawing brings the frames that belong to it. */
    exact: false,
    /** A video that is not playing has got to where it was asked to. */
    changed() {},

    /** Starts reading the files of `next`. Call until it says true. Throws if one cannot be read. */
    load({ media = {} }: Plan) {
      const wanted = Object.values(media).map((file) => files.get(file.src) ?? open(file));
      const wrong = wanted.find(({ error }) => error);
      if (wrong) {
        forget(wrong);
        throw wrong.error;
      }
      return wanted.every(({ ready }) => ready);
    },

    /** Changes to a loaded plan and frees what it does not use. */
    use({ media = {}, loop }: Plan) {
      names = media;
      const kept = used();
      for (const file of files.values()) {
        if (!kept.has(file)) forget(file);
        // Whole turns of the video in each one of the loop, so that both close together. In a loop of up to
        // twice its length it goes slower, and in a longer one it repeats. The room is for what is rounded.
        else if (file.video) {
          const turns = loop / file.seconds!;
          file.rate = (turns < 2.01 ? 1 : Math.round(turns)) / turns;
          file.video.playbackRate = Math.min(16, file.rate);
          if (!playing) file.video.pause();
        }
      }
    },

    /** The texture of an image of the plan. */
    texture: (name: string) => files.get(names[name]!.src)!.texture,

    /** Takes the new frames. */
    refresh() {
      for (const file of used()) if (file.fresh) upload(file);
    },

    /** The browser moves the videos while the player plays. */
    play(on: boolean, time: number) {
      // An iPhone reads nothing of a video until it is told to play.
      if (on && !playing) for (const { video, ready } of files.values()) if (video && !ready) start(video);
      playing = on;
      for (const file of videos()) {
        const video = file.video!;
        if (file.asked === on) continue;
        file.asked = on;
        file.stopped = !on;
        file.sure = false;
        file.aimed = undefined;
        if (!on) {
          video.pause();
          continue;
        }
        if (Math.abs(missing(file, time)) > FAR) video.currentTime = placeOf(file, time);
        start(video);
      }
    },

    /** Seconds that the clock should gain to go with the first video, or with the frame it has `stopped` at. */
    drift(time: number, stopped?: boolean) {
      const file = videos()[0];
      if (!file) return 0;
      const { video, shown, rate } = file;
      if (stopped) return file.stopped && shown !== undefined ? -missing(file, time, shown + INSIDE) / rate : 0;
      return video!.paused || video!.seeking || video!.readyState < 3 ? 0 : -missing(file, time) / rate;
    },

    /**
     * Takes the videos to a second of the player. `changed` says when the still ones are there.
     * Near it they are let be if they play, and also still ones if it is only to be drawn `again`:
     * the frame in sight does not move because somebody touches a control.
     */
    aim(time: number, again?: boolean) {
      for (const file of videos()) {
        if ((file.asked || again) && Math.abs(missing(file, time)) < FAR) continue;
        const place = placeOf(file, time) + INSIDE;
        if (file.aimed !== place) void jump(file, place);
      }
    },

    /** The same, to wait for. */
    async reach(time: number) {
      await Promise.all(
        videos().map(async (file) => {
          const place = placeOf(file, time) + INSIDE;
          if (!file.sure) {
            file.video!.pause();
            file.asked = false;
            // The first frame to come can still be one from before, and the second cannot. Not to the very
            // same place: a browser does not jump to where it is, and no frame would come.
            await jump(file, place + INSIDE);
          }
          if (!file.error && file.aimed !== place) await jump(file, place);
          if (file.error) throw file.error;
          file.sure = true;
        }),
      );
    },

    /** The textures go with the canvas. */
    dispose() {
      for (const file of files.values()) close(file);
    },
  };
  return media;
}
