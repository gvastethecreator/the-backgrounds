"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/flow-stripes.js";
export const FlowStripes = (props) => jsx(PieceLayer, { ...props, piece });
