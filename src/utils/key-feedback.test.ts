import { feedbackFrame } from '@rocklobster42195/streamdeck-kit';
import { describe, expect, it, vi } from 'vitest';
import { dimAt, keyFeedback, overPicture } from './key-feedback';

const svgOf = (uri: string) => Buffer.from(uri.split(',')[1], 'base64').toString();

describe('key feedback', () => {
    it('keeps the picture behind the disc instead of the plain background', () => {
        const svg = svgOf(overPicture(feedbackFrame('ok', 0.5), '<g id="cover"/>', 0.6));
        expect(svg).not.toContain('#111111');
        expect(svg.indexOf('cover')).toBeGreaterThan(0);
        expect(svg.indexOf('cover')).toBeLessThan(svg.indexOf('opacity="0.6"'));
        expect(svg.indexOf('opacity="0.6"')).toBeLessThan(svg.indexOf('<polyline'));
    });
    it('dims at once and is clear again at the end', () => {
        expect([0, 350, 700, 900].map(dimAt)).toEqual([0, 0.6, 0, 0]);
    });
    it('scales a 72 px picture to the key and draws the key again at the end', () => {
        vi.useFakeTimers();
        const images: string[] = [];
        const restore = vi.fn();
        keyFeedback({ id: 'k', setImage: async (i) => void images.push(i!) }, 'alert', `data:image/svg+xml,${encodeURIComponent('<svg viewBox="0 0 72 72"><path id="own"/></svg>')}`, restore);
        vi.advanceTimersByTime(800);
        expect(svgOf(images[0])).toContain('scale(2.0000)"><path id="own"/></g>');
        expect(restore).toHaveBeenCalledTimes(1);
        vi.useRealTimers();
    });
});
