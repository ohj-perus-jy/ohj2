/* Näppäimistökäyttö kapealla näytöllä ja yhden näppäimen oikoteiden esto.
 *
 * Kapea näkymä ei ole vain puhelin: 200 %:n suurennus 1440 px:n näytöllä on
 * 720 px. Teeman valikkonappi, hakukuvake ja sisällysluettelonappi ovat
 * <label>-elementtejä piilotetuille valintaruuduille (#__drawer, #__search,
 * #__toc), eikä sarkain vie niihin (WCAG 2.1.1). Tässä niistä tehdään
 * painikkeita: sarkainpysäkki, rooli, tila ja Enter sekä välilyönti.
 * Sisällysluettelonapilla ei ole tekstiä, joten se saa nimen (4.1.2). Sama
 * koskee valikon osien nuolia kaikilla leveyksillä.
 *
 * Suljettuna valikkolaatikko on ruudun vasemmalla puolella ja
 * sisällysluettelopaneeli läpinäkyvä, mutta niiden linkit ovat yhä
 * sarkainjärjestyksessä (2.4.3, 2.4.7). Suljettu paneeli merkitään
 * inert-attribuutilla, joka poistaa sen myös ruudunlukijalta; teeman
 * liukuanimaatio jää ennalleen. Työpöydällä valikko on kisko ja
 * sisällysluettelo sivupalkki, joten siellä attribuuttia ei ole.
 *
 * Tila luetaan valintaruudun change-tapahtumasta. Teema ja toc.js poistavat
 * sisällysluettelon rastin myös suoraan (checked = false), mistä tapahtumaa
 * ei tule, joten tila luetaan lisäksi jokaisen napsautuksen jälkeen. Ilman
 * skriptiä kaikki toimii kuten ennen. */

(() => {
  "use strict";

  /* wide: leveys, josta alkaen paneeli ei ole avattava vaan aina näkyvissä
   * (kisko: layout.css ja rail.js; sisällysluettelo: teema). enter: kohdistus
   * siirtyy avattaessa paneeliin, koska laatikko on sivulla vasta yläpalkin
   * muiden nappien jälkeen. Sisällysluettelopaneeli on heti nappinsa perässä. */
  const TOGGLES = [
    { label: "label.md-header__button[for=__drawer]",
      panel: ".md-sidebar--primary", wide: "(min-width: 73.75em)", enter: true },
    { label: "label.md-header__button[for=__search]" },
    { label: "label.md-sidebar-button[for=__toc]", name: "Sisällysluettelo",
      panel: ".md-sidebar--secondary .md-sidebar__inner", wide: "(min-width: 60em)" },
  ];

  const open = [];
  const syncs = [];

  /* Enter ja välilyönti painavat labelia kuten painiketta. Teema napsauttaa
   * itse kohdistettua labelia Enteristä (window, keydown): tapahtuma
   * pysäytetään tähän, jottei rasti vaihdu kahdesti. */
  const pressable = (label, press) => {
    label.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      press();
    });
  };

  for (const { label: selector, name, panel: panelSelector, wide, enter } of TOGGLES) {
    const label = document.querySelector(selector);
    const input = label && document.getElementById(label.htmlFor);
    if (!input) continue;
    const panel = panelSelector ? document.querySelector(panelSelector) : null;
    const desktop = wide ? matchMedia(wide) : null;

    label.tabIndex = 0;
    label.setAttribute("role", "button");
    if (name) label.setAttribute("aria-label", name);

    const set = (on) => {
      if (input.checked !== on) input.click();
    };

    if (panel) {
      const sync = () => {
        label.setAttribute("aria-expanded", String(input.checked));
        panel.inert = !desktop.matches && !input.checked;
      };
      input.addEventListener("change", sync);
      desktop.addEventListener("change", sync);
      sync();
      syncs.push(sync);
      open.push({ label, input, panel, set });
    }

    pressable(label, () => {
      if (!panel) {
        label.click();
        return;
      }
      set(!input.checked);
      if (enter && input.checked) panel.querySelector("a[href]")?.focus();
    });
  }

  /* Valikon osan nuoli, joka avaa ja sulkee alasivut: teemassa <label>, joka
   * on jo sarkainpysäkki mutta jolla ei ole roolia, tilaa eikä (kun osan
   * nimi on linkki nuolen vieressä) nimeä. */
  for (const label of document.querySelectorAll(".md-nav--primary label.md-nav__link[for^='__nav_']")) {
    const input = document.getElementById(label.htmlFor);
    if (!input || label.tabIndex < 0) continue;
    const title = label.parentElement.querySelector("a.md-nav__link")?.textContent;
    label.setAttribute("role", "button");
    if (!label.textContent.trim() && title) {
      label.setAttribute("aria-label", `Alasivut: ${title.trim().replace(/\s+/g, " ")}`);
    }
    const sync = () => label.setAttribute("aria-expanded", String(input.checked));
    input.addEventListener("change", sync);
    sync();
    syncs.push(sync);
    pressable(label, () => label.click());
  }

  /* Kaappausvaiheessa, jotta napsautus nähdään, vaikka sen käsittelijä
   * pysäyttäisi sen; ajastin, jotta muut käsittelijät ehtivät ensin. */
  addEventListener("click", () => {
    setTimeout(() => syncs.forEach((sync) => sync()));
  }, true);

  /* Esc sulkee avoimen laatikon tai paneelin. Kohdistus palaa nappiin, jos se
   * oli suljettavassa; muuten se jäisi piiloon menevään linkkiin. */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    for (const { label, input, panel, set } of open) {
      if (!input.checked || !label.getClientRects().length) continue;
      const inside = panel.contains(document.activeElement) || document.activeElement === label;
      set(false);
      if (inside) label.focus();
    }
  });

  /* Yhden näppäimen oikotiet (WCAG 2.1.4): teeman n, p, pilkku ja piste
   * vaihtavat sivua ja / avaa haun, rail.js:n b piilottaa valikon. Ne voi
   * kytkeä pois kirjasinvalikosta (fontmenu.js asettaa html-elementin
   * attribuutin data-jyu-keys="off"). Teema kuuntelee windowia ja rail.js
   * documenttia, joten näppäily pysäytetään juurielementissä, ennen niitä.
   * Oletustoimintoa ei estetä: kirjoittaminen kenttiin ja selaimen omat
   * näppäimet toimivat. Muunnosnäppäimelliset yhdistelmät (Ctrl+K) jäävät. */
  const SINGLE = new Set(["b", "n", "p", ",", ".", "/"]);
  const root = document.documentElement;
  root.addEventListener("keydown", (event) => {
    if (root.getAttribute("data-jyu-keys") !== "off") return;
    if (!SINGLE.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.stopPropagation();
  });
})();
