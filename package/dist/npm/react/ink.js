"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/ink.js";
export const Ink = (props) => jsx(PieceLayer, { ...props, piece });
