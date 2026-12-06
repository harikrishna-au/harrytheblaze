/**
 * Turns a frame that was drawn on pure white into one with a real alpha channel: the more white a pixel
 * is, the more transparent it becomes, and colours are un-mixed from the white so edges stay clean.
 * Unlike CSS multiply blending this works inside any animated or transformed parent.
 *
 * Returns false when the frame had nothing drawn in it at all (every pixel fully transparent). A pixel that was
 * never drawn is rgba(0,0,0,0), and to the maths below that looks like solid black, so it is skipped: otherwise
 * an empty draw (a video with no frame decoded yet) turns the whole canvas into an opaque black block.
 */
export const keyOutWhite = (d: Uint8ClampedArray): boolean => {
    let drawn = false;
    for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue; // nothing was drawn here: leave it transparent
        drawn = true;
        // How far the pixel is from white, boosted so solid shapes become fully opaque while only the
        // near-white background and soft shadows stay see-through.
        // The first 16 levels below white are treated as background too, so a slightly off-white backdrop
        // (video compression, an uneven grade) never leaves a faint box behind the creature.
        const alpha = Math.min(1, (Math.max(0, 255 - Math.min(d[i], d[i + 1], d[i + 2]) - 16) / 255) * 2.4);
        if (alpha < 0.03) {
            d[i + 3] = 0;
            continue;
        }
        // Colour that, drawn at this alpha over white, gives back the original pixel.
        d[i] = 255 - (255 - d[i]) / alpha;
        d[i + 1] = 255 - (255 - d[i + 1]) / alpha;
        d[i + 2] = 255 - (255 - d[i + 2]) / alpha;
        d[i + 3] = alpha * 255;
    }
    return drawn;
};

// One hidden work canvas per visible canvas, so frames are keyed off-screen and swapped in whole.
const scratch = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

/**
 * Draws `src` onto `target` with the white keyed out, without ever showing a half-finished frame.
 * If the source has nothing to show yet (a video that has not decoded a frame, or an empty draw), the
 * canvas is left exactly as it was, so the previous frame stays up instead of flashing black or blank.
 * Returns whether a new frame was shown. Throws if the browser blocks reading the pixels.
 */
export const paintKeyed = (target: HTMLCanvasElement, src: CanvasImageSource): boolean => {
    if (typeof HTMLVideoElement !== "undefined" && src instanceof HTMLVideoElement && (src.readyState < 2 || src.videoWidth === 0)) {
        return false;
    }
    const out = target.getContext("2d");
    if (!out) return false;

    let work = scratch.get(target);
    if (!work) {
        work = document.createElement("canvas");
        scratch.set(target, work);
    }
    if (work.width !== target.width || work.height !== target.height) {
        work.width = target.width;
        work.height = target.height;
    }
    const ctx = work.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;

    ctx.clearRect(0, 0, work.width, work.height);
    ctx.drawImage(src, 0, 0, work.width, work.height);
    const frame = ctx.getImageData(0, 0, work.width, work.height);
    if (!keyOutWhite(frame.data)) return false;
    out.putImageData(frame, 0, 0); // replaces every pixel at once, so no clear-then-draw gap
    return true;
};
