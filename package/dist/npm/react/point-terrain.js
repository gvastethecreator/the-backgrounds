"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/point-terrain.js";
export const PointTerrain = (props) => jsx(PieceLayer, { ...props, piece });
