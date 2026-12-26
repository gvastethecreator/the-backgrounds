"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/plasma.js";
export const Plasma = (props) => jsx(PieceLayer, { ...props, piece });
