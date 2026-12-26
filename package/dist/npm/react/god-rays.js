"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/god-rays.js";
export const GodRays = (props) => jsx(PieceLayer, { ...props, piece });
