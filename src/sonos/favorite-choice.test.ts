import { describe, expect, it } from 'vitest';
import { chosenFavorites, currentFavorites, findFavorite, playingFavorite } from './favorite-choice';
import type { PlaybackSource, SonosFavorite, TrackInfo } from './SonosTypes';

const fav = (Title: string, TrackUri = '', more: Partial<SonosFavorite> = {}): SonosFavorite => ({ Title, TrackUri, ...more });
const jazz = fav('Evening Jazz', 'x-rincon-cpcontainer:1006206cspotify%3aplaylist%3aJAZZ');
const radio = fav('Harbor FM', 'x-sonosapi-stream:s1');

describe('chosenFavorites', () => {
    it('reads the one favorite of a key set up before there was a list', () => {
        expect(chosenFavorites({ favorite: JSON.stringify(jazz) })).toEqual([jazz]);
        expect(chosenFavorites({})).toEqual([]);
        expect(chosenFavorites({ favorite: '' })).toEqual([]);
    });
    it('the list wins, also when it is empty; broken entries are skipped', () => {
        expect(chosenFavorites({ favorite: JSON.stringify(jazz), favorites: [JSON.stringify(radio), '{oops'] })).toEqual([radio]);
        expect(chosenFavorites({ favorite: JSON.stringify(jazz), favorites: [] })).toEqual([]);
    });
});

describe('currentFavorites', () => {
    it('takes what Sonos lists now, in the chosen order, and keeps one that is gone', () => {
        const live = [{ ...jazz, AlbumArtUri: 'new' }, fav('Harbor FM', 'x-sonosapi-stream:s1-renewed')];
        const gone = fav('Old Mix', 'x-old');
        expect(currentFavorites([radio, gone, jazz], live)).toEqual([live[1], gone, live[0]]);
    });
    it('does not take two favorites without an address or name for the same', () => {
        expect(findFavorite([fav('', '')], fav('', ''))).toBe(-1);
    });
});

describe('playingFavorite', () => {
    const list = [radio, jazz];
    it('goes by the source, then by its name, then by the track', () => {
        expect(playingFavorite(list, { title: 'x', objectId: 'spotify:playlist:JAZZ' } as PlaybackSource, undefined)).toBe(1);
        expect(playingFavorite(list, { title: 'Evening Jazz' } as PlaybackSource, undefined)).toBe(1);
        expect(playingFavorite(list, undefined, { Artist: 'Harbor FM' } as TrackInfo)).toBe(0);
        expect(playingFavorite(list, undefined, undefined)).toBe(-1);
    });
});
