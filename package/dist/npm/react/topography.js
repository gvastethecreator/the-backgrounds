"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/topography.js";
export const Topography = (props) => jsx(PieceLayer, { ...props, piece });
