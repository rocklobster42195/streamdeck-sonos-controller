// Which favorites a key or dial offers, and which of them plays. Used by the plugin and by the
// property inspector's list, so it must not import anything of either.
import type { PlaybackSource, SonosFavorite, TrackInfo } from './SonosTypes';

export type FavoriteChoiceSettings = {
    /** The chosen favorites in the user's order, each as JSON (as the options list sends them). */
    favorites?: string[];
    /** The key's only favorite before there was a list. Still written (the first of `favorites`), so an older version finds it. */
    favorite?: string;
};

function parse(json: unknown): SonosFavorite | undefined {
    if (typeof json !== 'string' || !json) return undefined;
    try {
        const fav = JSON.parse(json) as SonosFavorite;
        return fav && typeof fav === 'object' ? fav : undefined;
    } catch {
        return undefined;
    }
}

/** The favorites in the settings, in order; a key set up before there was a list has its one favorite. */
export function chosenFavorites(settings: FavoriteChoiceSettings): SonosFavorite[] {
    const raw = Array.isArray(settings.favorites) ? settings.favorites : [settings.favorite];
    return raw.map(parse).filter((f): f is SonosFavorite => !!f);
}

/** The same favorite in another list: by what it plays, else by its name (Sonos changes ids and cover addresses). */
export function findFavorite(list: SonosFavorite[], fav: SonosFavorite): number {
    const byUri = fav.TrackUri ? list.findIndex((f) => f.TrackUri === fav.TrackUri) : -1;
    return byUri >= 0 ? byUri : list.findIndex((f) => !!f.Title && f.Title === fav.Title);
}

/** The chosen favorites as Sonos lists them now; one that is gone there stays as it was stored. */
export function currentFavorites(chosen: SonosFavorite[], live: SonosFavorite[]): SonosFavorite[] {
    return chosen.map((fav) => live[findFavorite(live, fav)] ?? fav);
}

/**
 * The playing favorite (-1: none of them): the one the music was started from (Sonos's source, by
 * its id at the music service, then by name), else one named like the current track or artist
 * (stations report their name there).
 */
export function playingFavorite(favs: SonosFavorite[], source: PlaybackSource | undefined, track: TrackInfo | undefined): number {
    const objectId = source?.objectId;
    const byId = objectId ? favs.findIndex((f) => favoriteMentions(f, objectId)) : -1;
    if (byId >= 0) return byId;
    const bySource = source ? favs.findIndex((f) => f.Title === source.title) : -1;
    if (bySource >= 0) return bySource;
    return favs.findIndex((f) => !!f.Title && (f.Title === track?.Title || f.Title === track?.Artist));
}

/** Does a Sonos favorite point at this container id (e.g. "spotify:playlist:…")? */
function favoriteMentions(fav: SonosFavorite, objectId: string): boolean {
    const id = objectId.toLowerCase();
    return [fav.TrackUri, fav.ResMD, fav.ItemId].some((v) => {
        if (typeof v !== 'string' || !v) return false;
        let text = v;
        try { text = decodeURIComponent(v); } catch { /* keep as is */ }
        return text.toLowerCase().includes(id);
    });
}
