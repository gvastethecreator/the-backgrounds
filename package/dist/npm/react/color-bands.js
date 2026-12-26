"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/color-bands.js";
export const ColorBands = (props) => jsx(PieceLayer, { ...props, piece });
