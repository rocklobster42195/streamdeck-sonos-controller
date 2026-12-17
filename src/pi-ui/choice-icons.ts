// MDI paths for <pi-choice data-options='[{"icon":"alignLeft",…}]'> tiles (same icons as on the keys).
import { mdiAllInclusive, mdiCardTextOutline, mdiChartDonut, mdiCircleSlice3, mdiEqualizer, mdiFormatAlignCenter, mdiFormatAlignLeft, mdiFormatAlignRight, mdiRepeat, mdiShuffle, mdiSkipNext, mdiSkipPrevious, mdiTransition, mdiVolumeMedium, mdiVolumeMinus, mdiVolumeOff, mdiVolumePlus } from "@mdi/js";

// Own shapes in the family's outline style (24×24, drawn with the even-odd rule): a ring with a gap
// at the bottom and a horizontal progress bar, as the touch strip shows them.
const GAUGE_OPEN = "M5.28 18.72A9.5 9.5 0 1 1 18.72 18.72A1.5 1.5 0 0 1 16.6 16.6A6.5 6.5 0 1 0 7.4 16.6A1.5 1.5 0 0 1 5.28 18.72Z";
const GAUGE_BAR = "M5 8h14a4 4 0 0 1 0 8H5a4 4 0 0 1 0-8zM5 9.5a2.5 2.5 0 0 0 0 5h14a2.5 2.5 0 0 0 0-5zM5 10.75h7a1.25 1.25 0 0 1 0 2.5H5a1.25 1.25 0 0 1 0-2.5z";

export const CHOICE_ICONS: Record<string, string> = {
    alignLeft: mdiFormatAlignLeft,
    alignCenter: mdiFormatAlignCenter,
    alignRight: mdiFormatAlignRight,
    next: mdiSkipNext,
    previous: mdiSkipPrevious,
    shuffle: mdiShuffle,
    repeat: mdiRepeat,
    crossfade: mdiTransition,
    dontStop: mdiAllInclusive,
    volumeUp: mdiVolumePlus,
    volumeDown: mdiVolumeMinus,
    volumeOff: mdiVolumeOff,
    volumeMedium: mdiVolumeMedium,
    trackInfo: mdiCardTextOutline,
    eq: mdiEqualizer,
    gaugeRing: mdiChartDonut,
    gaugePie: mdiCircleSlice3,
    gaugeOpen: GAUGE_OPEN,
    gaugeBar: GAUGE_BAR,
};
