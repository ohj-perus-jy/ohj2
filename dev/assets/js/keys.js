/* Näppäimistökäyttö kapealla näytöllä ja yhden näppäimen oikoteiden esto.
 *
 * Kapea näkymä ei ole vain puhelin: 200 %:n suurennus 1440 px:n näytöllä on
 * 720 px. Teeman sisällysluettelonappi on <label>-elementti piilotetulle
 * valintaruudulle (#__toc), eikä sarkain vie siihen (WCAG 2.1.1). Tässä siitä
 * tehdään painike: sarkainpysäkki, rooli, tila ja Enter sekä välilyönti.
 * Napilla ei ole tekstiä, joten se saa nimen (4.1.2). Sama koskee valikon
 * osien nuolia kaikilla leveyksillä. Valikkonapin ja hakukuvakkeen teema
 * vaihtaa itse <button>-elementeiksi (Zensical 0.1.7).
 *
 * Suljettuna valikkolaatikko on ruudun vasemmalla puolella ja
 * sisällysluettelopaneeli läpinäkyvä, mutta niiden linkit olisivat yhä
 * sarkainjärjestyksessä (2.4.3, 2.4.7). Suljettu paneeli merkitään
 * inert-attribuutilla, joka poistaa sen myös ruudunlukijalta; teeman
 * liukuanimaatio jää ennalleen. Valikkolaatikon merkitsee teema, ja
 * sisällysluettelopaneelin tämä skripti. Työpöydällä valikko on kisko ja
 * sisällysluettelo sivupalkki, joten siellä attribuuttia ei ole.
 *
 * Tila luetaan valintaruudun change-tapahtumasta. Teema ja toc.js poistavat
 * sisällysluettelon rastin myös suoraan (checked = false), mistä tapahtumaa
 * ei tule, joten tila luetaan lisäksi jokaisen napsautuksen jälkeen. Ilman
 * skriptiä kaikki toimii kuten ennen. */

(() => {
  "use strict";

  /* wide: leveys, josta alkaen paneeli ei ole avattava vaan aina näkyvissä
   * (teema). Paneeli on sivulla heti nappinsa perässä, joten kohdistus jää
   * avattaessa nappiin. */
  const TOGGLES = [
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

  for (const { label: selector, name, panel: panelSelector, wide } of TOGGLES) {
    const label = document.querySelector(selector);
    const input = label && document.getElementById(label.htmlFor);
    if (!input) continue;
    const panel = document.querySelector(panelSelector);
    const desktop = matchMedia(wide);

    label.tabIndex = 0;
    label.setAttribute("role", "button");
    label.setAttribute("aria-label", name);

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

    pressable(label, () => (panel ? set(!input.checked) : label.click()));
  }

  /* Valikkolaatikon nappi on teeman <button> (Zensical 0.1.7), joka hoitaa
   * roolin, tilan (aria-expanded), Escin ja inert-attribuutin. Teeman inert
   * olettaa laatikon 1220 px:iin asti, mutta kisko alkaa 1180 px:stä
   * (layout.css), joten kiskon leveydellä attribuutti poistetaan aina, kun
   * teema asettaa sen. Näppäimistöllä avattaessa (click, jonka detail on 0)
   * kohdistus siirtyy laatikkoon, koska laatikko on sivulla vasta yläpalkin
   * muiden nappien jälkeen. Ajastin, jotta teeman oma käsittelijä ehtii
   * avata laatikon ensin. */
  const drawerButton = document.querySelector(".md-header__button[data-md-component=drawer]");
  const drawerInput = document.getElementById("__drawer");
  const drawer = document.querySelector(".md-sidebar--primary");
  if (drawerButton && drawerInput && drawer) {
    const rail = matchMedia("(min-width: 73.75em)");
    const sync = () => {
      const inert = !rail.matches && !drawerInput.checked;
      if (drawer.inert !== inert) drawer.inert = inert;
    };
    new MutationObserver(sync).observe(drawer, { attributeFilter: ["inert"] });
    rail.addEventListener("change", sync);
    sync();
    drawerButton.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      setTimeout(() => {
        if (drawerInput.checked) drawer.querySelector("a[href]")?.focus();
      });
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

  /* Esc sulkee avoimen sisällysluettelopaneelin (valikkolaatikon teema).
   * Kohdistus palaa nappiin, jos se oli suljettavassa; muuten se jäisi
   * piiloon menevään linkkiin. */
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
