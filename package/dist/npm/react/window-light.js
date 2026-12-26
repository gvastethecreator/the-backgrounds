"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/window-light.js";
export const WindowLight = (props) => jsx(PieceLayer, { ...props, piece });
