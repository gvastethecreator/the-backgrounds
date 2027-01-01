"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/cusp-light.js";
export const CuspLight = (props) => jsx(PieceLayer, { ...props, piece });
