"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/tunnel.js";
export const Tunnel = (props) => jsx(PieceLayer, { ...props, piece });
