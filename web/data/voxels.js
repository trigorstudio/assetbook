/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */
window.VOXEL_MANIFEST = {
  "name": "ASSET BOOK",
  "kind": "voxel",
  "stage": {
    "width": 320,
    "height": 180
  },
  "texture": "16x16",
  "stats": {
    "blocks": 24
  },
  "blocks": [
    {
      "id": "bedrock",
      "name": "Bedrock",
      "pattern": "noise",
      "tags": [
        "terrain",
        "deep",
        "unbreakable"
      ],
      "description": "The indestructible floor of the world.",
      "palette": {
        "base": "#5c5f63",
        "shade": "#3f4245",
        "light": "#777b80",
        "accent": "#303336"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/bedrock",
      "metaFile": "assets/voxels/bedrock/meta.json"
    },
    {
      "id": "bricks",
      "name": "Bricks",
      "pattern": "bricks",
      "tags": [
        "build",
        "clay",
        "village"
      ],
      "description": "Fired clay courses, the village mason's choice.",
      "palette": {
        "base": "#a5583f",
        "shade": "#7f3f2d",
        "light": "#c07a5a",
        "accent": "#d9cdbb"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/bricks",
      "metaFile": "assets/voxels/bricks/meta.json"
    },
    {
      "id": "coal-ore",
      "name": "Coal Ore",
      "pattern": "ore",
      "tags": [
        "ore",
        "fuel",
        "underground"
      ],
      "description": "Dark seams in stone, the first fuel of a new save.",
      "palette": {
        "base": "#8f9499",
        "shade": "#6f7478",
        "light": "#a9adb1",
        "accent": "#2f3237"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/coal-ore",
      "metaFile": "assets/voxels/coal-ore/meta.json"
    },
    {
      "id": "cobblestone",
      "name": "Cobblestone",
      "pattern": "cobble",
      "tags": [
        "terrain",
        "stone",
        "build"
      ],
      "description": "Broken stone chunks mortared together, the first shelter material.",
      "palette": {
        "base": "#8a8f94",
        "shade": "#63686d",
        "light": "#a2a7ac",
        "accent": "#565b60"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/cobblestone",
      "metaFile": "assets/voxels/cobblestone/meta.json"
    },
    {
      "id": "diamond-ore",
      "name": "Diamond Ore",
      "pattern": "ore",
      "tags": [
        "ore",
        "gem",
        "rare"
      ],
      "description": "Blue glints at the bottom of the world.",
      "palette": {
        "base": "#8f9499",
        "shade": "#6f7478",
        "light": "#a9adb1",
        "accent": "#5fe8d8"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/diamond-ore",
      "metaFile": "assets/voxels/diamond-ore/meta.json"
    },
    {
      "id": "dirt",
      "name": "Dirt",
      "pattern": "noise",
      "tags": [
        "terrain",
        "dirt",
        "overworld"
      ],
      "description": "Plain packed earth, the volume filler of every build.",
      "palette": {
        "base": "#8a6544",
        "shade": "#6b4c33",
        "light": "#a37c55",
        "accent": "#76563a"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/dirt",
      "metaFile": "assets/voxels/dirt/meta.json"
    },
    {
      "id": "emerald-ore",
      "name": "Emerald Ore",
      "pattern": "ore",
      "tags": [
        "ore",
        "gem",
        "village"
      ],
      "description": "Mountain gems traded by wandering villagers.",
      "palette": {
        "base": "#8f9499",
        "shade": "#6f7478",
        "light": "#a9adb1",
        "accent": "#37d16a"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/emerald-ore",
      "metaFile": "assets/voxels/emerald-ore/meta.json"
    },
    {
      "id": "glowstone",
      "name": "Glowstone",
      "pattern": "glow",
      "tags": [
        "light",
        "nether",
        "lamp"
      ],
      "description": "A lump of warm light for ceilings and lanterns.",
      "palette": {
        "base": "#d9a94a",
        "shade": "#b07f2c",
        "light": "#ffe08a",
        "accent": "#fff3c4"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/glowstone",
      "metaFile": "assets/voxels/glowstone/meta.json"
    },
    {
      "id": "gold-ore",
      "name": "Gold Ore",
      "pattern": "ore",
      "tags": [
        "ore",
        "metal",
        "underground"
      ],
      "description": "Bright flakes worth a fortune in trading halls.",
      "palette": {
        "base": "#8f9499",
        "shade": "#6f7478",
        "light": "#a9adb1",
        "accent": "#f2cb4b"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/gold-ore",
      "metaFile": "assets/voxels/gold-ore/meta.json"
    },
    {
      "id": "grass-block",
      "name": "Grass Block",
      "pattern": "grass",
      "tags": [
        "terrain",
        "grass",
        "overworld"
      ],
      "description": "The classic top layer: green turf over dirt, ready to plant a world.",
      "palette": {
        "base": "#6a9c3f",
        "shade": "#4e7a2e",
        "light": "#86bf52",
        "accent": "#7a5a3a"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/grass-block",
      "metaFile": "assets/voxels/grass-block/meta.json"
    },
    {
      "id": "gravel",
      "name": "Gravel",
      "pattern": "gravel",
      "tags": [
        "terrain",
        "loose",
        "path"
      ],
      "description": "Pebble mix for paths, riverbeds and suspicious collapses.",
      "palette": {
        "base": "#9a958c",
        "shade": "#777268",
        "light": "#b0aaa0",
        "accent": "#615d55"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/gravel",
      "metaFile": "assets/voxels/gravel/meta.json"
    },
    {
      "id": "ice",
      "name": "Ice",
      "pattern": "ice",
      "tags": [
        "terrain",
        "winter",
        "slippery"
      ],
      "description": "Frozen blue panes, slick to walk on.",
      "palette": {
        "base": "#a9dcf0",
        "shade": "#7fbfd9",
        "light": "#dff4ff",
        "accent": "#eafaff"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/ice",
      "metaFile": "assets/voxels/ice/meta.json"
    },
    {
      "id": "iron-ore",
      "name": "Iron Ore",
      "pattern": "ore",
      "tags": [
        "ore",
        "metal",
        "underground"
      ],
      "description": "Pinkish nuggets that become tools and rails.",
      "palette": {
        "base": "#8f9499",
        "shade": "#6f7478",
        "light": "#a9adb1",
        "accent": "#d8b79a"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/iron-ore",
      "metaFile": "assets/voxels/iron-ore/meta.json"
    },
    {
      "id": "lava",
      "name": "Lava",
      "pattern": "liquid",
      "tags": [
        "fluid",
        "danger",
        "nether"
      ],
      "description": "Molten rock that lights caves and ends runs.",
      "palette": {
        "base": "#e8621f",
        "shade": "#b93f10",
        "light": "#ffb13d",
        "accent": "#ffd76a"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/lava",
      "metaFile": "assets/voxels/lava/meta.json"
    },
    {
      "id": "mossy-cobblestone",
      "name": "Mossy Cobblestone",
      "pattern": "mossy",
      "tags": [
        "build",
        "ruins",
        "stone"
      ],
      "description": "Old cobble with moss creeping through the seams.",
      "palette": {
        "base": "#8a8f94",
        "shade": "#63686d",
        "light": "#a2a7ac",
        "accent": "#5f8a3f"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/mossy-cobblestone",
      "metaFile": "assets/voxels/mossy-cobblestone/meta.json"
    },
    {
      "id": "oak-log",
      "name": "Oak Log",
      "pattern": "log",
      "tags": [
        "wood",
        "oak",
        "nature"
      ],
      "description": "Bark outside, growth rings on the cut face.",
      "palette": {
        "base": "#6f5233",
        "shade": "#543d25",
        "light": "#8a6a45",
        "accent": "#b08a57"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/oak-log",
      "metaFile": "assets/voxels/oak-log/meta.json"
    },
    {
      "id": "oak-planks",
      "name": "Oak Planks",
      "pattern": "planks",
      "tags": [
        "build",
        "wood",
        "oak"
      ],
      "description": "Sawn boards, the warm wall of every starter cabin.",
      "palette": {
        "base": "#b08a57",
        "shade": "#8a6a3f",
        "light": "#c9a26a",
        "accent": "#6f5233"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/oak-planks",
      "metaFile": "assets/voxels/oak-planks/meta.json"
    },
    {
      "id": "obsidian",
      "name": "Obsidian",
      "pattern": "obsidian",
      "tags": [
        "terrain",
        "volcanic",
        "portal"
      ],
      "description": "Black glass cooled from lava, portal-grade.",
      "palette": {
        "base": "#241c33",
        "shade": "#171122",
        "light": "#413263",
        "accent": "#7a5cff"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/obsidian",
      "metaFile": "assets/voxels/obsidian/meta.json"
    },
    {
      "id": "redstone-ore",
      "name": "Redstone Ore",
      "pattern": "ore",
      "tags": [
        "ore",
        "circuit",
        "underground"
      ],
      "description": "Glowing red dust that powers every contraption.",
      "palette": {
        "base": "#8f9499",
        "shade": "#6f7478",
        "light": "#a9adb1",
        "accent": "#e0413a"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/redstone-ore",
      "metaFile": "assets/voxels/redstone-ore/meta.json"
    },
    {
      "id": "sand",
      "name": "Sand",
      "pattern": "sand",
      "tags": [
        "terrain",
        "desert",
        "beach"
      ],
      "description": "Fine pale grains, falls if nothing holds it up.",
      "palette": {
        "base": "#e0d3a1",
        "shade": "#c4b483",
        "light": "#f0e6bb",
        "accent": "#b3a273"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/sand",
      "metaFile": "assets/voxels/sand/meta.json"
    },
    {
      "id": "snow",
      "name": "Snow Block",
      "pattern": "snow",
      "tags": [
        "terrain",
        "winter",
        "cold"
      ],
      "description": "Packed white powder for tundra roofs and drifts.",
      "palette": {
        "base": "#f2f7fb",
        "shade": "#d7e3ec",
        "light": "#ffffff",
        "accent": "#c9d8e4"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/snow",
      "metaFile": "assets/voxels/snow/meta.json"
    },
    {
      "id": "stone",
      "name": "Stone",
      "pattern": "noise",
      "tags": [
        "terrain",
        "stone",
        "overworld"
      ],
      "description": "Grey bedrock of mountains and caves, mined by the stack.",
      "palette": {
        "base": "#8f9499",
        "shade": "#6f7478",
        "light": "#a9adb1",
        "accent": "#5f6468"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/stone",
      "metaFile": "assets/voxels/stone/meta.json"
    },
    {
      "id": "tnt",
      "name": "TNT",
      "pattern": "tnt",
      "tags": [
        "explosive",
        "red",
        "classic"
      ],
      "description": "Red blocks with a warning band. Handle with redstone.",
      "palette": {
        "base": "#d8402f",
        "shade": "#a32a1e",
        "light": "#ff6a55",
        "accent": "#f2e9d8"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/tnt",
      "metaFile": "assets/voxels/tnt/meta.json"
    },
    {
      "id": "water",
      "name": "Water",
      "pattern": "liquid",
      "tags": [
        "fluid",
        "ocean",
        "swim"
      ],
      "description": "Endless blue volume, flowing down every slope.",
      "palette": {
        "base": "#3f76d6",
        "shade": "#2b569f",
        "light": "#6fa0f0",
        "accent": "#8fc0ff"
      },
      "stage": "320x180",
      "texture": "16x16",
      "path": "assets/voxels/water",
      "metaFile": "assets/voxels/water/meta.json"
    }
  ]
};
