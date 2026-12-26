"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/rain-on-glass.js";
export const RainOnGlass = (props) => jsx(PieceLayer, { ...props, piece });
