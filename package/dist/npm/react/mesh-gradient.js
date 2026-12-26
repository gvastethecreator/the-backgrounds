"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/mesh-gradient.js";
export const MeshGradient = (props) => jsx(PieceLayer, { ...props, piece });
