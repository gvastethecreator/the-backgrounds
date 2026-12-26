"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/smoke.js";
export const Smoke = (props) => jsx(PieceLayer, { ...props, piece });
