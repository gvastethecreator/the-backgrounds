"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/silk.js";
export const Silk = (props) => jsx(PieceLayer, { ...props, piece });
