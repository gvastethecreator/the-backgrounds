/**
 * To redraw a color with marks of ink on a paper and keep its light: how much of the paper they have to cover and
 * of what color they are. A print is lighter or darker than its paper by nothing else.
 */
export declare const INK: {
    /** The least that has to be covered: with it the ink is as pure as it can be. An ink is `darker` than its paper or it is lighter. */
    inkCover: string;
    /** The ink that covering that much gives back the color. */
    inkColor: string;
};
