"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/isochrome.js";
export const Isochrome = (props) => jsx(PieceLayer, { ...props, piece });
