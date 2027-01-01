"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/dark-field.js";
export const DarkField = (props) => jsx(PieceLayer, { ...props, piece });
