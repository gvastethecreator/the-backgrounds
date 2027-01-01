"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/discontinuity.js";
export const Discontinuity = (props) => jsx(PieceLayer, { ...props, piece });
