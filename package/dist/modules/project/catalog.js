/** The piece, or why it cannot be drawn: this app does not have it, or has an older one. */
export function find(pieces, { id, version }) {
    const piece = Object.hasOwn(pieces, id) ? pieces[id] : undefined;
    if (!piece)
        return "unknown";
    return version > piece.version ? "newer" : piece;
}
