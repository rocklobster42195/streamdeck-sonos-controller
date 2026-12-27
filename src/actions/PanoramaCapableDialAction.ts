import { type JsonValue } from "@elgato/utils";
import {
    SingletonAction,
    WillAppearEvent,
    DidReceiveSettingsEvent,
    WillDisappearEvent,
} from "@elgato/streamdeck";
import {
    panoramaContextGroupKey,
    panoramaRows,
    isPanoramaEffectActive,
    renderPanoramaEffectSlice,
    socRowState,
} from "../effects/panorama";
import { buildUnreachableDialSvg, buildUnreachableCenterFragment } from "../utils/icons";
import { SetupRetryScheduler } from "../utils/SetupRetryScheduler";
import streamDeck from "@elgato/streamdeck";

// Structural — both SonosDeviceController and SonosGroupController provide this.
interface ReachabilitySource {
    registerReachabilityCallback(id: string, callback: (reachable: boolean) => void): void;
    readonly isReachable: boolean;
}

// Shared lifecycle for any dial action that can participate in the panorama effects system
// (Volume/Track/Group Volume dial today; any future dial — e.g. a planned Queue Dial — extends
// this instead of re-copying the same ~150 lines a 4th time). Deliberately NOT extended by
// PanoramaEffectsDial ("Panorama Effects" dial) — that action OWNS group orchestration (creates/
// destroys effect instances, runs the shared tick, registers the group-sync/settings-change
// handlers) and has no device concept or "opt in/out of effect mode" lifecycle at all, so its
// shape doesn't fit this base class.
export type PanoramaCapableSettings = {
    // 'none' | any registered effect id (e.g. 'particles', 'boing-ball') | an action-specific
    // extra non-effect mode (e.g. Track Dial's 'eq' — see isEffectMode()).
    visualizerMode?: string;
    [key: string]: JsonValue;
};

export abstract class PanoramaCapableDialAction<T extends PanoramaCapableSettings> extends SingletonAction<T> {
    protected contextColumns: Map<string, number> = new Map();
    // Which physical Stream Deck device each context is on — column numbers are only unique
    // within one device, so this disambiguates two solo tiles at the same column on separate
    // physical units (see PanoramaOrchestrator's panoramaDeviceIds doc comment). Same lifecycle as
    // contextColumns: set on appear, never changes without a re-appear.
    protected contextDeviceIds: Map<string, string> = new Map();
    protected settingsMap: Map<string, T> = new Map();
    private animTimers: Map<string, NodeJS.Timeout> = new Map();
    // Dials registered in their row's Panorama (see syncPanoramaParticipation)
    private inRows: Set<string> = new Set();
    // Retries a failed setup (unreachable speaker) — see scheduleSetupRetry / SetupRetryScheduler.
    protected setupRetry = new SetupRetryScheduler();

    protected abstract onInstanceUpdate(ev: WillAppearEvent<T> | DidReceiveSettingsEvent<T>): Promise<void>;
    protected abstract cleanupInstance(context: string): void;
    protected abstract renderDial(context: string): Promise<void>;
    // Whether `context` currently has a live, set-up controller — backs skipRedundantUpdate below.
    // Subclasses report this off their own controller map (e.g. `this.controllers.has(context)`).
    protected abstract hasLiveInstance(context: string): boolean;

    // Guards against Stream Deck re-sending onWillAppear/onDidReceiveSettings for a tile that's
    // already correctly set up — confirmed on hardware (2026-07-18): Stream Deck can re-send
    // onWillAppear for tiles that are already visible, with no user action and no actual settings
    // change, repeatedly and for many tiles/devices near-simultaneously. Each full onInstanceUpdate
    // rebuild does real network work (release+reacquire the controller, fresh GetVolume/
    // GetTransportState, GENA re-subscribe), which compounds into noticeable lag. Requires the
    // instance to still be live — a genuine disappear+reappear cycle already removed it via
    // cleanupInstance, so this correctly falls through to a real rebuild then. Deliberately only
    // wraps onWillAppear/onDidReceiveSettings (the actual Stream Deck entry points) — internal
    // recovery paths (scheduleSetupRetry, registerReachabilityHandling's reachable:true branch)
    // call onInstanceUpdate directly and so are unaffected, as they must be: those fire precisely
    // when a real rebuild IS needed despite unchanged settings (the device just came back).
    private lastAppliedSettingsJson: Map<string, string> = new Map();

    // Tracks, per context, whether THIS context's own reachability callback last reported the
    // device unreachable and hasn't yet seen a recovery — see registerReachabilityHandling below.
    // Exposed so a subclass whose OTHER callbacks (e.g. Track Dial's battery poll) have no network
    // call of their own to naturally fail while unreachable can gate their repaint on this,
    // instead of the device-global, poll-cadence-driven controller.isReachable (only updated every
    // ~8s by the background poll loop, so it can still read stale-false from an earlier hiccup
    // even right after THIS context's own setup already proved reachability via a just-succeeded
    // call of its own). Confirmed on hardware (2026-07-18): gating on isReachable directly caused
    // a mass-restart regression where several tiles got stuck on their unconfigured/default
    // rendering despite the device answering fine.
    protected unreachableContexts: Set<string> = new Set();

    private skipRedundantUpdate(context: string, settings: T): boolean {
        const settingsJson = JSON.stringify(settings);
        if (this.hasLiveInstance(context) && this.lastAppliedSettingsJson.get(context) === settingsJson) {
            return true;
        }
        this.lastAppliedSettingsJson.set(context, settingsJson);
        return false;
    }

    override async onWillAppear(ev: WillAppearEvent<T>): Promise<void> {
        this.setupRetry.cancel(ev.action.id);
        const col = 'coordinates' in ev.payload ? (ev.payload.coordinates as { column: number }).column : 0;
        this.contextColumns.set(ev.action.id, col);
        this.contextDeviceIds.set(ev.action.id, ev.action.device.id);
        if (this.skipRedundantUpdate(ev.action.id, ev.payload.settings)) return;
        await this.onInstanceUpdate(ev);
    }

    override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<T>): Promise<void> {
        this.setupRetry.cancel(ev.action.id);
        if (this.skipRedundantUpdate(ev.action.id, ev.payload.settings)) return;
        await this.onInstanceUpdate(ev);
    }

    override async onWillDisappear(ev: WillDisappearEvent<T>): Promise<void> {
        this.setupRetry.cancel(ev.action.id);
        this.cleanupInstance(ev.action.id);
        this.leavePanorama(ev.action.id);
        this.contextColumns.delete(ev.action.id);
        this.contextDeviceIds.delete(ev.action.id);
        this.lastAppliedSettingsJson.delete(ev.action.id);
        this.unreachableContexts.delete(ev.action.id);
    }

    // Call from onInstanceUpdate's catch: re-runs the whole setup later so a speaker that was
    // powered off during setup (e.g. a battery Roam) recovers automatically once it's back,
    // instead of sitting on the speaker-off placeholder until a settings change. A newer setup
    // run or the instance disappearing cancels the pending retry (see the lifecycle hooks above).
    protected scheduleSetupRetry(ev: WillAppearEvent<T> | DidReceiveSettingsEvent<T>): void {
        this.setupRetry.schedule(ev.action.id, () => void this.onInstanceUpdate(ev));
    }

    // Call after a successful controller acquisition: swaps the dial to the speaker-off
    // placeholder when the device becomes unreachable MID-SESSION (detected by the controller's
    // poll loop), and re-runs the whole setup once it's back — fresh state, coordinator sync,
    // covers. Subclasses must unregister via controller.unregisterReachabilityCallback(context)
    // in their cleanupInstance alongside the other callback types.
    //
    // Returns whether the device was ALREADY reachable at registration time — false when it was
    // already down (registerReachabilityCallback fires synchronously in that case, showing the
    // unreachable placeholder immediately rather than waiting for a future transition). Callers
    // whose remaining setup has no network call of its own to naturally fail on an unreachable
    // device (e.g. a purely local/cached read, like SonosGroupController.getVolume()'s cached
    // aggregate) MUST check this and bail out, or their own unconditional render right after would
    // immediately overwrite the placeholder this just set — confirmed on hardware (2026-07-18) for
    // MultiControlKey, which had the identical bug outside this shared helper.
    protected registerReachabilityHandling(
        controller: ReachabilitySource,
        ev: WillAppearEvent<T> | DidReceiveSettingsEvent<T>,
        label: string,
    ): boolean {
        const context = ev.action.id;
        controller.registerReachabilityCallback(context, (reachable) => {
            if (reachable) {
                this.unreachableContexts.delete(context);
                void this.onInstanceUpdate(ev);
            } else {
                void this.renderUnreachableDial(context, label);
            }
        });
        return controller.isReachable;
    }

    // "Configured but unreachable" placeholder for the catch path of a subclass's initial-state
    // setup: a device that doesn't answer used to leave the dial blank or stuck on the
    // unconfigured cog, which reads as "not set up yet" instead of "speaker offline". Also called
    // directly from a subclass's own setup catch block (a device that's already down at the very
    // first connect attempt never starts SonosDeviceController's poll loop — see that class's
    // initialize() — so the registerReachabilityCallback transition above never fires for it; this
    // is the only signal for that case). Marks `context` in unreachableContexts either way, so the
    // panorama tick's per-context render callback (registerPanoramaRenderCallback, running
    // independently of why we got here) doesn't immediately repaint over this placeholder.
    //
    // If a panorama effect is currently running for this context, keeps it visible and drops just
    // the centered glyph+label on top (buildUnreachableCenterFragment) instead of a full-canvas
    // replace — the effect is decorative background art, not live device state, so there's nothing
    // misleading about leaving it animating; only the actual volume/track/queue content underneath
    // would be stale, and that's exactly what the overlay hides.
    /** For a dial that keeps track of its picture. */
    protected unreachableDrawn(_context: string, _image: string): void {}

    protected async renderUnreachableDial(context: string, label: string): Promise<void> {
        this.unreachableContexts.add(context);
        const sdAction = streamDeck.actions.getActionById(context);
        if (!sdAction || !sdAction.isDial()) return;

        const rawKey = panoramaContextGroupKey.get(context);
        const panoramaKey = isPanoramaEffectActive(rawKey) ? rawKey : undefined;
        const transparent = this.settingsMap.get(context)?.stripBackground === 'transparent';
        const svg = panoramaKey
            ? [
                '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">',
                '<defs><clipPath id="c"><rect width="200" height="100"/></clipPath></defs>',
                transparent ? '' : '<rect width="200" height="100" fill="#000"/>',
                `<g clip-path="url(#c)">${renderPanoramaEffectSlice(panoramaKey)}</g>`,
                buildUnreachableCenterFragment(label),
                '</svg>',
            ].join('')
            : buildUnreachableDialSvg(label, transparent);

        const image = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
        this.unreachableDrawn(context, image);
        await sdAction.setFeedback({
            'full-canvas': image,
            'title': '',
            'indicator': { value: 0, enabled: false },
        }).catch(() => {});
    }

    // Whether an OLD `visualizerMode` value named an effect ('none' never did) — only used to take
    // the old per-dial choice over into the row (socRowState). Override to exclude additional
    // action-specific non-effect modes (e.g. Track Dial's 'eq').
    protected isEffectMode(mode?: string): boolean {
        return !!mode && mode !== 'none';
    }

    // Extra condition (beyond "in effect mode") to keep the shared anim timer alive — e.g. Track
    // Dial also needs it while actively PLAYING (for its progress bar/cover animation), not just
    // in effect mode. Default: no extra condition.
    protected shouldKeepAnimating(_context: string): boolean {
        return false;
    }

    // While in an active effect group (grouped or solo singleton), the shared tick's render
    // callback drives rendering instead — this timer just keeps the interval alive and skips its
    // own render call, avoiding two independent, potentially out-of-phase render sources for the
    // same effect (that caused a brief "mirrored"/desynced look every few bounces).
    protected startAnimTimer(context: string): void {
        if (this.animTimers.has(context)) return;
        const timer = setInterval(() => {
            const inPanorama = isPanoramaEffectActive(panoramaContextGroupKey.get(context));
            if (!inPanorama && !this.shouldKeepAnimating(context)) {
                this.stopAnimTimer(context);
                return;
            }
            if (!inPanorama) void this.renderDial(context);
        }, 50);
        this.animTimers.set(context, timer);
    }

    protected stopAnimTimer(context: string): void {
        const timer = this.animTimers.get(context);
        if (timer) { clearInterval(timer); this.animTimers.delete(context); }
    }

    // Leaves the row's Panorama (the tile is being removed).
    protected leavePanorama(context: string): void {
        panoramaRows.remove(context);
        this.inRows.delete(context);
        this.stopAnimTimer(context);
    }

    // Joins the dial's row in the Panorama (first call) or tells it the settings changed. The row
    // decides whether the dial shows the effect (its checkbox, the row's effect); the kit redraws
    // the dial on every effect frame.
    protected syncPanoramaParticipation(context: string, _settings: T): void {
        if (this.inRows.has(context)) {
            panoramaRows.changed(context);
            return;
        }
        this.inRows.add(context);
        panoramaRows.add(context, {
            device: this.contextDeviceIds.get(context) ?? '',
            column: this.contextColumns.get(context) ?? 0,
            label: () => this.panoramaLabel(context),
            state: () => {
                const s = (this.settingsMap.get(context) ?? {}) as Record<string, unknown>;
                const mode = s.visualizerMode as string | undefined;
                return socRowState(s, this.isEffectMode(mode) ? mode : undefined);
            },
            save: (patch) => {
                const current = this.settingsMap.get(context);
                const action = streamDeck.actions.getActionById(context);
                if (!current || !action) return;
                const next = { ...current, ...patch } as T;
                this.settingsMap.set(context, next);
                // Not a reason to set the dial up again (see skipRedundantUpdate)
                this.lastAppliedSettingsJson.set(context, JSON.stringify(next));
                void action.setSettings(next);
            },
            redraw: () => void this.renderDial(context),
        });
    }

    // The dial's name in the PI's map of the row (e.g. the room). Override where there is one.
    protected panoramaLabel(_context: string): string {
        return '';
    }

    // Fills in any missing simple-field defaults (e.g. Volume Dial's `showText`) into `settings`,
    // persisting via a single setSettings call if anything changed (the effect's own defaults
    // live in the row now). Returns the (possibly updated) settings for the rest of this pass.
    protected applyBackfill(ev: WillAppearEvent<T> | DidReceiveSettingsEvent<T>, settings: T, extraDefaults: Partial<T> = {}): T {
        let result = settings;
        let saveNeeded = false;
        for (const key of Object.keys(extraDefaults) as (keyof T)[]) {
            if (result[key] === undefined) {
                result = { ...result, [key]: extraDefaults[key] };
                saveNeeded = true;
            }
        }
        if (saveNeeded) void ev.action.setSettings(result);
        return result;
    }
}
