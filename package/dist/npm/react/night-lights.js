"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/night-lights.js";
export const NightLights = (props) => jsx(PieceLayer, { ...props, piece });
