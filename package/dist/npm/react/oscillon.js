"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/oscillon.js";
export const Oscillon = (props) => jsx(PieceLayer, { ...props, piece });
