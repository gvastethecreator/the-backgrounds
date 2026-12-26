"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/mist-ridges.js";
export const MistRidges = (props) => jsx(PieceLayer, { ...props, piece });
