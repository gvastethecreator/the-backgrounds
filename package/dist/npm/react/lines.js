"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/lines.js";
export const Lines = (props) => jsx(PieceLayer, { ...props, piece });
