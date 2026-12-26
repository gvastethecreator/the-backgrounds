/** Regular hexagons one unit wide, with a corner up. */
export declare const HEXAGON: {
    /** The hexagon that p is in: xy is the way from its center to p, and zw the center. */
    hexagon: string;
    /** From a center to two whole numbers, for `hashCell`. Half steps count, so x and y are both even or both odd. */
    hexagonId: string;
    /** The border seen from inside: x is the distance to it, and yz the way to the nearest side. With that way, `center + way` is the neighbor. */
    hexagonBorder: string;
};
