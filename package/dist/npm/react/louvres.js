"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/louvres.js";
export const Louvres = (props) => jsx(PieceLayer, { ...props, piece });
