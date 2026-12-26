"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/folded-ribbon.js";
export const FoldedRibbon = (props) => jsx(PieceLayer, { ...props, piece });
