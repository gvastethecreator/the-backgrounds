export interface Picture {
    blob: Blob;
    width: number;
    height: number;
}
/**
 * The photo of the person as the engine takes it: upright, in sRGB, no larger than needed, and
 * without what the camera wrote in it, such as the place where it was taken. It never leaves the
 * browser. Rejects if it is not a picture that this browser opens.
 */
export declare function readImage(file: Blob, longest?: number): Promise<Picture>;
