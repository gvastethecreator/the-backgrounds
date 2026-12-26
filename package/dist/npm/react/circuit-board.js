"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/circuit-board.js";
export const CircuitBoard = (props) => jsx(PieceLayer, { ...props, piece });
