"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/liquid-metal.js";
export const LiquidMetal = (props) => jsx(PieceLayer, { ...props, piece });
