// The family's own feedback (the kit's disc with a check or exclamation mark) instead of Stream
// Deck's green check and yellow triangle. The key's picture stays behind it: it dims while the disc
// grows and comes back as the disc fades, so the key never turns black.
import { KEY_SIZE, playFeedback, type FeedbackKind } from '@rocklobster42195/streamdeck-kit';
import { ACCENT_COLOR } from './icons';

const DURATION_MS = 700;
const DIM = 0.6;

/** The picture as SVG in key coordinates (144 px): an SVG's content scaled, or a bitmap. */
function picture(uri: string | undefined): string {
    if (!uri) return '';
    if (!uri.startsWith('data:image/svg+xml')) return `<image href="${uri}" width="${KEY_SIZE}" height="${KEY_SIZE}" preserveAspectRatio="xMidYMid slice"/>`;
    const data = uri.slice(uri.indexOf(',') + 1);
    const svg = uri.includes(';base64,') ? Buffer.from(data, 'base64').toString() : decodeURIComponent(data);
    const open = /<svg\b[^>]*>/.exec(svg);
    if (!open) return '';
    const size = Number(/viewBox="0 0 ([\d.]+)/.exec(open[0])?.[1] ?? /\bwidth="([\d.]+)"/.exec(open[0])?.[1] ?? KEY_SIZE);
    return `<g transform="scale(${(KEY_SIZE / size).toFixed(4)})">${svg.slice(open.index + open[0].length, svg.lastIndexOf('</svg>'))}</g>`;
}

/** How dark the picture is, `ms` after the start: quickly down, and back with the disc. */
export function dimAt(ms: number): number {
    const p = Math.max(0, Math.min(1, ms / DURATION_MS));
    return Math.round(DIM * Math.min(1, p / 0.2, (1 - p) / 0.15) * 1000) / 1000;
}

/** Puts the picture behind a frame of the kit's feedback, in place of its plain background. */
export function overPicture(frame: string, behind: string, dim: number): string {
    const svg = Buffer.from(frame.slice(frame.indexOf(',') + 1), 'base64').toString();
    const black = `<rect width="${KEY_SIZE}" height="${KEY_SIZE}" fill="#000000"`;
    const out = svg.replace(/(<svg\b[^>]*>)<rect\b[^>]*\/>/, (_all, open: string) => `${open}${black}/>${behind}${black} opacity="${dim}"/>`);
    return `data:image/svg+xml;base64,${Buffer.from(out).toString('base64')}`;
}

/** Plays it on a key; `shown` is the key's present picture, `restore` draws the key again afterwards. */
export function keyFeedback(action: { id: string; setImage(image?: string): Promise<void> }, kind: FeedbackKind, shown: string | undefined, restore: () => void): void {
    const behind = picture(shown);
    const start = Date.now();
    playFeedback(action.id, { setImage: (image?: string) => action.setImage(image && overPicture(image, behind, dimAt(Date.now() - start))) }, kind, {
        color: kind === 'ok' ? ACCENT_COLOR : undefined,
        restore,
    });
}
