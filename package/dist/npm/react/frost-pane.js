"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/frost-pane.js";
export const FrostPane = (props) => jsx(PieceLayer, { ...props, piece });
