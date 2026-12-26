/** For the files of the person. The `size` they ask for is `$photoSize()`, if the control is called `photo`. */
export declare const MEDIA: {
    /** From `uv` to the file, so that it fills the picture and never stretches. What is at `focus` stays in sight. */
    cover: string;
    /** The same, but all of it is in sight: what is not from 0 to 1 is outside of the file. */
    contain: string;
    /** How much of a pixel is inside of the file: 1, or less on its border. */
    within: string;
    /** A file out of focus. `wide`: how much each point spreads, as a part of its short side. */
    haze: string;
};
