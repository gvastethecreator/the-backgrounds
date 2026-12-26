import { z } from "zod";
export declare const FORMAT = "the-backgrounds-project";
/**
 * Raise it only when an older app would misread the file: a changed meaning, or something it must not skip. A new optional field
 * does not need it. `open.ts` then converts the previous number.
 */
export declare const SCHEMA = 1;
export declare const MAX_EFFECTS = 16;
/** Where the background is seen: alone, or behind the page on each screen. */
export declare const VIEWS: readonly ["fill", "desktop", "phone", "both"];
/** `auto`: the one that reads best on what is behind the text. */
export declare const INKS: readonly ["auto", "light", "dark"];
export declare const effectSchema: z.ZodObject<{
    id: z.ZodString;
    effect: z.ZodObject<{
        id: z.ZodString;
        version: z.ZodInt;
        variant: z.ZodString;
    }, z.core.$loose>;
    values: z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodString], null>>, z.ZodObject<{
        src: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        seconds: z.ZodOptional<z.ZodNumber>;
        clip: z.ZodOptional<z.ZodObject<{
            source: z.ZodString;
            from: z.ZodNumber;
            to: z.ZodNumber;
            speed: z.ZodNumber;
            fade: z.ZodOptional<z.ZodNumber>;
        }, z.core.$loose>>;
    }, z.core.$loose>]>>;
    mix: z.ZodNumber;
    visible: z.ZodBoolean;
}, z.core.$loose>;
export declare const projectSchema: z.ZodObject<{
    format: z.ZodLiteral<"the-backgrounds-project">;
    schema: z.ZodLiteral<1>;
    app: z.ZodString;
    id: z.ZodUUID;
    name: z.ZodString;
    background: z.ZodObject<{
        id: z.ZodString;
        version: z.ZodInt;
        variant: z.ZodString;
        values: z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodString], null>>, z.ZodObject<{
            src: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            seconds: z.ZodOptional<z.ZodNumber>;
            clip: z.ZodOptional<z.ZodObject<{
                source: z.ZodString;
                from: z.ZodNumber;
                to: z.ZodNumber;
                speed: z.ZodNumber;
                fade: z.ZodOptional<z.ZodNumber>;
            }, z.core.$loose>>;
        }, z.core.$loose>]>>;
        seed: z.ZodInt;
        brightness: z.ZodNumber;
    }, z.core.$loose>;
    effects: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        effect: z.ZodObject<{
            id: z.ZodString;
            version: z.ZodInt;
            variant: z.ZodString;
        }, z.core.$loose>;
        values: z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString, z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, z.ZodArray<z.ZodTuple<[z.ZodNumber, z.ZodString], null>>, z.ZodObject<{
            src: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            seconds: z.ZodOptional<z.ZodNumber>;
            clip: z.ZodOptional<z.ZodObject<{
                source: z.ZodString;
                from: z.ZodNumber;
                to: z.ZodNumber;
                speed: z.ZodNumber;
                fade: z.ZodOptional<z.ZodNumber>;
            }, z.core.$loose>>;
        }, z.core.$loose>]>>;
        mix: z.ZodNumber;
        visible: z.ZodBoolean;
    }, z.core.$loose>>;
    effectsMix: z.ZodOptional<z.ZodNumber>;
    loop: z.ZodObject<{
        seconds: z.ZodNumber;
        fps: z.ZodInt;
    }, z.core.$loose>;
    frame: z.ZodObject<{
        width: z.ZodInt;
        height: z.ZodInt;
    }, z.core.$loose>;
    page: z.ZodObject<{
        brand: z.ZodString;
        links: z.ZodArray<z.ZodString>;
        title: z.ZodString;
        text: z.ZodString;
        action: z.ZodString;
        other: z.ZodString;
        ink: z.ZodEnum<{
            auto: "auto";
            dark: "dark";
            light: "light";
        }>;
    }, z.core.$loose>;
    view: z.ZodEnum<{
        both: "both";
        desktop: "desktop";
        fill: "fill";
        phone: "phone";
    }>;
}, z.core.$loose>;
/** Read-only all the way down, and without the "any other field" of loose objects, which would hide typing mistakes. */
type Document<T> = T extends readonly unknown[] ? {
    readonly [K in keyof T]: Document<T[K]>;
} : T extends object ? {
    readonly [K in keyof T as string extends K ? (unknown extends T[K] ? never : K) : K]: Document<T[K]>;
} : T;
export type Project = Document<z.infer<typeof projectSchema>>;
export type BackgroundUse = Project["background"];
export type EffectUse = Project["effects"][number];
export type View = Project["view"];
export type Page = Project["page"];
export {};
