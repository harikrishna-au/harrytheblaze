/**
 * Turns a frame that was drawn on pure white into one with a real alpha channel: the more white a pixel
 * is, the more transparent it becomes, and colours are un-mixed from the white so edges stay clean.
 * Unlike CSS multiply blending this works inside any animated or transformed parent.
 */
export const keyOutWhite = (d: Uint8ClampedArray) => {
    for (let i = 0; i < d.length; i += 4) {
        // How far the pixel is from white, boosted so solid shapes become fully opaque while only the
        // near-white background and soft shadows stay see-through.
        const alpha = Math.min(1, ((255 - Math.min(d[i], d[i + 1], d[i + 2])) / 255) * 2.2);
        if (alpha < 0.02) {
            d[i + 3] = 0;
            continue;
        }
        // Colour that, drawn at this alpha over white, gives back the original pixel.
        d[i] = 255 - (255 - d[i]) / alpha;
        d[i + 1] = 255 - (255 - d[i + 1]) / alpha;
        d[i + 2] = 255 - (255 - d[i + 2]) / alpha;
        d[i + 3] = alpha * 255;
    }
};
