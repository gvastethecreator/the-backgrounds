"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/aurora.js";
export const Aurora = (props) => jsx(PieceLayer, { ...props, piece });
