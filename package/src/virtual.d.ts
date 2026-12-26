declare module "virtual:pieces" {
  /** Every background of the package by its id. Each one is a file that is only read when it is asked for. */
  const pieces: Readonly<Record<string, () => Promise<{ default: import("./piece.ts").Piece }>>>;
  export default pieces;
}

declare module "virtual:effects" {
  type Factory = (options: Record<string, unknown>) => import("./piece.ts").Effect;
  const effects: Readonly<Record<string, () => Promise<{ default: Factory }>>>;
  export default effects;
}
