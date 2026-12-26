import type { Order } from "./record.js";
/** Makes what `order` says: the picture, or the bytes of the video that it leaves in its folder. In a worker or in the page. */
export declare const draw: (order: Order, onProgress: (share: number) => void, signal?: AbortSignal) => Promise<Blob | number>;
