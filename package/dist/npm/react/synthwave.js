"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/synthwave.js";
export const Synthwave = (props) => jsx(PieceLayer, { ...props, piece });
