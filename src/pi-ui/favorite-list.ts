// <soc-favorite-list [optional]>: which favorites a key or dial offers. The chosen ones are on top in
// the user's order, with arrows to move them; the others follow with their switches off. Stored in
// `favorites`; the first one also in `favorite`, which older versions of the plugin read. `optional`: without a
// choice all favorites are offered (the dial).
import { escapeHtml, nextRequestId, sd, t } from "@rocklobster42195/streamdeck-kit/pi";
import { chosenFavorites, findFavorite, type FavoriteChoiceSettings } from "../sonos/favorite-choice";
import type { SonosFavorite } from "../sonos/SonosTypes";

type Item = { value: string; label: string; image?: string };
type Row = Item & { gone?: boolean };

/** From this many favorites on, there is a search field. */
const SEARCH_FROM = 9;

export class SocFavoriteList extends HTMLElement {
    private items: Item[] | undefined;
    private live: SonosFavorite[] = [];
    private requestId = 0;
    private query = "";
    private offs: (() => void)[] = [];

    connectedCallback(): void {
        this.innerHTML = `
            <div class="pi-hint soc-fav-hint"></div>
            <div class="pi-row soc-fav-find" hidden><input class="pi-input" type="search" placeholder="${escapeHtml(t("pi.favorites_search"))}"/></div>
            <div class="soc-fav-rows"></div>`;
        const search = this.querySelector<HTMLInputElement>("input")!;
        search.addEventListener("input", () => {
            this.query = search.value;
            this.render();
        });
        this.querySelector(".soc-fav-rows")!.addEventListener("click", (e) => {
            const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-do]");
            if (button) this.act(button.dataset.do!, Number(button.closest<HTMLElement>("[data-i]")!.dataset.i));
        });
        this.offs.push(
            sd.onMessage((msg: { event?: string; requestId?: number; items?: Item[] }) => {
                if (msg?.event !== "options-result" || msg.requestId !== this.requestId || !Array.isArray(msg.items)) return;
                this.items = msg.items;
                this.live = msg.items.map((i) => JSON.parse(i.value) as SonosFavorite);
                this.render();
            }),
            sd.onSettings(() => this.render()),
        );
        this.requestId = nextRequestId();
        sd.sendToPlugin({ event: "options", requestId: this.requestId, source: "sonos-favorites", params: {} });
        this.render();
    }

    disconnectedCallback(): void {
        for (const off of this.offs) off();
        this.offs = [];
    }

    /** The chosen favorites, as Sonos lists them now where it does. */
    private chosen(): Row[] {
        return chosenFavorites(sd.settings as FavoriteChoiceSettings).map((fav) => {
            const at = findFavorite(this.live, fav);
            return at >= 0 ? this.items![at] : { value: JSON.stringify(fav), label: fav.Title, gone: this.items !== undefined };
        });
    }

    private others(chosen: Row[]): Row[] {
        return (this.items ?? []).filter((i) => !chosen.some((c) => c.value === i.value));
    }

    private save(rows: Row[]): void {
        const values = rows.map((r) => r.value);
        sd.setSettings(this.hasAttribute("optional") ? { favorites: values } : { favorites: values, favorite: values[0] ?? "" });
        this.render();
    }

    private act(what: string, i: number): void {
        const rows = this.chosen();
        if (what === "add") {
            const item = this.others(rows)[i];
            if (item) this.save([...rows, item]);
        } else if (what === "remove") this.save(rows.filter((_, at) => at !== i));
        else {
            const to = what === "up" ? i - 1 : i + 1;
            if (!rows[i] || !rows[to]) return;
            [rows[i], rows[to]] = [rows[to], rows[i]];
            this.save(rows);
        }
    }

    private render(): void {
        const chosen = this.chosen();
        const others = this.others(chosen);
        const optional = this.hasAttribute("optional");
        this.querySelector(".soc-fav-hint")!.textContent = t(chosen.length > 1 && !optional ? "pi.favorites_browse_hint" : optional ? "pi.favorites_all_hint" : "pi.favorites_hint");
        this.querySelector<HTMLElement>(".soc-fav-find")!.hidden = chosen.length + others.length < SEARCH_FROM;
        const q = this.query.trim().toLowerCase();
        const picture = (r: Row) => (r.image ? `<img class="soc-fav-cover" src="${escapeHtml(r.image)}" alt=""/>` : `<span class="soc-fav-cover"></span>`);
        const row = (r: Row, i: number, on: boolean) => `
            <div class="pi-row soc-fav-row" data-i="${i}">
                ${picture(r)}
                <div class="pi-row-text"><span class="pi-label">${escapeHtml(r.label)}</span>${r.gone ? `<span class="pi-hint">${escapeHtml(t("pi.favorite_gone"))}</span>` : ""}</div>
                ${on && chosen.length > 1 ? `<button type="button" class="pi-icon-button" data-do="up" title="${escapeHtml(t("kit.state_up"))}" ${i === 0 ? "disabled" : ""}>↑</button><button type="button" class="pi-icon-button" data-do="down" title="${escapeHtml(t("kit.state_down"))}" ${i === chosen.length - 1 ? "disabled" : ""}>↓</button>` : ""}
                <button type="button" class="pi-switch" data-do="${on ? "remove" : "add"}" aria-pressed="${on}" aria-label="${escapeHtml(r.label)}"><span class="pi-switch-knob"></span></button>
            </div>`;
        const found = others.map((r, i) => ({ r, i })).filter(({ r }) => !q || r.label.toLowerCase().includes(q));
        const list = this.querySelector<HTMLElement>(".soc-fav-rows")!;
        const scrolled = list.querySelector(".soc-fav-others")?.scrollTop ?? 0;
        list.innerHTML =
            chosen.map((r, i) => row(r, i, true)).join("") +
            (found.length ? `<div class="soc-fav-others">${found.map(({ r, i }) => row(r, i, false)).join("")}</div>` : "") +
            (this.items && !this.items.length && !chosen.length ? `<div class="pi-row"><span class="pi-hint">${escapeHtml(t("pi.favorites_none"))}</span></div>` : "");
        const box = list.querySelector(".soc-fav-others");
        if (box) box.scrollTop = scrolled;
    }
}
