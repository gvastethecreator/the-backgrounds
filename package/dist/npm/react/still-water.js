"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/still-water.js";
export const StillWater = (props) => jsx(PieceLayer, { ...props, piece });
