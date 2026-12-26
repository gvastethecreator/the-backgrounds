"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/marble.js";
export const Marble = (props) => jsx(PieceLayer, { ...props, piece });
