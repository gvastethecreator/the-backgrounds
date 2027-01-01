"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/offbeat.js";
export const Offbeat = (props) => jsx(PieceLayer, { ...props, piece });
