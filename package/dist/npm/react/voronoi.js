"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/voronoi.js";
export const Voronoi = (props) => jsx(PieceLayer, { ...props, piece });
