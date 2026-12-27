// Preview the property inspectors in a normal browser, without Stream Deck.
// Serves the plugin's ui/ folder and fakes the Stream Deck socket and the plugin's answers.
//
//   npm run pi:preview  → http://localhost:5299/volume-dial.html?lang=de
//   ?lang=en|de|es · ?window (the settings window) · ?click=<css selector> (e.g. open a dropdown)
//   · ?settings=<json> (added to the action's settings) · ?others (other plugins' players on deckbus) · ?effect=<id> (the Panorama row's effect, e.g. image)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { WebSocketServer } from "ws";

const HTTP_PORT = Number(process.env.PORT ?? 5299);
const WS_PORT = HTTP_PORT + 1;
const UUID = "de.boriskemper.sonos-controller";
const UI = path.resolve(`${UUID}.sdPlugin/ui`);
const { listEffects } = await import("@rocklobster42195/streamdeck-kit");

/** Invented answers for the lists the PI asks the plugin for (<pi-select source="…">). */
const rooms = ["Living Room", "Kitchen", "Office", "Bedroom", "Terrace"];
const favorites = [["Evening Jazz", "#b24592", "#f15f79"], ["Morning Coffee", "#43a047", "#a8ff78"], ["Harbor FM", "#0072ff", "#00c6ff"], ["Road Trip", "#f12711", "#f5af19"], ["Deep Focus", "#2c3e50", "#cfdef3"], ["Sunday Vinyl", "#4a00e0", "#e0c3fc"], ["Rainy Afternoon in the Old Harbour District", "#185a9d", "#43cea2"], ["Kitchen Radio", "#8d6e63", "#ffcc80"], ["Late Night", "#1a0b2e", "#8e2de2"], ["Workout", "#d32f2f", "#ffeb3b"]];
const optionLists = {
    // The universal keys' player list (the plugin's playerItems)
    players: () => [
        { label: "kit.player_active", value: "active" },
        { label: "kit.player_active_all", value: "active:all" },
        { label: "▶ Living Room", value: "device:RINCON_1", sub: "Sonos" },
        { label: "Kitchen", value: "device:RINCON_4", sub: "Living Room + 2" },
        { label: "Office", value: "device:RINCON_2", sub: "Sonos" },
        { label: "Spotify", value: "app:spotify", sub: "SA-C" },
    ],
    "sonos-devices": () => rooms.map((name, i) => ({ value: `192.0.2.${10 + i}`, label: name })),
    "sonos-favorites": () => favorites.map(([Title, a, b], i) => ({ value: JSON.stringify({ Title, TrackUri: `demo:${i}` }), label: Title, image: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="${a}"/><circle cx="50" cy="24" r="16" fill="${b}"/></svg>`)}` })),
    "sonos-groups": () => [{ value: "192.0.2.10", label: "Living Room + 2" }, { value: "192.0.2.13", label: "Bedroom" }],
};

const wss = new WebSocketServer({ port: WS_PORT });
let others = false;
// The Panorama row the faked plugin keeps: choosing an effect or changing a setting in the PI changes it
const row = { effect: "particles", settings: {} };
wss.on("connection", (ws) => {
    let sendRow;
    const reply = (msg) => ws.send(JSON.stringify(msg));
    ws.on("message", (raw) => {
        const msg = JSON.parse(String(raw));
        switch (msg.event) {
            case "getGlobalSettings":
                reply({ event: "didReceiveGlobalSettings", payload: { settings: {} } });
                break;
            case "setSettings":
                console.log("setSettings", msg.payload);
                break;
            case "setGlobalSettings":
                console.log("setGlobalSettings", msg.payload);
                break;
            case "sendToPlugin":
                if (msg.payload?.event === "pi-ready") {
                    reply({ event: "sendToPropertyInspector", payload: { event: "effects", effects: listEffects() } });
                    // An invented row for the Panorama section (the plugin's PanoramaRows sends this)
                    const dials = [
                        { column: 0, plugin: "SO-C", label: "Queue", member: true, self: false },
                        { column: 1, plugin: "SO-C", label: "Living Room", member: true, self: true },
                        { column: 2, plugin: "MA-C", label: "Kitchen", member: false, self: false },
                        { column: 3, plugin: "SO-C", label: "Panorama", member: true, self: false },
                    ];
                    sendRow = () => reply({ event: "sendToPropertyInspector", payload: { event: "panorama-row", device: "dev", effect: row.effect, settings: row.settings, effects: listEffects(), dials, color: "cover", covers: [] } });
                    sendRow();
                    // ?others: other plugins' players are on deckbus (the transport keys then say "Device")
                    reply({ event: "sendToPropertyInspector", payload: { event: "soc-other-players", any: others } });
                    // The speakers for "When a call starts on this computer" (the kit's CallReaction sends this)
                    reply({ event: "sendToPropertyInspector", payload: { event: "kit-call-players", available: true, players: [{ player: "RINCON_1", name: "Living Room + 2", mode: "pause" }, { player: "RINCON_2", name: "Office", mode: "duck" }, { player: "RINCON_3", name: "Bedroom" }] } });
                } else if (msg.payload?.event === "panorama-set") {
                    // The plugin's setRow: a new effect starts from its own settings, the same one keeps its tuning
                    const p = msg.payload;
                    if (typeof p.effect === "string" && p.effect !== row.effect) Object.assign(row, { effect: p.effect, settings: { ...(p.settings ?? {}) } });
                    else row.settings = { ...row.settings, ...(p.settings ?? {}) };
                    sendRow?.();
                } else if (msg.payload?.event === "options") {
                    const { requestId, source, params } = msg.payload;
                    const items = optionLists[source]?.(params ?? {}) ?? [];
                    reply({ event: "sendToPropertyInspector", payload: { event: "options-result", requestId, source, items } });
                } else console.log("sendToPlugin", msg.payload);
                break;
            case "openUrl":
                console.log("openUrl", msg.payload.url);
                break;
        }
    });
});

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };

http.createServer((req, res) => {
    const u = new URL(req.url, `http://localhost:${HTTP_PORT}`);
    const file = path.join(UI, decodeURIComponent(u.pathname === "/" ? "/volume-dial.html" : u.pathname));
    if (!file.startsWith(UI) || !fs.existsSync(file)) {
        res.writeHead(404).end("not found");
        return;
    }
    let body = fs.readFileSync(file);
    if (file.endsWith(".html")) {
        const lang = u.searchParams.get("lang") ?? "de";
        const action = path.basename(file, ".html");
        const info = { application: { language: lang, platform: "windows", version: "7.0" }, plugin: { uuid: UUID, version: "0.5.0" } };
        const actionInfo = { action: `${UUID}.${action}`, context: "ctx", device: "dev", payload: { settings: u.searchParams.has("unset") ? {} : { deviceIp: "192.0.2.10", ...JSON.parse(u.searchParams.get("settings") ?? "{}") } } };
        const click = u.searchParams.get("click");
        others = u.searchParams.has("others");
        if (u.searchParams.get("effect")) row.effect = u.searchParams.get("effect");
        const boot = `<script>window.addEventListener("load",()=>{connectElgatoStreamDeckSocket(${WS_PORT},"pi","registerPropertyInspector",${JSON.stringify(JSON.stringify(info))},${JSON.stringify(JSON.stringify(actionInfo))});${click ? `let n=0;const tryClick=()=>{const el=!document.body.hidden&&document.querySelector(${JSON.stringify(click)});if(el)el.click();else if(n++<50)setTimeout(tryClick,100);};tryClick();` : ""}});</script><style>body{width:360px}</style>`;
        body = Buffer.from(String(body).replace("</body>", `${boot}</body>`));
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(body);
}).listen(HTTP_PORT, () => console.log(`PI preview: http://localhost:${HTTP_PORT}/volume-dial.html?lang=de`));
