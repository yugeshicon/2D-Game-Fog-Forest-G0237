/**
 * Fog Forest (G0237) — Three Handcrafted Progressive Level Definitions
 *
 * World bounds: 960 x 600 with 24px forest perimeter walls.
 * Playable interior: x in [24, 936], y in [24, 576].
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  const LEVELS = [
    /* ======================================================================
       LEVEL 1 — THE WHISPERING TRAIL (Guided Introduction)
       ====================================================================== */
    {
      id: 1,
      name: 'The Whispering Trail',
      difficultyLabel: 'Guided',
      difficultyTier: 1,
      description:
        'Learn to read the forest clearings. Attune 3 ancient landmarks as the mist swells and ebbs, then escape through the Eastward Sanctuary.',
      tags: ['3 Landmarks', 'Gentle Fog Cycle', 'Oil Recharges'],
      timeLimit: 95,
      parTimeLeft: 35,
      start: { x: 86, y: 300 },
      exit: { x: 882, y: 300, label: 'Eastward Sanctuary' },
      oil: {
        start: 4,
        max: 5,
        passiveRegenInterval: 14,
        strictCap: false
      },
      fog: {
        cycleSeconds: 12.5,
        minSightRadius: 118,
        maxSightRadius: 340,
        flareRadius: 390,
        squallChance: 0
      },
      guidedHints: true,
      walls: [
        // Central ridge thicket creating upper/lower trail choices
        { x: 250, y: 150, w: 46, h: 150 },
        { x: 250, y: 365, w: 46, h: 145 },
        // Mid-forest grove clusters
        { x: 470, y: 24, w: 48, h: 156 },
        { x: 470, y: 260, w: 54, h: 95 },
        { x: 470, y: 440, w: 48, h: 136 },
        // Eastern treeline framing the sanctuary approach
        { x: 700, y: 120, w: 48, h: 140 },
        { x: 700, y: 340, w: 48, h: 140 }
      ],
      landmarks: [
        { id: 'l1-cairn', x: 185, y: 105, name: 'Stone Cairn', kind: 'cairn' },
        { id: 'l1-bell', x: 590, y: 125, name: 'Mossy Bell Post', kind: 'bell' },
        { id: 'l1-shrine', x: 595, y: 490, name: 'Lantern Shrine', kind: 'shrine' }
      ],
      switches: [],
      gates: [],
      pickups: [
        { id: 'p1-oil1', x: 375, y: 305, kind: 'oil' },
        { id: 'p1-oil2', x: 790, y: 110, kind: 'oil' }
      ],
      brambles: [
        { x: 345, y: 155, r: 24 },
        { x: 385, y: 455, r: 24 },
        { x: 795, y: 455, r: 24 }
      ],
      mires: [],
      enemies: []
    },

    /* ======================================================================
       LEVEL 2 — THE SUNKEN WEALD (Intermediate: Switches + Strict Oil Cap)
       ====================================================================== */
    {
      id: 2,
      name: 'The Sunken Weald',
      difficultyLabel: 'Intermediate',
      difficultyTier: 2,
      description:
        'A Spirit Gate seals the northern Sanctuary. Navigate 4 marsh landmarks under a strict 3-flare oil cap, flip both Ward Switches, and evade Mist Wisps.',
      tags: ['4 Landmarks', '2 Ward Switches', 'Strict 3-Oil Cap', 'Mist Wisps'],
      timeLimit: 110,
      parTimeLeft: 30,
      start: { x: 86, y: 500 },
      exit: { x: 878, y: 88, label: 'Northern Sanctuary' },
      oil: {
        start: 3,
        max: 3,
        passiveRegenInterval: 0,
        strictCap: true
      },
      fog: {
        cycleSeconds: 9.8,
        minSightRadius: 88,
        maxSightRadius: 315,
        flareRadius: 375,
        squallChance: 0.12
      },
      guidedHints: false,
      walls: [
        // West marsh divider
        { x: 205, y: 130, w: 46, h: 255 },
        { x: 205, y: 460, w: 46, h: 116 },
        // Central sunken ruin
        { x: 400, y: 24, w: 48, h: 195 },
        { x: 400, y: 295, w: 54, h: 155 },
        // East barrier walls framing the sealed northern sanctuary alcove
        { x: 645, y: 24, w: 48, h: 186 },
        { x: 645, y: 285, w: 48, h: 165 },
        { x: 785, y: 170, w: 151, h: 40 }
      ],
      gates: [
        // Seals the top corridor into the Northern Sanctuary (x: 693..785, y: 170..210)
        { id: 'g2-sanctuary', x: 693, y: 170, w: 92, h: 40, label: 'Sanctuary Barrier' }
      ],
      landmarks: [
        { id: 'l2-cairn', x: 110, y: 120, name: 'Marsh Cairn', kind: 'cairn' },
        { id: 'l2-obelisk', x: 325, y: 245, name: 'Weald Obelisk', kind: 'obelisk' },
        { id: 'l2-bell', x: 545, y: 495, name: 'Reed Bell Post', kind: 'bell' },
        { id: 'l2-shrine', x: 775, y: 490, name: 'Flooded Shrine', kind: 'shrine' }
      ],
      switches: [
        { id: 's2-west', x: 320, y: 90, name: 'West Ward Stone' },
        { id: 's2-east', x: 865, y: 310, name: 'East Ward Stone' }
      ],
      pickups: [
        { id: 'p2-oil1', x: 320, y: 505, kind: 'oil' },
        { id: 'p2-oil2', x: 550, y: 125, kind: 'oil' }
      ],
      brambles: [
        { x: 135, y: 315, r: 23 },
        { x: 525, y: 315, r: 24 },
        { x: 760, y: 350, r: 23 }
      ],
      mires: [
        { x: 295, y: 375, r: 42 },
        { x: 560, y: 215, r: 45 }
      ],
      enemies: [
        {
          id: 'e2-wisp1',
          kind: 'wisp',
          speed: 74,
          radius: 14,
          waypoints: [
            { x: 315, y: 165 },
            { x: 315, y: 415 }
          ]
        },
        {
          id: 'e2-wisp2',
          kind: 'wisp',
          speed: 82,
          radius: 14,
          waypoints: [
            { x: 545, y: 105 },
            { x: 545, y: 430 }
          ]
        }
      ]
    },

    /* ======================================================================
       LEVEL 3 — THE HOLLOW HEART (Advanced: Whiteout Squalls + 3 Switches + Stalkers)
       ====================================================================== */
    {
      id: 3,
      name: 'The Hollow Heart',
      difficultyLabel: 'Advanced',
      difficultyTier: 3,
      description:
        'Endure violent Whiteout Squalls in the forest core. Attune 4 landmarks, activate 3 Ward Switches to breach dual Spirit Gates, and outmaneuver Shadow Stalkers.',
      tags: ['4 Landmarks', '3 Switches', 'Whiteout Squalls', 'Shadow Stalkers'],
      timeLimit: 130,
      parTimeLeft: 32,
      start: { x: 86, y: 86 },
      exit: { x: 480, y: 300, label: 'Heartwood Altar' },
      oil: {
        start: 3,
        max: 4,
        passiveRegenInterval: 0,
        strictCap: true
      },
      fog: {
        cycleSeconds: 8.2,
        minSightRadius: 68,
        maxSightRadius: 295,
        flareRadius: 365,
        squallChance: 0.28
      },
      guidedHints: false,
      walls: [
        // Outer labyrinth dividers
        { x: 205, y: 24, w: 42, h: 170 },
        { x: 205, y: 275, w: 42, h: 195 },
        { x: 713, y: 130, w: 42, h: 195 },
        { x: 713, y: 405, w: 42, h: 171 },
        // Heartwood Sanctum enclosure around center (480, 300)
        // Top wall
        { x: 365, y: 185, w: 230, h: 34 },
        // Bottom wall
        { x: 365, y: 381, w: 230, h: 34 },
        // Left wall (gap at y: 219..381 -> replaced by inner gate at top/bottom half)
        { x: 365, y: 219, w: 34, h: 55 },
        { x: 365, y: 326, w: 34, h: 55 },
        // Right wall
        { x: 561, y: 219, w: 34, h: 55 },
        { x: 561, y: 326, w: 34, h: 55 }
      ],
      gates: [
        // Dual Spirit Gates sealing both Heartwood Altar entrances
        { id: 'g3-west', x: 365, y: 274, w: 34, h: 52, label: 'West Heart Gate' },
        { id: 'g3-east', x: 561, y: 274, w: 34, h: 52, label: 'East Heart Gate' }
      ],
      landmarks: [
        { id: 'l3-cairn', x: 112, y: 510, name: 'Frost Cairn', kind: 'cairn' },
        { id: 'l3-obelisk', x: 480, y: 92, name: 'Hollow Obelisk', kind: 'obelisk' },
        { id: 'l3-bell', x: 865, y: 96, name: 'Storm Bell Post', kind: 'bell' },
        { id: 'l3-shrine', x: 860, y: 505, name: 'Elder Totem', kind: 'shrine' }
      ],
      switches: [
        { id: 's3-sw', x: 300, y: 505, name: 'South-West Seal' },
        { id: 's3-ne', x: 645, y: 95, name: 'North-East Seal' },
        { id: 's3-se', x: 645, y: 500, name: 'South-East Seal' }
      ],
      pickups: [
        { id: 'p3-oil1', x: 115, y: 235, kind: 'oil' },
        { id: 'p3-oil2', x: 860, y: 300, kind: 'oil' }
      ],
      brambles: [
        { x: 295, y: 120, r: 22 },
        { x: 480, y: 495, r: 24 },
        { x: 655, y: 280, r: 22 }
      ],
      mires: [
        { x: 125, y: 380, r: 44 },
        { x: 830, y: 215, r: 42 },
        { x: 480, y: 135, r: 34 }
      ],
      enemies: [
        {
          id: 'e3-stalker1',
          kind: 'stalker',
          speed: 96,
          radius: 15,
          aggroRadius: 150,
          waypoints: [
            { x: 295, y: 175 },
            { x: 295, y: 440 }
          ]
        },
        {
          id: 'e3-stalker2',
          kind: 'stalker',
          speed: 102,
          radius: 15,
          aggroRadius: 155,
          waypoints: [
            { x: 650, y: 155 },
            { x: 650, y: 445 }
          ]
        },
        {
          id: 'e3-stalker3',
          kind: 'stalker',
          speed: 92,
          radius: 15,
          aggroRadius: 145,
          waypoints: [
            { x: 340, y: 455 },
            { x: 610, y: 455 }
          ]
        }
      ]
    }
  ];

  FogForest.LEVELS = LEVELS;

  FogForest.getLevelById = function getLevelById(id) {
    return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
  };
})(window);
