"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/dot-field.js";
export const DotField = (props) => jsx(PieceLayer, { ...props, piece });
