"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/swerve.js";
export const Swerve = (props) => jsx(PieceLayer, { ...props, piece });
