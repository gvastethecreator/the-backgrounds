"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/shear-beam.js";
export const ShearBeam = (props) => jsx(PieceLayer, { ...props, piece });
