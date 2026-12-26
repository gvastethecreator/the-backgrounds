export declare const HASH: {
    /**
     * 32 random bits. Our own: two odd multipliers join the coordinates and two rounds of shift and
     * multiply mix them. The constants come from a search for the least bias when one input bit changes.
     */
    hash: string;
    /** 32 random bits for a whole-number cell, also a negative one. */
    hashCell: string;
    /** Values in [0, 1) out of random bits: one of 24 bits, two of 16 or three of 10. */
    random1: string;
    random2: string;
    random3: string;
};
