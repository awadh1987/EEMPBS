/* Exact 1-to-1 content-matched editorial photography overrides for Linden & Moro. */
(function () {
  var BASE = (typeof ASSET_BASE !== 'undefined' ? ASSET_BASE : 'https://www.gstatic.com/aistudio/starter-apps/assets/brand-studio-template/');
  var EXACT = {
    /* 1. Palazzo Brera (Deep — 6 unique plates) */
    "palazzo-brera-hero": BASE + "fennimore-hotel-hero.jpg",
    "palazzo-brera-banner": BASE + "fennimore-hotel-banner.jpg",
    "palazzo-brera-a": BASE + "fennimore-hotel-a.jpg",
    "palazzo-brera-cs1": BASE + "fennimore-hotel-cs1.jpg",
    "palazzo-brera-b": BASE + "fennimore-hotel-b.jpg",
    "palazzo-brera-c": BASE + "fennimore-hotel-c.jpg",

    /* 2. Sable & Tide (Deep — 6 unique plates) */
    "sable-tide-hero": BASE + "orla-swim-hero.jpg",
    "sable-tide-banner": BASE + "orla-swim-banner.jpg",
    "sable-tide-a": BASE + "orla-swim-a.jpg",
    "sable-tide-cs1": BASE + "orla-swim-cs1.jpg",
    "sable-tide-b": BASE + "orla-swim-b.jpg",
    "sable-tide-c": BASE + "orla-swim-c.jpg",

    /* 3. Kestrel Kilns (Deep — 6 unique plates) */
    "kestrel-kilns-hero": BASE + "halden-ceramics-hero.jpg",
    "kestrel-kilns-banner": BASE + "halden-ceramics-banner.jpg",
    "kestrel-kilns-a": BASE + "halden-ceramics-a.jpg",
    "kestrel-kilns-cs1": BASE + "halden-ceramics-cs1.jpg",
    "kestrel-kilns-b": BASE + "halden-ceramics-b.jpg",
    "kestrel-kilns-c": BASE + "halden-ceramics-c.jpg",

    /* 4. Vespera Reserve (Deep — 6 unique plates) */
    "vespera-reserve-hero": BASE + "atlas-rye-hero.jpg",
    "vespera-reserve-banner": BASE + "atlas-rye-banner.jpg",
    "vespera-reserve-a": BASE + "atlas-rye-a.jpg",
    "vespera-reserve-cs1": BASE + "atlas-rye-cs1.jpg",
    "vespera-reserve-b": BASE + "atlas-rye-b.jpg",
    "vespera-reserve-c": BASE + "atlas-rye-c.jpg",

    /* 5. Lente Studio (Summary — 5 unique plates) */
    "lente-studio-hero": BASE + "mira-optics-hero.jpg",
    "lente-studio-banner": BASE + "mira-optics-banner.jpg",
    "lente-studio-a": BASE + "mira-optics-a.jpg",
    "lente-studio-cs1": BASE + "mira-optics-cs1.jpg",
    "lente-studio-b": BASE + "mira-optics-b.jpg",

    /* 6. Forno Navigli (Summary — 5 unique plates) */
    "forno-navigli-hero": BASE + "cote-pao-hero.jpg",
    "forno-navigli-banner": BASE + "cote-pao-banner.jpg",
    "forno-navigli-a": BASE + "cote-pao-a.jpg",
    "forno-navigli-cs1": BASE + "cote-pao-cs1.jpg",
    "forno-navigli-b": BASE + "cote-pao-b.jpg",

    /* 7. Meridian Editions (Summary — 5 unique plates) */
    "meridian-editions-hero": BASE + "northbound-press-hero.jpg",
    "meridian-editions-banner": BASE + "northbound-press-banner.jpg",
    "meridian-editions-a": BASE + "northbound-press-a.jpg",
    "meridian-editions-cs1": BASE + "northbound-press-cs1.jpg",
    "meridian-editions-b": BASE + "northbound-press-b.jpg",

    /* 8. Calma Care (Summary — 5 unique plates) */
    "calma-care-hero": BASE + "vessel-health-hero.jpg",
    "calma-care-banner": BASE + "vessel-health-banner.jpg",
    "calma-care-a": BASE + "vessel-health-a.jpg",
    "calma-care-cs1": BASE + "vessel-health-cs1.jpg",
    "calma-care-b": BASE + "vessel-health-b.jpg",

    /* 4 Method Tabs (Audit, Frame, Craft, Steward) */
    "m-audit": BASE + "m-listen.jpg",
    "m-frame": BASE + "m-frame.jpg",
    "m-craft": BASE + "m-make.jpg",
    "m-steward": BASE + "m-tend.jpg",

    /* Studio Manifesto Inline Plates */
    "s-room": BASE + "s-room.jpg",
    "s-sea": BASE + "s-sea.jpg",
    "s-pots": BASE + "s-pots.jpg",
    "s-stems": BASE + "s-stems.jpg",
    "s-arch": BASE + "s-room.jpg",

    /* 10 Team Portraits (Studio Tab) */
    "p-0": BASE + "p-0.jpg",
    "p-1": BASE + "p-1.jpg",
    "p-2": BASE + "p-2.jpg",
    "p-3": BASE + "p-3.jpg",
    "p-4": BASE + "p-4.jpg",
    "p-5": BASE + "p-5.jpg",
    "p-6": BASE + "p-6.jpg",
    "p-7": BASE + "p-7.jpg",
    "p-8": BASE + "p-8.jpg",
    "p-9": BASE + "p-9.jpg"
  };

  var MEDIA = window.MEDIA;
  if (!MEDIA) return;
  var exactKeys = Object.keys(EXACT);
  for (var i = 0; i < exactKeys.length; i++) {
    var k = exactKeys[i];
    if (!MEDIA[k]) {
      MEDIA[k] = { id: k, bg: "#1a1917", fg: "#f3f1ec", imageUrl: EXACT[k], alt: "" };
    } else {
      MEDIA[k].imageUrl = EXACT[k];
    }
  }
})();
