"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/clouds.js";
export const Clouds = (props) => jsx(PieceLayer, { ...props, piece });
