"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/aftershift.js";
export const Aftershift = (props) => jsx(PieceLayer, { ...props, piece });
