import type { Stop, Tone } from "./contract.js";
/** What each family looks like, in the order of the list. */
export declare const FAMILIES: {
    readonly neon: "Neon";
    readonly ember: "Ember";
    readonly gold: "Gold & Earth";
    readonly forest: "Forest";
    readonly lagoon: "Lagoon";
    readonly blue: "Deep Blue";
    readonly violet: "Violet & Rose";
    readonly dusk: "Cool to Warm";
    readonly smoke: "Smoke & Stone";
};
export interface Palette {
    name: string;
    family: keyof typeof FAMILIES;
    tone: Tone;
    /** From the background to what shines most: a dark one goes up in light and a light one goes down. */
    stops: readonly Stop[];
}
export declare const PALETTES: Readonly<Record<string, Palette>>;
