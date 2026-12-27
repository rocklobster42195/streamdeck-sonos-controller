import streamDeck, { 
    action, 
    KeyAction,
    KeyDownEvent, 
    KeyUpEvent,
    SingletonAction, 
    WillAppearEvent,  
    DidReceiveSettingsEvent, 
    WillDisappearEvent 
} from "@elgato/streamdeck";
import { sonosDeviceManager } from "../sonos/SonosDeviceManager";
import { SonosDeviceController } from "../sonos/SonosDeviceController";
import { discoveryPromise, sonosFavoritesCache } from "../sonos/sonos-discovery";
import { ControllerLease } from "./ControllerLease";
import { titleAnimator } from "../utils/TitleAnimator";
import { generateUnreachableKeyIcon } from "../utils/icons";
import { SetupRetryScheduler } from "../utils/SetupRetryScheduler";
import { PlaybackSource, SonosFavorite, TrackInfo } from "../sonos/SonosTypes";
import { chosenFavorites, currentFavorites, playingFavorite } from "../sonos/favorite-choice";
import { keyFeedback } from "../utils/key-feedback";
import { favoriteBrowseImage, favoriteRestImage } from "../utils/favorite-key-image";
import { Browse, type FeedbackKind, FrameTicker, isFeedbackPlaying, LongPress, nextIndex } from "@rocklobster42195/streamdeck-kit";

type SonosFavoriteSettings = {
    deviceIp?: string;
    favorites?: string[]; // several: short presses look through them, holding the key plays (favorite-choice.ts)
    favorite?: string;
    showTitle?: boolean;
    fadeDuration?: string; // seconds as string from the PI select, "0"/undefined = no fade
};

/** What a key with several favorites knows about what plays. */
type FavoriteState = {
    action: KeyAction<SonosFavoriteSettings>;
    settings: SonosFavoriteSettings;
    source?: PlaybackSource;
    track?: TrackInfo;
    /** The favorite started last on this key, shown until Sonos reports another one. */
    started: number;
    /** Until then the speaker may still report the music before (a fade, a slow service). */
    startedUntil: number;
    timer?: NodeJS.Timeout;
    /** The picture at rest that is on the key, so an event without a change draws nothing. */
    drawn?: string;
};

/** How long a started favorite may take until the speaker reports it. */
const START_MS = 10_000;

@action({ UUID: "de.boriskemper.sonos-controller.play-favorite-key" })
export class PlayFavoriteKey extends SingletonAction<SonosFavoriteSettings> {
    private lease = new ControllerLease<SonosDeviceController>(
        (ip) => sonosDeviceManager.getController(ip),
        (controller) => sonosDeviceManager.releaseController(controller.deviceIp),
    );
    // Guards against Stream Deck re-sending onWillAppear/onDidReceiveSettings for a tile that's
    // already correctly set up — confirmed on hardware (2026-07-18): Stream Deck can re-send
    // onWillAppear for tiles that are already visible, with no user action and no actual settings
    // change, repeatedly and for many tiles/devices near-simultaneously. Each full onInstanceUpdate
    // rebuild does real network work (release+reacquire the controller, GENA re-subscribe), which
    // compounds into noticeable lag. Deliberately only wraps onWillAppear/onDidReceiveSettings (the
    // actual Stream Deck entry points) — the reachability callback's own "reachable:true" branch
    // and setupRetry call onInstanceUpdate directly, so a real recovery rebuild after the device
    // comes back online is unaffected.
    private lastAppliedSettingsJson: Map<string, string> = new Map();

    private skipRedundantUpdate(context: string, settings: SonosFavoriteSettings): boolean {
        const settingsJson = JSON.stringify(settings);
        if (this.lease.has(context) && this.lastAppliedSettingsJson.get(context) === settingsJson) {
            return true;
        }
        this.lastAppliedSettingsJson.set(context, settingsJson);
        return false;
    }

    private setupRetry = new SetupRetryScheduler();
    /** Only keys with more than one favorite. */
    private readonly states = new Map<string, FavoriteState>();
    private readonly browse = new Browse();
    private readonly longPress = new LongPress();
    private readonly ticker = new FrameTicker(50);

    private async onInstanceUpdate(ev: WillAppearEvent<SonosFavoriteSettings> | DidReceiveSettingsEvent<SonosFavoriteSettings>): Promise<void> {
        const { action, payload } = ev;
        const context = action.id;
        this.setupRetry.cancel(context);
        const { deviceIp, showTitle } = payload.settings;
        const chosen = chosenFavorites(payload.settings);
        this.forgetState(context);

        this.lease.release(context);

        await discoveryPromise;

        if (!deviceIp || !chosen.length) {
            titleAnimator.stop(context);
            await action.setTitle("Config...");
            return;
        }

        const several = chosen.length > 1 && action.isKey();
        if (several) this.states.set(context, { action, settings: payload.settings, started: -1, startedUntil: 0 });

        try {
            const controller = await this.lease.acquire(context, deviceIp, (controller) => {
                controller.registerReachabilityCallback(context, (reachable) => {
                    if (reachable) {
                        void this.onInstanceUpdate(ev);
                    } else {
                        this.endBrowsing(context);
                        titleAnimator.stop(context);
                        void action.setImage(generateUnreachableKeyIcon());
                        void action.setTitle("");
                    }
                });
                if (!several) return [() => controller.unregisterReachabilityCallback(context)];
                controller.registerTrackInfoCallback(context, (track) => this.playingChanged(context, { track }));
                controller.registerSourceCallback(context, (source) => this.playingChanged(context, { source }));
                return [
                    () => controller.unregisterReachabilityCallback(context),
                    () => controller.unregisterTrackInfoCallback(context),
                    () => controller.unregisterSourceCallback(context),
                ];
            });

            // Bails out if the device is ALREADY unreachable at registration time — everything
            // below is a purely local render (no network call to naturally fail on first), which
            // would otherwise immediately overwrite the placeholder just set above. Same fix as
            // MultiControlKey's identical bug (2026-07-18).
            if (!controller.isReachable) return;

            if (several) {
                await action.setTitle("");
                const state = this.states.get(context);
                if (state) state.drawn = undefined;
                this.showRest(context);
                return;
            }

            const [favObject] = chosen;
            const coverArt = favObject.AlbumArtUri ? sonosFavoritesCache.getCoverArt(favObject.AlbumArtUri) : undefined;

            await action.setTitle("");

            if (showTitle) {
                titleAnimator.start(action, {
                    text: favObject.Title,
                    backgroundImage: coverArt,
                    fontColor: "white",
                    speed: 0.8,
                    pauseDuration: 80
                });
            } else {
                titleAnimator.stop(context);
                await action.setImage(coverArt || undefined);
            }

        } catch (e) {
            streamDeck.logger.error(`Error in onInstanceUpdate [${context}]:`, e);
            titleAnimator.stop(context);
            await action.setImage(generateUnreachableKeyIcon());
            await action.setTitle("");
            this.setupRetry.schedule(context, () => void this.onInstanceUpdate(ev));
        }
    }

    override async onWillAppear(ev: WillAppearEvent<SonosFavoriteSettings>): Promise<void> {
        if (this.skipRedundantUpdate(ev.action.id, ev.payload.settings)) return;
        await this.onInstanceUpdate(ev);
    }

    override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<SonosFavoriteSettings>): Promise<void> {
        if (this.skipRedundantUpdate(ev.action.id, ev.payload.settings)) return;
        await this.onInstanceUpdate(ev);
    }

    override async onWillDisappear(ev: WillDisappearEvent<SonosFavoriteSettings>): Promise<void> {
        const context = ev.action.id;
        this.setupRetry.cancel(context);
        titleAnimator.stop(context);
        this.forgetState(context);

        this.lease.release(context);
        this.lastAppliedSettingsJson.delete(context);
    }

    override async onKeyDown(ev: KeyDownEvent<SonosFavoriteSettings>): Promise<void> {
        const { action, payload } = ev;
        const controller = this.lease.get(action.id);
        const chosen = chosenFavorites(payload.settings);

        if (!controller || !chosen.length) {
            this.feedback(action, "alert", payload.settings);
            return;
        }
        const state = this.states.get(action.id);
        // Nobody can hold a key in a multi action: it plays the first favorite
        if (!state || payload.isInMultiAction) {
            // The one favorite is played as it was stored, as before there was a list
            await this.play(action, controller, chosen[0], payload.settings);
            return;
        }
        if (!controller.isReachable) {
            this.feedback(action, "alert", payload.settings);
            return;
        }
        this.look(action.id, this.browse.at(action.id) ?? this.restIndex(state));
        this.browse.down(action.id);
        this.longPress.down(action.id, () => this.chooseShown(action.id));
    }

    override onKeyUp(ev: KeyUpEvent<SonosFavoriteSettings>): void {
        const context = ev.action.id;
        const state = this.states.get(context);
        this.browse.up(context);
        if (!this.longPress.up(context) || !state) return;
        const shown = this.browse.at(context);
        if (shown !== undefined) this.look(context, nextIndex(shown, this.favoritesOf(state).length));
    }

    private favoritesOf(state: FavoriteState): SonosFavorite[] {
        return currentFavorites(chosenFavorites(state.settings), sonosFavoritesCache.getFavorites() ?? []);
    }

    /** The favorite that plays, else the one this key started last (-1: neither). */
    private currentIndex(state: FavoriteState): number {
        if (Date.now() < state.startedUntil) return state.started;
        const playing = playingFavorite(this.favoritesOf(state), state.source, state.track);
        return playing >= 0 ? playing : state.started;
    }

    /** The favorite shown at rest: the current one, else the first. */
    private restIndex(state: FavoriteState): number {
        return Math.max(0, this.currentIndex(state));
    }

    private playingChanged(context: string, change: Partial<Pick<FavoriteState, "source" | "track">>): void {
        const state = this.states.get(context);
        if (!state) return;
        Object.assign(state, change);
        this.showRest(context);
    }

    /** Shows a favorite to choose until it is played or nothing is pressed for a while. */
    private look(context: string, index: number): void {
        const state = this.states.get(context);
        if (!state) return;
        titleAnimator.stop(context);
        this.browse.show(context, index);
        const frame = (): boolean => {
            const at = this.browse.at(context);
            if (at === undefined) {
                state.drawn = undefined;
                this.showRest(context);
                return false;
            }
            if (!isFeedbackPlaying(context)) void state.action.setImage(favoriteBrowseImage(this.view(state, at), this.browse.held(context), Date.now()));
            return true;
        };
        frame();
        this.ticker.run(context, frame);
    }

    private view(state: FavoriteState, index: number) {
        const favs = this.favoritesOf(state);
        const fav = favs[index];
        return { index, current: this.currentIndex(state), count: favs.length, title: fav?.Title ?? "", cover: fav?.AlbumArtUri ? sonosFavoritesCache.getCoverArt(fav.AlbumArtUri) : undefined };
    }

    private showRest(context: string): void {
        const state = this.states.get(context);
        const controller = this.lease.get(context);
        if (!state || !controller?.isReachable || this.browse.at(context) !== undefined) return;
        const view = this.view(state, this.restIndex(state));
        const drawn = JSON.stringify([view.index, view.title, view.cover?.length]);
        if (drawn === state.drawn) return;
        state.drawn = drawn;
        if (state.settings.showTitle) {
            void titleAnimator.start(state.action, { text: view.title, backgroundImage: view.cover, fontColor: "white", speed: 0.8, pauseDuration: 80 });
        } else {
            titleAnimator.stop(context);
            // While the check mark plays it is drawn behind it, and again afterwards (redraw)
            if (!isFeedbackPlaying(context)) void state.action.setImage(favoriteRestImage(view));
        }
    }

    /** Held long enough: plays the favorite shown. */
    private chooseShown(context: string): void {
        const state = this.states.get(context);
        const controller = this.lease.get(context);
        const index = this.browse.at(context);
        this.endBrowsing(context);
        const fav = state && index !== undefined ? this.favoritesOf(state)[index] : undefined;
        if (!state || !controller || !fav) return;
        state.started = index!;
        const startMs = START_MS + (Number(state.settings.fadeDuration) || 0) * 1000;
        state.startedUntil = Date.now() + startMs;
        clearTimeout(state.timer);
        state.timer = setTimeout(() => this.showRest(context), startMs + 50);
        state.drawn = undefined;
        this.showRest(context);
        void this.play(state.action, controller, fav, state.settings).then((ok) => {
            if (ok) return;
            state.started = -1;
            state.startedUntil = 0;
            this.showRest(context);
        });
    }

    private endBrowsing(context: string): void {
        this.longPress.forget(context);
        this.browse.end(context);
        this.ticker.stop(context);
    }

    private forgetState(context: string): void {
        this.endBrowsing(context);
        clearTimeout(this.states.get(context)?.timer);
        this.states.delete(context);
    }

    /** The picture of the key at rest (the title aside). */
    private restImage(context: string, settings: SonosFavoriteSettings): string | undefined {
        const chosen = chosenFavorites(settings);
        if (!settings.deviceIp || !chosen.length) return undefined;
        if (!this.lease.get(context)?.isReachable) return generateUnreachableKeyIcon();
        const state = this.states.get(context);
        if (state && !settings.showTitle) return favoriteRestImage(this.view(state, this.restIndex(state)));
        if (state) return this.view(state, this.restIndex(state)).cover;
        return chosen[0].AlbumArtUri ? sonosFavoritesCache.getCoverArt(chosen[0].AlbumArtUri) : undefined;
    }

    private feedback(action: KeyAction<SonosFavoriteSettings>, kind: FeedbackKind, settings: SonosFavoriteSettings): void {
        const context = action.id;
        keyFeedback(action, kind, this.restImage(context, settings), () => {
            // The scrolling title and the browsing draw the key themselves
            if (titleAnimator.isRunning(context) || this.browse.at(context) !== undefined) return;
            void action.setImage(this.restImage(context, settings));
        });
    }

    /** Resolves to false when it could not be played. */
    private async play(action: KeyAction<SonosFavoriteSettings>, controller: SonosDeviceController, favObject: SonosFavorite, settings: SonosFavoriteSettings): Promise<boolean> {
        const fadeMs = (Number(settings.fadeDuration) || 0) * 1000;
        try {
            if (fadeMs > 0) {
                // A multi-second fade shouldn't leave the key without feedback — confirm the
                // press immediately; the audible fade itself signals the switch is underway.
                this.feedback(action, "ok", settings);
                await controller.playFavoriteWithFade(favObject, fadeMs);
            } else {
                await controller.playFavorite(favObject);
                this.feedback(action, "ok", settings);
            }
            return true;
        } catch (e) {
            streamDeck.logger.error("Error playing favorite:", e);
            this.feedback(action, "alert", settings);
            return false;
        }
    }

}