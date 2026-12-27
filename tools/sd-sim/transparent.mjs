// The Volume and Group Volume dials with a transparent background, on their own and in a Panorama,
// against the stand-in Sonos system: nothing plays anywhere. Writes <outDir>/transparent/svg/.
//   node tools/sd-sim/transparent.mjs [outDir]
import fs from "node:fs";
import path from "node:path";
import { startFakeSonos } from "./fake-sonos.mjs";
import { startSim } from "./sim.mjs";

process.env.SONOS_LISTENER_PORT ??= "6353";
process.env.DECKBUS_NAMESPACE = `deckbus-sim-${process.pid}`; // away from the real deck's plugins
const out = path.resolve(process.argv[2] ?? "sim-out", "transparent", "svg");
const LIVING = "127.0.0.2";
const results = [];
const check = (name, ok, detail = "") => {
    results.push(ok);
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const sonos = await startFakeSonos();
const sim = await startSim({ language: "de", globalSettings: { lastKnownDeviceIp: sonos.seedIp, householdId: sonos.household } });
try {
    const ids = {};
    const volume = { deviceIp: LIVING, stripBackground: "transparent" };
    const add = (name, action, settings, column) => (ids[name] = sim.add(action, settings, { column, controller: "Encoder" }));
    add("volume", "volume-dial", { ...volume, panoramaMember: false }, 0);
    add("group", "group-volume-dial", { groupIp: LIVING, stripBackground: "transparent", panoramaMember: false }, 1);
    add("unset", "group-volume-dial", { stripBackground: "transparent", panoramaMember: false }, 2);
    add("black", "group-volume-dial", { groupIp: LIVING, panoramaMember: false }, 3);
    await sim.sleep(5000);
    const strip = (n) => Buffer.from(String(sim.state.slots.get(ids[n]).feedback["full-canvas"]).split(",")[1], "base64").toString();
    const dark = (n) => /<rect width="200" height="100" fill="#[0-9a-f]+"\/>/.test(strip(n));
    const shadow = (n) => strip(n).includes("strip-shadow");
    const list = (names) => names.map((n) => `${n}: ground ${dark(n)}, shadow ${shadow(n)}`).join("; ");
    const save = (prefix) => {
        fs.mkdirSync(out, { recursive: true });
        for (const n of Object.keys(ids)) fs.writeFileSync(path.join(out, `dial-${prefix}-${n}.svg`), strip(n));
    };
    const open = ["volume", "group", "unset"];
    check("transparent: no ground, a soft shadow", open.every((n) => !dark(n) && shadow(n)), list(open));
    check("black stays black, without a shadow", dark("black") && !shadow("black"), list(["black"]));
    save("alone");
    for (const [n, s] of [["volume", volume], ["group", { groupIp: LIVING, stripBackground: "transparent" }], ["black", { groupIp: LIVING }]]) {
        sim.setSettings(ids[n], { ...s, panorama: { effect: "particles", settings: {}, stamp: Date.now() }, panoramaMember: true });
    }
    await sim.sleep(2000);
    const effect = (n) => strip(n).includes("clip-path");
    check("in a Panorama the effect runs over the open background, the text keeps its boxes", ["volume", "group"].every((n) => effect(n) && !dark(n) && !shadow(n)), `${list(["volume", "group"])}; effect ${effect("volume")}, ${effect("group")}`);
    check("a black dial keeps its ground there", effect("black") && dark("black"), list(["black"]));
    save("panorama");
} catch (e) {
    check(String(e?.stack ?? e), false);
} finally {
    await sim.stop();
    await sonos.stop?.();
}
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
