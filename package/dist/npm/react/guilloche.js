"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/guilloche.js";
export const Guilloche = (props) => jsx(PieceLayer, { ...props, piece });
