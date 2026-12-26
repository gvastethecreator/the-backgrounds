/** What every player takes for granted, and what `toYuv` writes. */
export declare const COLORS: {
    readonly primaries: "bt709";
    readonly transfer: "bt709";
    readonly matrix: "bt709";
    readonly fullRange: false;
};
/**
 * RGBA rows as the planes that codecs take (I420, or I420A with `alpha`), in BT.709 with the range of
 * video, 16 to 235. Browsers can do it too, but each one chooses its own matrix, and the marks of the
 * file then say another: that is how a video changes its tint. Both sides are even.
 */
export declare function toYuv(rows: ArrayLike<number>, width: number, height: number, alpha: boolean, out: Uint8Array): void;
