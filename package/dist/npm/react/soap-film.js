"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/soap-film.js";
export const SoapFilm = (props) => jsx(PieceLayer, { ...props, piece });
