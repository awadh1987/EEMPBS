/* EEMP BRAND STUDIO — content model, multi-tenant defaults & EEMP platform metadata. Exposes window.STUDIO_DATA */
(function () {
  var DISCIPLINES = ['Spatial Identity', 'Material Systems', 'Editorial Film', 'Digital Flagship'];

  var SERVICES = [
    {
      n: '01',
      name: 'Spatial Identity',
      lead: 'Brand strategy, naming architecture, environmental typography, and architectural signage.',
      detail: 'We shape how rooms, lobbies, clinics, and ateliers speak before a single brochure is opened.'
    },
    {
      n: '02',
      name: 'Material Systems',
      lead: 'Visual identity, packaging engineering, print specifications, and tactile craft books.',
      detail: 'From sand-cast brass numerals to wet-strength cotton labels, we test every surface under real light and wear.'
    },
    {
      n: '03',
      name: 'Editorial Film',
      lead: 'Campaign direction, natural-light photography, 50mm documentary film, and print broadsheets.',
      detail: 'Unhurried visual narratives shot in real places, paced to travel across markets without losing local character.'
    },
    {
      n: '04',
      name: 'Digital Flagship',
      lead: 'Custom commerce, booking journeys, interactive tools, and editorial web systems.',
      detail: 'Digital spaces designed with the same calm material rhythm as the physical worlds they represent.'
    }
  ];

  var ESTIMATOR_DELIVERABLES = [
    {
      id: 'brand-positioning',
      discipline: 'Spatial Identity',
      title: 'Positioning & Verbal Architecture',
      summary: 'Stakeholder interviews, competitive audit, and a single-sentence brand thesis.',
      weeks: 4,
      minCost: 22,
      maxCost: 28,
      phase: 'discovery'
    },
    {
      id: 'naming-system',
      discipline: 'Spatial Identity',
      title: 'Naming & Property Nomenclature',
      summary: 'Core brand name, room/collection taxonomy, and trademark pre-screening.',
      weeks: 3,
      minCost: 16,
      maxCost: 22,
      phase: 'discovery'
    },
    {
      id: 'wayfinding-signage',
      discipline: 'Spatial Identity',
      title: 'Architectural Signage & Wayfinding',
      summary: 'Elevation drawings, hardware specs, and fabricator coordination on site.',
      weeks: 6,
      minCost: 28,
      maxCost: 38,
      phase: 'craft'
    },
    {
      id: 'visual-identity',
      discipline: 'Material Systems',
      title: 'Core Visual Identity & Typography',
      summary: 'Wordmark, bespoke typographic grid, colour palette, and digital usage rules.',
      weeks: 5,
      minCost: 26,
      maxCost: 34,
      phase: 'craft'
    },
    {
      id: 'packaging-architecture',
      discipline: 'Material Systems',
      title: 'Packaging & Structural Spec',
      summary: 'Structural dielines, glass/paper sourcing, press checks, and tactile finishes.',
      weeks: 6,
      minCost: 24,
      maxCost: 34,
      phase: 'craft'
    },
    {
      id: 'material-craft-book',
      discipline: 'Material Systems',
      title: 'Linen-Bound Material Craft Book',
      summary: 'Physical swatch ledger with paper proofs, metal finishes, and operational guidelines.',
      weeks: 3,
      minCost: 14,
      maxCost: 19,
      phase: 'launch'
    },
    {
      id: 'campaign-concept',
      discipline: 'Editorial Film',
      title: 'Launch Campaign Direction',
      summary: 'Creative platform, art direction deck, casting notes, and roll-out calendar.',
      weeks: 3,
      minCost: 18,
      maxCost: 24,
      phase: 'discovery'
    },
    {
      id: 'still-photography',
      discipline: 'Editorial Film',
      title: 'On-Location Editorial Photography',
      summary: 'Multi-day daylight shoot, colour grading against material swatches, and full library.',
      weeks: 4,
      minCost: 22,
      maxCost: 32,
      phase: 'launch'
    },
    {
      id: 'documentary-film',
      discipline: 'Editorial Film',
      title: 'Brand Anthem & Documentary Shorts',
      summary: 'Director treatment, 3-day shoot, sound design, and cutdowns for flagship & social.',
      weeks: 5,
      minCost: 32,
      maxCost: 46,
      phase: 'launch'
    },
    {
      id: 'digital-flagship-site',
      discipline: 'Digital Flagship',
      title: 'Editorial Website & CMS',
      summary: 'Custom responsive design, smooth choreography, and structured editorial publishing.',
      weeks: 6,
      minCost: 30,
      maxCost: 42,
      phase: 'craft'
    },
    {
      id: 'flagship-commerce',
      discipline: 'Digital Flagship',
      title: 'Custom Commerce & Reservation Flow',
      summary: 'Product storytelling, custom checkout/booking UX, and inventory integration.',
      weeks: 7,
      minCost: 36,
      maxCost: 50,
      phase: 'launch'
    },
    {
      id: 'design-system-handoff',
      discipline: 'Digital Flagship',
      title: 'Component Library & Launch Stewardship',
      summary: 'Documented UI kit, accessibility audit, and 60 days of post-launch tuning.',
      weeks: 3,
      minCost: 14,
      maxCost: 20,
      phase: 'launch'
    }
  ];

  var ESTIMATOR_PRESETS = [
    {
      id: 'hospitality',
      label: 'Hospitality Flagship',
      ids: ['brand-positioning', 'visual-identity', 'wayfinding-signage', 'material-craft-book', 'digital-flagship-site']
    },
    {
      id: 'maker',
      label: 'Maker Rebrand & Store',
      ids: ['naming-system', 'visual-identity', 'packaging-architecture', 'still-photography', 'flagship-commerce']
    },
    {
      id: 'campaign',
      label: 'Seasonal Launch',
      ids: ['campaign-concept', 'still-photography', 'documentary-film', 'digital-flagship-site']
    }
  ];

  var BRIEF_PROMPTS = [
    {
      label: 'Heritage hotel repositioning',
      company: 'Albergo Solare',
      sector: 'Boutique hospitality',
      timeline: 'Opening next spring in Verona',
      goals: 'We are restoring a 68-room 1930s courtyard hotel in Verona with a thermal bathhouse and all-day café. Right now our branding feels dated and corporate. We need a cohesive positioning, tactile signage and room collateral that age well, and a calm direct-booking website so we rely less on third-party OTAs.'
    },
    {
      label: 'Artisanal homeware DTC launch',
      company: 'Boreal Loom',
      sector: 'Woven textiles & home objects',
      timeline: 'Launching in 5 months across North America',
      goals: 'Our family textile mill outside Montreal has supplied architects for forty years and is launching its first direct-to-consumer linen and wool blanket line. We need a memorable consumer identity, plastic-free tactile packaging, natural-light photography showing the weaving process, and a flagship online store where buyers can order swatch kits.'
    },
    {
      label: 'Preventive wellness clinic',
      company: 'Studio Quiete',
      sector: 'Modern preventive care',
      timeline: 'Flagship opening in Milan this autumn',
      goals: 'We are opening a multi-disciplinary longevity and physiotherapy practice in Milan designed around warm lime plaster and daylight rather than sterile clinical white. We need clear, reassuring patient communication, understated interior wayfinding, and a bilingual booking experience that feels effortless on mobile.'
    }
  ];

  var PROJECTS = [
    {
      slug: 'palazzo-brera', client: 'Palazzo Brera', title: 'Rooms That Hold the Afternoon',
      year: 2025, city: 'Milan', disciplines: ['Spatial Identity', 'Material Systems'], deep: true,
      dek: 'Repositioning a 1920s Milanese residence hotel as the quarter\u2019s quietest living room, from terrazzo-drawn typography to sand-cast brass key fobs.',
      meta: { Role: 'Spatial identity, material systems, signage', Markets: 'Milan, Europe', Duration: '14 months', Team: '9 leads across Montreal & Milan' },
      chapters: [
        { label: 'The brief', title: 'A storied courtyard had lost its voice.', body: [
          'Palazzo Brera had passed through three hospitality groups in twelve years. Each operator layered on another restaurant logo, lobby scent, and promo brochure. Guests loved the proportions of the building but could not tell a friend what the hotel stood for.',
          'Our task was not to make it louder. It was to give 112 suites, two dining rooms, and a staff of 180 a single architectural point of view they could live by without reading from a script.'
        ] },
        { label: 'The idea', title: 'Hospitality built around quiet recognition.', body: [
          'We spent three weeks interviewing returning guests, night porters, and the head florist. The pattern was clear: guests did not return for marble bathrooms. They returned because the afternoon light in the reading room and the unhurried morning espresso felt like a private apartment.',
          'The platform became \u201cHeld in afternoon light.\u201d Every touchpoint, from leather-bound ledger menus to unlacquered brass key weights, was designed to darken and patina alongside the building.'
        ] },
        { label: 'The making', title: 'An identity drawn from the lobby floor.', body: [
          'The wordmark takes its proportions from the original 1926 terrazzo threshold, redrawn with open counters so it reads equally clearly carved into stone or set at 13 pixels on a mobile confirmation.',
          'Our Milan workshop led the material specification. Oxblood saddle leather, lime plaster, and raw cast brass were sampled, photographed, and bound into a forty-page craft book used daily by housekeeping and operations.'
        ], threeCol: [
          'Every brass room plate was sand-cast in Lombardy from a single master pattern and left unlacquered so corridor air and daily touch warm the bevels naturally.',
          'In the dining rooms, saddle-leather check presenters and heavy cotton menu sheets share one typographic grid, printed weekly in-house on a compact proofing press.',
          'Wayfinding eliminates clutter wherever architecture already directs the eye, setting low numerals at eye level beside lift arches and stairwell landings.'
        ], twoCol: [
          'Digital touchpoints carry the same calm discipline. Pre-arrival notes read like brief correspondence from the concierge desk, stripped of upsell banners and timed forty-eight hours before check-in.',
          'Before reopening, we walked every corridor with department heads so the craft book lived in real routines rather than on a shelf in the back office.'
        ] },
        { label: 'The result', title: 'Fewer discounts, deeper loyalty.', body: [
          'Within two seasons, direct repeat stays rose sharply and the property retired three of its four discounting OTA tiers. Returning guests now book directly six months ahead.'
        ] }
      ],
      quote: { text: 'EEMP Brand Studio gave us a spatial language our porters and architects both felt proud to stand behind.', by: 'Managing Director, Palazzo Brera' },
      outcomes: [{ n: 41, unit: '%', label: 'Growth in direct repeat stays' }, { n: 3, unit: '', label: 'Discount channels retired' }, { n: 112, unit: '', label: 'Suites re-signed in brass' }],
      credits: ['Spatial Identity \u2014 Milan', 'Typography & Print \u2014 Montreal', 'Material Craft Book \u2014 Milan', 'Foundry Casting \u2014 Fonderia Bellini']
    },
    {
      slug: 'sable-tide', client: 'Sable & Tide', title: 'First Light Before the Ferry',
      year: 2025, city: 'Liguria', disciplines: ['Editorial Film', 'Digital Flagship'], deep: true,
      dek: 'A dawn-filmed editorial campaign and tide-indexed digital flagship for a coastal linen and swimwear atelier expanding into North America.',
      meta: { Role: 'Editorial film, art direction, digital flagship', Markets: 'Italy, Canada, US', Duration: '7 months', Team: '10 people, Milan-led' },
      chapters: [
        { label: 'The brief', title: 'Cross the Atlantic without losing the salt.', body: [
          'Sable & Tide cuts and sews fourteen coastal silhouettes twenty minutes from the Ligurian cove where they are worn. The founders wanted North American growth without surrendering to the high-gloss resort playbook.',
          'They asked for a film campaign and flagship store that could travel abroad while keeping its unhurried morning accent.'
        ] },
        { label: 'The idea', title: 'Film the hour, not the garment.', body: [
          'The coast is most honest before the first ferry docks. We anchored the entire season around that quiet window between 6:00 and 7:45 AM: low glare, cool surf, empty pines.',
          'Every campaign frame carries its exact timestamp and sea temperature instead of a promotional slogan. The pieces appear in real motion rather than staged resort poses.'
        ] },
        { label: 'The making', title: 'Twelve mornings, one 50mm prime.', body: [
          'We filmed across twelve consecutive dawns on a single 50mm lens, letting coastal mist and wind set the edit. The digital flagship mirrors that rhythm: each product page opens on a full-bleed still paired with live tidal data.',
          'Social dispatches ran as a slow serial — one still frame per morning, published at the exact minute it was exposed.'
        ], threeCol: [
          'Each dawn reel was processed in Milan the same afternoon and colour-graded directly against sun-bleached linen swatches rather than standard commercial beach LUTs.',
          'Cotton garment hangtags carry the seamstress\u2019s initials, cut date, and coordinates of the cove where the fabric weight was first tested in cold saltwater.',
          'On the digital flagship, fit guidance pairs exact flat-lay measurements with plain notes on how each weave relaxes after its first hour in the sea.'
        ], twoCol: [
          'Working across six time zones allowed Milan to grade dawn selects while Montreal engineered storefront interactions, keeping motion and photography bound to one pacing standard.',
          'Early stockist mailers shipped as unbound folded broadsheets on uncoated newsprint, printed in a single slate ink.'
        ] },
        { label: 'The result', title: 'A quieter way to sell out.', body: [
          'The core capsule sold through in eight weeks. North American direct orders surpassed domestic sales for the first time, with the highest average basket in the atelier\u2019s history.'
        ] }
      ],
      quote: { text: 'It felt less like an ad campaign and more like handing someone a towel after a morning swim.', by: 'Co-founder, Sable & Tide' },
      outcomes: [{ n: 8, unit: 'wk', label: 'Core collection sell-through' }, { n: 64, unit: '%', label: 'North American revenue share' }, { n: 12, unit: '', label: 'Dawns shot on 50mm' }],
      credits: ['Editorial Film \u2014 Milan', 'Art Direction \u2014 Milan', 'Digital Flagship \u2014 Montreal', 'Colour Grade \u2014 Officina Luce']
    },
    {
      slug: 'kestrel-kilns', client: 'Kestrel Kilns', title: 'Clay, Stamp, and Firing Ledger',
      year: 2025, city: 'Eastern Townships', disciplines: ['Material Systems', 'Digital Flagship'], deep: true,
      dek: 'Renaming and rebuilding a sixty-year-old Quebec stoneware foundry so every vessel carries its firing batch, glaze record, and maker\u2019s mark.',
      meta: { Role: 'Naming, material identity, commerce flagship', Markets: 'North America', Duration: '10 months', Team: '7 people, Montreal-led' },
      chapters: [
        { label: 'The brief', title: 'The stoneware was museum-grade. The name was invisible.', body: [
          'For two generations the workshop operated under its founder\u2019s three initials, which chefs mispronounced and buyers could never spell twice. The third generation wanted to expand restaurant wholesale without losing studio-made authenticity.',
          'They asked EEMP Brand Studio for a grounded name, a physical marking system, and a digital flagship able to explain why a single bowl takes eleven days.'
        ] },
        { label: 'The idea', title: 'Turn kiln records into provenance.', body: [
          'Every Kestrel piece now leaves the wheel stamped with a batch numeral, glaze code, and thrower\u2019s mark. Rather than a decorative logo, the identity operates as an archival ledger pressed directly into wet clay.',
          'The name draws from the kestrels nesting along the ridge above the wood-fired kiln yard.'
        ] },
        { label: 'The making', title: 'A flagship store that slows the buyer down.', body: [
          'Online, each vessel opens with its firing log before its price. A live kiln schedule displays what is drying, bisque-fired, and cooling so hospitality buyers can reserve production runs before unloading.',
          'Shipping cartons use plain kraft and blind-debossed brass stamps applied by hand in the packing shed.'
        ], threeCol: [
          'We worked alongside the master potter to mill solid brass stamps deep enough to read crisply through thick wood-ash glazes without tearing the foot-ring.',
          'A custom ledger workflow turns handwritten kiln logs directly into structured web catalogue entries, linking each batch to its clay body and temperature curve.',
          'Protective cartons eliminate foam altogether, relying on scored corrugated cradles that fold flat and double as studio shelf trays.'
        ], twoCol: [
          'Hospitality chefs received a linen-bound sample box containing six raw clay shards and twelve glaze tiles to test food plating under real dining-room lighting.',
          'The workshop\u2019s own team took over product photography after launch using a one-page window-light diagram taped beside the pine drying racks.'
        ] },
        { label: 'The result', title: 'Booked a full season ahead.', body: [
          'Restaurant commissions now reserve four months in advance, direct buyers join kiln-unloading lists willingly, and transit breakage dropped below half a percent.'
        ] }
      ],
      quote: { text: 'Once our potters began stamping every batch, the entire workshop stood a little taller.', by: 'Foundry Director, Kestrel Kilns' },
      outcomes: [{ n: 4, unit: 'mo', label: 'Wholesale booked ahead' }, { n: 76, unit: '%', label: 'Direct flagship growth' }, { n: 11, unit: 'd', label: 'Craft cycle made visible' }],
      credits: ['Naming & Identity \u2014 Montreal', 'Packaging Spec \u2014 Milan', 'Digital Flagship \u2014 Montreal', 'Photography \u2014 In-house']
    },
    {
      slug: 'vespera-reserve', client: 'Vespera Reserve', title: 'Seven Winters in Charred Oak',
      year: 2024, city: 'Kentucky & Kyoto', disciplines: ['Material Systems', 'Editorial Film'], deep: true,
      dek: 'Packaging architecture, wet-strength letterpress labels, and slow-pour bar films for a small-batch rye that waited seven winters before release.',
      meta: { Role: 'Packaging architecture, campaign film, tasting spaces', Markets: 'US, UK, Japan', Duration: '11 months', Team: '10 people across both studios' },
      chapters: [
        { label: 'The brief', title: 'Seven quiet years, one unforgiving shelf.', body: [
          'Vespera filled its first barrels in 2017 and refused to bottle early. By launch, spirits shelves were crowded with celebrity endorsements and invented nineteenth-century folklore.',
          'They had no borrowed heritage to trade on — only seven winters of patience. We needed to turn that restraint into an unmistakable physical presence.'
        ] },
        { label: 'The idea', title: 'Let the days in wood carry the label.', body: [
          'Each bottling is named for the exact number of days it rested in rickhouse oak, printed in one disciplined size across an otherwise spare cotton band.',
          'The launch film avoided distillery clichés entirely, capturing only sound and light inside the silent barrel aisle and two slow-pour bars in Kyoto and London.'
        ] },
        { label: 'The making', title: 'A bottle legible from across a dim bar.', body: [
          'Heavy flint glass with a pronounced punt gives the bottle unmistakable table weight; colour comes solely from the rye inside.',
          'For launch evenings we designed coasters, numbered pour ledgers, and hand-turned barrel-stave stoppers sealed with raw beeswax.'
        ], threeCol: [
          'Custom glass moulds underwent four foundry trials to achieve the thick base and subtle shoulder irregularity that catches amber light along a dark backbar.',
          'Labels are letterpress-printed on wet-strength cotton stock so ice buckets soften the paper fibers without lifting the proof line or batch count.',
          'Every stopper is turned from retired staves from the same rickhouse, lightly charred beneath and stamped on top with the release numeral.'
        ], twoCol: [
          'For Kyoto and London partner bars, we produced hand-numbered tasting cards that bartenders date at the exact moment the first bottle is uncorked.',
          'Shipping cases open like cellar crates rather than retail cartons, printed in one pass of soot-black ink designed to wear gracefully in storage.'
        ] },
        { label: 'The result', title: 'Allocated before the corks were set.', body: [
          'The inaugural release was fully allocated across three markets prior to bottling, with the waitlist for the second winter release exceeding total bottle yield.'
        ] }
      ],
      quote: { text: 'EEMP Brand Studio made our patience look deliberate instead of apologetic.', by: 'Master Distiller, Vespera Reserve' },
      outcomes: [{ n: 2557, unit: 'd', label: 'Days rested in charred oak' }, { n: 100, unit: '%', label: 'Allocated pre-bottling' }, { n: 3, unit: '', label: 'Global launch markets' }],
      credits: ['Packaging Systems \u2014 Milan', 'Editorial Film \u2014 Montreal & Milan', 'Glass Tooling \u2014 Vetro Artigiano', 'Tasting Bars \u2014 With local partners']
    },
    {
      slug: 'lente-studio', client: 'Lente Studio', title: 'Optical Fit Without the Gimmick',
      year: 2024, city: 'Montreal', disciplines: ['Digital Flagship', 'Spatial Identity'], deep: false,
      dek: 'A travertine consultation atelier and proportion-based digital fitting tool for an independent acetate eyewear workshop.',
      meta: { Role: 'Spatial identity, product UX, build', Markets: 'Canada, US', Duration: '6 months', Team: '5 people, Montreal-led' },
      summary: 'We retired augmented-reality try-on filters in favour of a quiet two-photo bridge-and-temple measuring guide that recommends three frames and explains the geometry. Online returns fell by over a third.',
      outcomes: [{ n: 36, unit: '%', label: 'Reduction in frame returns' }]
    },
    {
      slug: 'forno-navigli', client: 'Forno Navigli', title: 'Seven Neighbourhoods, Seven Glazes',
      year: 2024, city: 'Milan', disciplines: ['Spatial Identity', 'Material Systems'], deep: false,
      dek: 'Architectural tile identity and packaging for a family sourdough bakehouse expanding from one Navigli corner to seven Milanese districts.',
      meta: { Role: 'Spatial identity, ceramic tile spec, packaging', Markets: 'Italy', Duration: '8 months', Team: '6 people, Milan-led' },
      summary: 'Each bakery borrows its ceramic counter glaze and bread-bag ink from the historic facades of its own street, so no two shops feel copied yet every loaf is immediately recognisable.',
      outcomes: [{ n: 7, unit: '', label: 'District shops, none identical' }]
    },
    {
      slug: 'meridian-editions', client: 'Meridian Editions', title: 'A Spine Built for the Shelf',
      year: 2023, city: 'Montreal', disciplines: ['Material Systems', 'Editorial Film'], deep: false,
      dek: 'A woven bookcloth cover system and launch film essays for an independent publisher of architectural monographs and travel writing.',
      meta: { Role: 'Bookcloth system, editorial grid, launch films', Markets: 'North America, UK', Duration: '5 months', Team: '4 people' },
      summary: 'One disciplined spine grid unifies thirty-six titles a year across four woven cloth palettes while giving every author a distinct photographic plate. Backlist sales doubled after reissuing.',
      outcomes: [{ n: 36, unit: '', label: 'Annual titles on one spine grid' }]
    },
    {
      slug: 'calma-care', client: 'Calma Care', title: 'Architecture That Lowers Your Pulse',
      year: 2023, city: 'Milan', disciplines: ['Spatial Identity', 'Digital Flagship'], deep: false,
      dek: 'Spatial wayfinding, calm patient language, and a four-step bilingual booking flagship for a preventive health clinic.',
      meta: { Role: 'Spatial signage, voice, booking flagship', Markets: 'Italy, Switzerland', Duration: '6 months', Team: '5 people across both studios' },
      summary: 'We paired curved lime-plaster wayfinding with plain-spoken Italian and English booking screens, trimming the appointment path from ten clinical forms down to four calm steps.',
      outcomes: [{ n: 4, unit: '', label: 'Steps to book, down from ten' }]
    }
  ];

  var METHOD = [
    { n: 'I', name: 'Audit', media: 'm-audit', body: 'We begin inside the space and on the shop floor: speaking with regulars, porters, makers, and clinicians for three weeks before designing a single frame.' },
    { n: 'II', name: 'Frame', media: 'm-frame', body: 'One grounded thesis the entire organization can repeat without jargon. If it sounds unnatural spoken aloud in the room, we keep editing.' },
    { n: 'III', name: 'Craft', media: 'm-craft', body: 'Spatial signage, material packaging, film, and digital flagships built side by side by one senior team across Montreal and Milan.' },
    { n: 'IV', name: 'Steward', media: 'm-steward', body: 'We stay beside our clients through fabrication, press checks, and post-launch tuning so the work ages cleanly in the real world.' }
  ];

  var PEOPLE = [
    { name: 'Clara Linden', role: 'Founding Partner, Strategy & Space', city: 'Montreal' },
    { name: 'Matteo Moro', role: 'Founding Partner, Creative & Material', city: 'Milan' },
    { name: 'Nadia Belkacem', role: 'Design Director, Identity', city: 'Montreal' },
    { name: 'Lorenzo Ferraro', role: 'Director of Film & Photography', city: 'Milan' },
    { name: 'Soren Lindholm', role: 'Architecture & Signage Lead', city: 'Milan' },
    { name: 'Hana Takahashi', role: 'Digital Flagship Director', city: 'Montreal' },
    { name: 'Chiara Rinaldi', role: 'Material & Print Specialist', city: 'Milan' },
    { name: 'David Tremblay', role: 'Principal Creative Technologist', city: 'Montreal' },
    { name: 'Beatrice Conti', role: 'Executive Producer', city: 'Milan' },
    { name: 'Samira Osei', role: 'Editorial & Voice Lead', city: 'Montreal' }
  ];

  var PRINCIPLES = [
    { n: '01', text: 'Architecture and brand share the same floorplan.' },
    { n: '02', text: 'Test every typeface on the surface it will actually live on.' },
    { n: '03', text: 'If a strategy needs forty slides, it is not finished yet.' },
    { n: '04', text: 'Build objects and websites that look better after five years of use.' },
    { n: '05', text: 'Two workshops, six hours apart, one shared standard of craft.' }
  ];

  var CLIENTS = ['Palazzo Brera', 'Sable & Tide', 'Kestrel Kilns', 'Vespera Reserve', 'Lente Studio', 'Forno Navigli', 'Meridian Editions', 'Calma Care', 'Fondazione Nord', 'Atelier Varenne', 'Vino Collina', 'Osteria Vela', 'Boreal Loom', 'Galleria Stampa', 'Mont Royal Coffee', 'Casa Pietra'];

  var FAQ = [
    { q: 'How does multi-tenant mode work in EEMP Brand Studio?', a: 'Each agency desk, portfolio company, or regional brand team operates inside an isolated workspace with its own brand name, accent ink, custom host mapping, RBAC team roster, saved briefs, and EEMP organization routing.' },
    { q: 'How does EEMP Brand Studio connect to EEMP (End-to-End Marketing Platform)?', a: 'In the Platform hub, configure your EEMP HTTPS ingest endpoint, workspace key, active modules (CRM Leads, Campaign Builder, Brand DAM, Attribution Analytics, Brief Pipeline, Scope Billing), and webhook events. Briefs and scope estimates sign and dispatch directly to EEMP with full audit logging.' },
    { q: 'How accurate is the Scope & Timeline Estimator?', a: 'It reflects our real studio cadence and parallel team allocation across Montreal and Milan. Once we review your goals together, we refine it into a fixed-fee proposal and sync milestones directly into EEMP Scope & Billing.' },
    { q: 'Can we start with a strategy or material sprint first?', a: 'Yes. Many founders begin with a four-week Positioning & Material Audit before committing to full signage, packaging, or a digital flagship.' },
    { q: 'Do you participate in unpaid creative pitches?', a: 'No. We prefer to meet candidly, walk through relevant case studies, and structure a paid discovery sprint if we both feel a strong fit.' }
  ];

  var NOW = ['A thermal bathhouse in Verona', 'A Quebec linen mill flagship', 'A ceramic architectural tile catalogue', 'An independent monograph press', 'A Kyoto slow-pour tasting room', 'A preventive health studio in Zurich'];

  var JOURNAL = [
    {
      slug: 'lobby-floor-typography',
      n: '01',
      title: 'Why brand architecture should start on the lobby floor',
      topic: 'Spatial Identity',
      city: 'Milan',
      date: 'November 2025',
      readMin: 4,
      author: 'Clara Linden',
      media: 'palazzo-brera-banner',
      dek: 'A positioning line written for a conference room rarely survives a busy evening check-in. Notes from fourteen months inside Palazzo Brera.',
      pullQuote: 'Good hospitality strategy is not framed in a deck; it is tested by whether a night porter can live by it naturally.',
      body: [
        'Most hospitality rebrands stall at the threshold between slides and stone. During our fourteen months with Palazzo Brera, we spent the first three weeks walking corridors with housekeeping, porters, and dining managers before drawing a single letterform.',
        'Whenever a consultancy invents an abstract five-pillar manifesto, staff quietly invent a simpler habit of their own. Our work is to listen for that honest habit first, then cast it into brass room numerals, cotton menus, and calm pre-arrival emails.',
        'Before any identity leaves our Via Solferino table, we hold physical proofs under the building\u2019s actual afternoon light. Screens flatter contrast; plaster and walnut tell the truth.'
      ]
    },
    {
      slug: 'twelve-dawns-single-lens',
      n: '02',
      title: 'Twelve Ligurian dawns on a single 50mm prime',
      topic: 'Editorial Film',
      city: 'Milan',
      date: 'September 2025',
      readMin: 5,
      author: 'Lorenzo Ferraro',
      media: 'sable-tide-banner',
      dek: 'What happens to a launch campaign when you leave the lighting truck behind and let six-in-the-morning sea air direct the edit.',
      pullQuote: 'Optical restraint is not minimalism for its own sake; it is what makes twelve separate mornings breathe like one film.',
      body: [
        'For Sable & Tide\u2019s North American debut, the predictable route was bright noon sun and sweeping drone shots. Instead, we committed to one camera body, one 50mm prime, and the ninety quiet minutes before the first ferry arrived.',
        'Stripping away artificial fills lets damp linen, cool limestone, and coastal mist carry the colour palette. The garment appears as part of the morning rather than an interruption.',
        'Back in Milan each afternoon, we graded the reels beside physical fabric cuttings so the digital flagship in Montreal inherited the exact same muted warmth.'
      ]
    },
    {
      slug: 'labels-that-survive-ice',
      n: '03',
      title: 'Paper stocks that look better after six hours in ice',
      topic: 'Material Systems',
      city: 'Milan',
      date: 'July 2025',
      readMin: 3,
      author: 'Chiara Rinaldi',
      media: 'vespera-reserve-c',
      dek: 'Digital mock-ups never get wet or scuffed. Notes from four glassworks trials and a week of wet-strength cotton testing for Vespera Reserve.',
      pullQuote: 'A bottle label should wear the end of a long dinner with more grace than the moment it was uncorked.',
      body: [
        'Packaging renders hide every real-world failure mode because nothing sweats in an ice bucket or rubs inside a cellar crate. On Vespera Reserve, we submerged twelve uncoated cotton stocks in chilled water for six hours before locking a single type size.',
        'Wet-strength cotton softens along the deckle without turning translucent or peeling, keeping the letterpress batch count legible across a dim backbar. Paired with a stopper turned from retired barrel staves, the bottle feels unmistakably rooted in its rickhouse.',
        'Material honesty rarely costs more than synthetic coatings \u2014 it simply demands testing objects in the conditions where people live with them.'
      ]
    },
    {
      slug: 'the-living-craft-book',
      n: '04',
      title: 'Why we still bind linen craft books for digital brands',
      topic: 'Material Systems',
      city: 'Montreal',
      date: 'May 2025',
      readMin: 4,
      author: 'Matteo Moro',
      media: 'palazzo-brera-c',
      dek: 'Brand portals distribute files quickly, yet teams care differently for an identity when they can hold its brass, glaze, and paper in one hand.',
      pullQuote: 'People steward a brand with far more care when its textures sit on their desk instead of inside a zipped folder.',
      body: [
        'Online guidelines are essential for distributed teams, yet almost nobody opens them with curiosity. At the close of every major engagement, we bind a modest linen craft book holding actual paper proofs, brass tokens, clay shards, and printed type grids.',
        'When Kestrel Kilns opened their chef sample box beside their new digital kiln ledger, the bridge between physical clay and online storytelling clicked immediately. Potters taped our one-page lighting guide directly beside the drying racks.',
        'The highest compliment a client can pay a craft book is showing us a copy a year later marked with espresso rings and handwritten workshop notes.'
      ]
    },
    {
      slug: 'six-hours-between-workshops',
      n: '05',
      title: 'Two workshops, six hours apart',
      topic: 'Digital Flagship',
      city: 'Montreal',
      date: 'March 2025',
      readMin: 3,
      author: 'Hana Takahashi',
      media: 's-room',
      dek: 'How the six-hour rhythm between Montreal and Milan sharpens handoffs, reduces meetings, and pairs tactile craft with engineering.',
      pullQuote: 'Six hours of daylight between two tables forces every critique and handoff note to be unusually clear.',
      body: [
        'When we linked our Milan material studio with our Montreal strategy and digital practice, we wondered if the Atlantic gap would slow reviews. Instead, it removed half the noise.',
        'Milan spends the morning proofing print runs, casting hardware samples, and grading footage in quiet focus. By the time Montreal opens its doors at nine, work is laid out cleanly for three unhurried hours of overlap.',
        'Then Montreal builds, writes, and ships digital flagships while Milan rests. Good studios are shaped as much by their daily cadence as by their portfolio.'
      ]
    }
  ];

  var EEMP_MODULES = [
    { id: 'crm_leads', name: 'CRM & Lead Routing', detail: 'Syncs incoming inquiry letters and qualified contacts into EEMP pipeline stages.' },
    { id: 'campaign_builder', name: 'Campaign Builder', detail: 'Maps Gemini-drafted briefs and positioning theses directly to multi-channel campaign plans.' },
    { id: 'brand_dam', name: 'Brand DAM & Guidelines', detail: 'Publishes typography, colour tokens, and tenant brand assets to EEMP shared media libraries.' },
    { id: 'attribution_analytics', name: 'Attribution Analytics', detail: 'Wires UTM source tags and primary brief KPIs into EEMP full-funnel attribution dashboards.' },
    { id: 'brief_pipeline', name: 'Brief Approval Pipeline', detail: 'Tracks structured briefs from draft to stakeholder approval and EEMP record synchronization.' },
    { id: 'scope_billing', name: 'Scope & Billing Sync', detail: 'Exports selected deliverables, phased schedules, and investment ranges into EEMP quoting.' }
  ];

  var EEMP_WEBHOOK_EVENTS = [
    { id: 'brief.created', label: 'brief.created', detail: 'Fires when a structured brief is drafted or saved to a tenant.' },
    { id: 'brief.approved', label: 'brief.approved', detail: 'Fires when a tenant owner approves a brief for EEMP activation.' },
    { id: 'scope.estimated', label: 'scope.estimated', detail: 'Fires when a scope & timeline estimate is committed to a tenant.' },
    { id: 'inquiry.submitted', label: 'inquiry.submitted', detail: 'Fires when a prospective client seals and sends an inquiry letter.' },
    { id: 'asset.published', label: 'asset.published', detail: 'Fires when tenant identity tokens or brand guidelines are updated.' }
  ];

  var DEFAULT_TENANT = {
    id: 'preview-flagship',
    slug: 'eemp-brand-studio',
    name: 'EEMP Brand Studio',
    specialty: 'Spatial Branding, Material Identity & End-to-End Marketing Systems',
    tagline: 'An independent multi-tenant brand studio wired directly into EEMP (End-to-End Marketing Platform). Twenty-four people between Montreal and Milan.',
    primaryCity: 'Montreal',
    secondaryCity: 'Milan',
    accentColor: '#221F20',
    customDomain: 'studio.eemp.example',
    plan: 'enterprise',
    status: 'active',
    eempOrgId: 'eemp_org_flagship_01'
  };

  var DEFAULT_INTEGRATION = {
    eempBaseUrl: 'https://api.eemp.example/v1/ingest',
    eempWorkspaceKey: 'ws_eemp_flagship_prod',
    environment: 'sandbox',
    syncMode: 'realtime',
    enabledModules: ['crm_leads', 'campaign_builder', 'brand_dam', 'attribution_analytics', 'brief_pipeline', 'scope_billing'],
    webhookEvents: ['brief.created', 'brief.approved', 'scope.estimated', 'inquiry.submitted'],
    defaultPipelineStage: 'Qualified Studio Lead',
    utmSource: 'eemp_brand_studio',
    autoSyncBriefs: true,
    syncHealth: 'connected',
    lastSyncedAt: ''
  };

  window.STUDIO_DATA = {
    NAME: 'EEMP Brand Studio',
    SPECIALTY: 'Multi-Tenant Brand Studio for End-to-End Marketing',
    DISCIPLINES: DISCIPLINES,
    SERVICES: SERVICES,
    ESTIMATOR_DELIVERABLES: ESTIMATOR_DELIVERABLES,
    ESTIMATOR_PRESETS: ESTIMATOR_PRESETS,
    BRIEF_PROMPTS: BRIEF_PROMPTS,
    PROJECTS: PROJECTS,
    METHOD: METHOD,
    PEOPLE: PEOPLE,
    PRINCIPLES: PRINCIPLES,
    CLIENTS: CLIENTS,
    FAQ: FAQ,
    NOW: NOW,
    JOURNAL: JOURNAL,
    EEMP_MODULES: EEMP_MODULES,
    EEMP_WEBHOOK_EVENTS: EEMP_WEBHOOK_EVENTS,
    DEFAULT_TENANT: DEFAULT_TENANT,
    DEFAULT_INTEGRATION: DEFAULT_INTEGRATION,
    STUDIOS: [
      { city: 'Montreal', short: 'MTL', tz: 'America/Toronto', addr: ['460 Rue Sainte-Catherine O., Suite 702', 'Montr\u00e9al, QC H3B 1A7'], phone: '+1 514 555 0184', lat: 45.5 },
      { city: 'Milan', short: 'MIL', tz: 'Europe/Rome', addr: ['Via Solferino 18, Scala B', '20121 Milano MI'], phone: '+39 02 5550 1924', lat: 45.46 }
    ],
    EMAIL: 'studio@eemp.example'
  };
})();
