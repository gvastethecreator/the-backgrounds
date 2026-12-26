"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/caustics.js";
export const Caustics = (props) => jsx(PieceLayer, { ...props, piece });
