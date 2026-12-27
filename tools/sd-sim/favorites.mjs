// The Play Favorite key with one and with several favorites, and the Favorites dial with a choice,
// against the stand-in Sonos system: nothing plays anywhere.
//   node tools/sd-sim/favorites.mjs [outDir]
import path from "node:path";
import { mdiMusicNoteOff } from "@mdi/js";
import { startFakeSonos } from "./fake-sonos.mjs";
import { startSim } from "./sim.mjs";

process.env.SONOS_LISTENER_PORT ??= "6352";
const out = path.resolve(process.argv[2] ?? "sim-out");
const LIVING = "127.0.0.2";
const NAMES = [["Evening Jazz", "dusk", 0], ["Harbor FM", "harbor", 2], ["Deep Focus", "frost", 4]];
const fav = ([Title, cover, i], uri = `x-rincon-cpcontainer:1006206cdemo${i}`) => JSON.stringify({ Title, AlbumArtUri: `http://127.0.0.2:1400/getaa?s=1&u=demo-${cover}`, TrackUri: uri });
const favorites = NAMES.map((n) => fav(n, n[0] === "Harbor FM" ? "x-old-address" : undefined));

let failed = 0;
const check = (name, ok, detail = "") => {
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
};

const sonos = await startFakeSonos();
const sim = await startSim({ language: "en", globalSettings: { lastKnownDeviceIp: sonos.seedIp, householdId: sonos.household } });
const svg = (ctx) => {
    const uri = sim.state.slots.get(ctx).image ?? "";
    return uri.startsWith("data:image/svg") ? Buffer.from(uri.split(",")[1], "base64").toString() : uri;
};
const browsing = (ctx) => svg(ctx).includes('stroke-width="5"');
const played = () => sonos.commands.filter((c) => ["AddURIToQueue", "SetAVTransportURI"].includes(c.action)).map((c) => c.body);
const since = async (ms, run) => {
    sonos.commands.length = 0;
    await run();
    await sim.sleep(ms);
    return played();
};
const hold = async (ctx) => {
    sim.keyDown(ctx);
    await sim.sleep(700);
    sim.keyUp(ctx);
};

try {
    const several = sim.add("play-favorite-key", { deviceIp: LIVING, favorites, favorite: favorites[0] }, { column: 0 });
    const one = sim.add("play-favorite-key", { deviceIp: LIVING, favorite: favorites[0] }, { column: 1 });
    const oneInList = sim.add("play-favorite-key", { deviceIp: LIVING, favorites: [favorites[2]], favorite: favorites[2] }, { column: 2 });
    const titled = sim.add("play-favorite-key", { deviceIp: LIVING, favorites, favorite: favorites[0], showTitle: true }, { column: 3 });
    const dial = sim.add("favorites-dial", { deviceIp: LIVING, favorites: [favorites[2], favorites[0]], panoramaMember: false, browseTimeout: 10 }, { column: 0, controller: "Encoder" });
    const dialAll = sim.add("favorites-dial", { deviceIp: LIVING, panoramaMember: false, browseTimeout: 10 }, { column: 1, controller: "Encoder" });
    const dots = (ctx) => (svg(ctx).match(/<circle/g) ?? []).length;
    await sim.waitFor(() => svg(several).includes("<image") && svg(one), 15000, "the covers");
    await sim.sleep(1000);

    check("several favorites: the first one's cover with three dots", dots(several) === 3 && !browsing(several));
    check("one favorite: its cover alone, as before", !svg(one).includes("<circle") && !browsing(one));
    await sim.snapshot(out, "1-rest");

    let sent = await since(700, () => sim.press(one));
    check("one favorite: a short press plays it", sent.some((b) => b.includes("demo0")), JSON.stringify(sent));
    sent = await since(700, () => sim.press(oneInList));
    check("a list with one favorite: the same", sent.some((b) => b.includes("demo4")), JSON.stringify(sent));

    sent = await since(300, () => sim.press(several));
    check("several: a short press only shows the next one", !sent.length && browsing(several) && svg(several).includes("Harbor FM"), JSON.stringify(sent));
    await sim.snapshot(out, "2-browse");
    await since(200, () => sim.press(several));
    check("the next press the one after it", svg(several).includes("Deep Focus"));
    await since(200, () => sim.press(several));
    check("then the first again", svg(several).includes("Evening Jazz"));
    await since(200, () => sim.press(several));
    sonos.commands.length = 0;
    sim.keyDown(several);
    await sim.sleep(350);
    check("held: the frame fills, nothing plays yet", svg(several).includes("stroke-dasharray") && !played().length);
    await sim.snapshot(out, "3-hold");
    await sim.sleep(400);
    sim.keyUp(several);
    await sim.sleep(700);
    check("held long enough: plays the one shown, with its present address", played().some((b) => b.includes("demo2")) && !played().some((b) => b.includes("x-old-address")), JSON.stringify(played()));
    check("and rests on it, although the speaker still reports the music before", !browsing(several) && /cx="72"[^>]*r="5"/.test(svg(several)), svg(several).slice(-600));
    sim.press(one);
    await sim.waitFor(() => svg(one).includes("<polyline"), 3000, "the check mark").catch(() => {});
    await sim.sleep(250);
    check("the check mark is the family's own, over the cover", svg(one).includes("<polyline") && svg(one).includes("<image") && [...sim.state.slots.values()].every((s) => !s.oks && !s.alerts));
    await sim.snapshot(out, "5-check");
    await sim.sleep(900);
    check("then the cover is back", !svg(one).includes("<polyline") && svg(one).startsWith("data:image/png"), svg(one).slice(0, 80));

    sent = await since(700, () => hold(several));
    check("holding at rest plays the one shown", sent.some((b) => b.includes("demo2")), JSON.stringify(sent));

    sent = await since(700, () => sim.pressInMulti(several));
    check("in a multi action the first one plays at once", sent.some((b) => b.includes("demo0")) && !browsing(several), JSON.stringify(sent));

    await since(200, () => sim.press(titled));
    check("a key with the scrolling title browses too", browsing(titled));
    await sim.sleep(5300);
    check("without a press the title is back after 5 s", !browsing(titled) && svg(titled).includes('width="72"'), svg(titled).slice(0, 120));

    for (const a of ["AddURIToQueue", "SetAVTransportURI", "Play", "Next"]) sonos.failing.add(a);
    const nextKey = sim.add("playback-control-key", { deviceIp: LIVING, command: "next" }, { column: 0, row: 1 });
    await sim.sleep(1500);
    sim.press(one);
    sim.press(titled);
    await sim.sleep(100);
    sim.keyDown(titled);
    sim.press(nextKey);
    await sim.sleep(700);
    sim.keyUp(titled);
    await sim.waitFor(() => svg(one).includes("#e30018") || svg(one).includes("#E30018"), 5000, "the alert").catch(() => {});
    await sim.sleep(500);
    check("a favorite that can't be played: a red disc with the note struck through", svg(one).includes(mdiMusicNoteOff) && svg(one).includes("<image"), svg(one).slice(0, 300));
    await sim.snapshot(out, "6-alert");
    await sim.sleep(1500);
    check("then it is the small badge in the corner of the cover", svg(one).includes("scale(0.2692)") && svg(one).includes('fill="#ff6b6b"') && !svg(one).includes("opacity"));
    const before = svg(titled);
    await sim.sleep(300);
    check("where the title scrolls on under it", before !== svg(titled) && svg(titled).includes("scale(0.2692)"));
    check("the shared keys show it too, without the yellow triangle", svg(nextKey).includes('fill="#000000"') && [...sim.state.slots.values()].every((s) => !s.alerts), JSON.stringify([...sim.state.slots.values()].map((s) => s.alerts)));
    await sim.snapshot(out, "7-corner");
    await sim.sleep(4500);
    check("after 5 s it is gone", svg(one).startsWith("data:image/png"));
    sonos.failing.clear();

    const strip = (ctx) => Buffer.from(String(sim.state.slots.get(ctx).feedback["full-canvas"] ?? "").split(",")[1] ?? "", "base64").toString();
    sim.rotate(dial, 1);
    sim.rotate(dialAll, 1);
    await sim.sleep(800);
    check("the dial lists only the chosen favorites, in their order", strip(dial).includes("Deep Focus") && strip(dial).includes("Evening Jazz") && !strip(dial).includes("Morning Coffee"));
    check("without a choice all of them", strip(dialAll).includes("Morning Coffee"));
    await sim.snapshot(out, "4-dials");
    sent = await since(700, () => {
        sim.rotate(dial, 1);
        return sim.sleep(500).then(() => sim.dialPress(dial));
    });
    check("and plays from that list", sent.some((b) => b.includes("demo0")), JSON.stringify(sent));

    const answer = new Promise((done) => sim.onPiMessage((m) => m?.event === "options-result" && done(m.items)));
    sim.piOpen(several);
    sim.piSend(several, { event: "options", requestId: 7, source: "sonos-favorites", params: {} });
    const items = await Promise.race([answer, sim.sleep(3000)]);
    check("the settings get every favorite with its cover", items?.length === 6 && items.every((i) => i.image?.startsWith("data:image/")), JSON.stringify(items)?.slice(0, 200));

    // The background of all keys, from the global settings: the keys on the deck follow at once
    const ground = (id) => /<rect width="(144|72)" height="\1" fill="(#101010|#000000|black)"/.test(svg(id));
    for (const a of ["AddURIToQueue", "SetAVTransportURI", "Play", "Next"]) sonos.failing.delete(a);
    await sim.sleep(4500);
    check("black by default", ground(nextKey) && !svg(nextKey).includes("key-shadow"));
    const cover = svg(one);
    sim.setGlobalSettings({ ...sim.state.globalSettings, keyBackground: "transparent" });
    await sim.sleep(300);
    check("transparent: no ground, a shadow under the symbol", !ground(nextKey) && svg(nextKey).includes("key-shadow"), svg(nextKey).slice(0, 200));
    check("a key filled by its cover stays as it is", svg(one) === cover);
    await sim.snapshot(out, "7-transparent");
    sim.setGlobalSettings({ ...sim.state.globalSettings, keyBackground: "black" });
    await sim.sleep(300);
    check("and black again", ground(nextKey));
} finally {
    await sim.stop();
    await sonos.stop();
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
