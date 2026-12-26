"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/sky-clock.js";
export const SkyClock = (props) => jsx(PieceLayer, { ...props, piece });
