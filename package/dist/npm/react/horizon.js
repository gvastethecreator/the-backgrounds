"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/horizon.js";
export const Horizon = (props) => jsx(PieceLayer, { ...props, piece });
