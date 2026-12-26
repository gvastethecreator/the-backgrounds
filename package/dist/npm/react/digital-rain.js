"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/digital-rain.js";
export const DigitalRain = (props) => jsx(PieceLayer, { ...props, piece });
