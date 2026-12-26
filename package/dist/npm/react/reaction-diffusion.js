"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/reaction-diffusion.js";
export const ReactionDiffusion = (props) => jsx(PieceLayer, { ...props, piece });
