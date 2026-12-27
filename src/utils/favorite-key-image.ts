// The Play Favorite key with several favorites: the cover with a row of dots while it rests, and the
// favorite looked at (name, pulsing frame, dots; the kit's browsing marks) while the user chooses.
import { mdiHeart } from '@mdi/js';
import { browseMarks, KEY_SIZE, keyCaption, keyIcon, keySvg, pulseAt } from '@rocklobster42195/streamdeck-kit';
import { ACCENT_COLOR } from './icons';

/** The row of dots has room for this many; more favorites come in pages. */
const PAGE = 8;

export type FavoriteKeyView = {
    /** The favorite shown, and the one that plays or was played last (-1: none). */
    index: number;
    current: number;
    count: number;
    title: string;
    cover?: string;
};

function page(v: FavoriteKeyView): { index: number; current: number; count: number } {
    const from = Math.floor(v.index / PAGE) * PAGE;
    const current = v.current - from;
    return { index: v.index - from, current: current >= 0 && current < PAGE ? current : -1, count: Math.min(PAGE, v.count - from) };
}

const picture = (cover: string | undefined) =>
    cover ? `<image href="${cover}" width="${KEY_SIZE}" height="${KEY_SIZE}" preserveAspectRatio="xMidYMid slice"/>` : keyIcon(mdiHeart, { size: 72, x: 36, y: 10 }, '#CCCCCC');

/** At rest, without the scrolling title: the cover and which of the favorites it is. */
export function favoriteRestImage(v: FavoriteKeyView): string {
    const { index, count } = page(v);
    const x0 = KEY_SIZE / 2 - ((count - 1) * 14) / 2;
    const dots = Array.from({ length: count }, (_, i) => `<circle cx="${x0 + i * 14}" cy="128" r="${i === index ? 5 : 3.5}" fill="#ffffff" opacity="${i === index ? 1 : 0.45}"/>`);
    return keySvg([picture(v.cover), `<rect x="${x0 - 14}" y="117" width="${(count - 1) * 14 + 28}" height="22" rx="11" fill="#000000" opacity="0.55"/>`, ...dots], '#000000');
}

/** While choosing. `held`: how much of the time to hold is over (0–1). */
export function favoriteBrowseImage(v: FavoriteKeyView, held: number, now: number): string {
    return keySvg(
        [picture(v.cover), `<rect y="78" width="${KEY_SIZE}" height="${KEY_SIZE - 78}" fill="#000000" opacity="0.7"/>`, keyCaption(v.title, '#FFFFFF', { y: 104, max: 22, min: 15 }), browseMarks({ ...page(v), color: ACCENT_COLOR, pulse: pulseAt(now), held })],
        '#000000',
    );
}
