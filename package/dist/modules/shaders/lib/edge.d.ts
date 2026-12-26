export declare const EDGE: {
    /** Smooth change from 0 at `start` to 1 at `stop`, which may be the smaller one. */
    ramp: string;
    /** 0 where a signed distance is negative and 1 where it is positive, one pixel wide. */
    edge: string;
    /** A line around distance 0. Thinner than a pixel, it fades instead of breaking up. */
    line: string;
    /** 1 while a detail of size 1 can be seen and 0 when the pixel swallows it. */
    detailFade: string;
};
