// Section 4: every design asset the game knows about. If a file with the listed
// name exists under public/assets/<dir>/ (svg, png or webp), the game uses it;
// otherwise components draw a simple placeholder. No code change is needed when
// the designer delivers a file.
export type AssetDir = 'characters' | 'tiles' | 'fx' | 'backgrounds' | 'ui' | 'icons';
export type Priority = 'required' | 'nice';

export interface AssetSpec {
  key: string;
  dir: AssetDir;
  /** Size in px of the 1x canvas (raster files are expected @2x). */
  size: [number, number];
  priority: Priority;
  note: string;
  /** Number of animation frames (sprite strip or _1.._n files). */
  frames?: number;
}

const both = (pose: string, priority: Priority, note: string): AssetSpec[] =>
  (['blue', 'red'] as const).map((c) => ({
    key: `penguin_${c}_${pose}`,
    dir: 'characters',
    size: [128, 128],
    priority,
    note,
  }));

const icon = (key: string): AssetSpec => ({
  key,
  dir: 'icons',
  size: [24, 24],
  priority: 'required',
  note: 'tek renk SVG, fill=currentColor',
});

export const ASSETS: AssetSpec[] = [
  // 4.2 characters
  ...both('idle', 'required', 'ayakta duruş'),
  ...both('ready', 'required', 'sıra geldiğinde'),
  ...both('slide', 'required', 'karın üstü kayma, sağa bakar'),
  {
    key: 'penguin_red_think',
    dir: 'characters',
    size: [128, 128],
    priority: 'required',
    note: 'AI düşünürken',
  },
  ...both('win', 'required', 'sevinç'),
  ...both('panic', 'required', 'düşmeden önce'),
  {
    key: 'penguin_ghost_blue',
    dir: 'characters',
    size: [128, 128],
    priority: 'required',
    note: 'hayalet, kod %40 opak çizer',
  },
  {
    key: 'penguin_ghost_red',
    dir: 'characters',
    size: [128, 128],
    priority: 'required',
    note: 'hayalet, kod %40 opak çizer',
  },
  ...both('blink', 'nice', 'göz kırpma'),
  {
    key: 'penguin_red_smug',
    dir: 'characters',
    size: [128, 128],
    priority: 'nice',
    note: 'puan ≥ +10',
  },
  // Fok (seal) level: same poses, used instead of the penguin when that side is Fok.
  ...(
    [
      ['red', ['idle', 'ready', 'slide', 'think', 'win', 'panic', 'smug', 'blink']],
      ['blue', ['idle', 'ready', 'slide', 'win', 'panic', 'blink']],
    ] as const
  ).flatMap(([c, poses]) =>
    poses.map((pose): AssetSpec => ({
      key: `seal_${c}_${pose}`,
      dir: 'characters',
      size: [128, 128],
      priority: 'nice',
      note: 'fok, yoksa penguen çizilir',
    })),
  ),
  ...(['blue', 'red'] as const).map((c): AssetSpec => ({
    key: `seal_ghost_${c}`,
    dir: 'characters',
    size: [128, 128],
    priority: 'nice',
    note: 'fok hayaleti',
  })),
  // 4.3 tiles
  { key: 'tile_ice_1', dir: 'tiles', size: [96, 96], priority: 'required', note: 'sağlam buz' },
  {
    key: 'tile_ice_2',
    dir: 'tiles',
    size: [96, 96],
    priority: 'nice',
    note: 'sağlam buz varyasyon',
  },
  {
    key: 'tile_ice_3',
    dir: 'tiles',
    size: [96, 96],
    priority: 'nice',
    note: 'sağlam buz varyasyon',
  },
  {
    key: 'tile_crack',
    dir: 'tiles',
    size: [96, 96],
    priority: 'required',
    note: 'çatlama ~300 ms',
    frames: 3,
  },
  { key: 'tile_hole', dir: 'tiles', size: [96, 96], priority: 'required', note: 'kırık karo' },
  {
    key: 'tile_target',
    dir: 'tiles',
    size: [96, 96],
    priority: 'required',
    note: 'yasal hedef işareti',
  },
  {
    key: 'path_dot',
    dir: 'tiles',
    size: [24, 24],
    priority: 'required',
    note: 'kayma yolu noktası',
  },
  {
    key: 'board_frame',
    dir: 'tiles',
    size: [96, 96],
    priority: 'nice',
    note: '9-slice, köşe 48 px',
  },
  {
    key: 'fx_splash',
    dir: 'fx',
    size: [192, 192],
    priority: 'required',
    note: 'su sıçraması',
    frames: 4,
  },
  { key: 'fx_ice_chips', dir: 'fx', size: [96, 96], priority: 'nice', note: 'buz parçacıkları' },
  // 4.4 backgrounds
  {
    key: 'bg_game',
    dir: 'backgrounds',
    size: [1920, 1080],
    priority: 'required',
    note: 'oyun sahnesi, ortası sade',
  },
  {
    key: 'bg_menu',
    dir: 'backgrounds',
    size: [1920, 1080],
    priority: 'required',
    note: 'menü sahnesi',
  },
  {
    key: 'bg_layer_far',
    dir: 'backgrounds',
    size: [1920, 1080],
    priority: 'nice',
    note: 'paralaks uzak',
  },
  {
    key: 'bg_layer_near',
    dir: 'backgrounds',
    size: [1920, 1080],
    priority: 'nice',
    note: 'paralaks yakın',
  },
  { key: 'fx_snowflake', dir: 'fx', size: [16, 16], priority: 'nice', note: 'kar tanesi' },
  {
    key: 'bg_aurora',
    dir: 'backgrounds',
    size: [1920, 540],
    priority: 'nice',
    note: 'kutup ışıkları',
  },
  // 4.5 UI
  { key: 'logo', dir: 'ui', size: [640, 240], priority: 'required', note: 'yazı logo' },
  {
    key: 'card_level_yavru',
    dir: 'ui',
    size: [256, 256],
    priority: 'required',
    note: 'tüylü yavru',
  },
  {
    key: 'card_level_penguen',
    dir: 'ui',
    size: [256, 256],
    priority: 'required',
    note: 'aksesuarsız penguen',
  },
  {
    key: 'card_level_imparator',
    dir: 'ui',
    size: [256, 256],
    priority: 'required',
    note: 'taçlı imparator',
  },
  {
    key: 'card_level_fok',
    dir: 'ui',
    size: [256, 256],
    priority: 'required',
    note: 'başında zar taşıyan fok',
  },
  {
    key: 'badge_turn_player',
    dir: 'ui',
    size: [64, 64],
    priority: 'required',
    note: 'atkılı portre',
  },
  { key: 'badge_turn_ai', dir: 'ui', size: [64, 64], priority: 'required', note: 'bereli portre' },
  { key: 'howto_1', dir: 'ui', size: [320, 200], priority: 'required', note: 'kayma' },
  { key: 'howto_2', dir: 'ui', size: [320, 200], priority: 'required', note: 'çatlama' },
  { key: 'howto_3', dir: 'ui', size: [320, 200], priority: 'required', note: 'hapsolma' },
  { key: 'title_win', dir: 'ui', size: [640, 160], priority: 'nice', note: 'kutlama şeridi' },
  { key: 'title_lose', dir: 'ui', size: [640, 320], priority: 'nice', note: 'delikten ayaklar' },
  {
    key: 'panel_frame',
    dir: 'ui',
    size: [384, 384],
    priority: 'nice',
    note: '9-slice, köşe 96 px',
  },
  {
    key: 'modal_frame',
    dir: 'ui',
    size: [384, 384],
    priority: 'nice',
    note: '9-slice, köşe 96 px',
  },
  {
    key: 'btn_texture',
    dir: 'ui',
    size: [512, 512],
    priority: 'nice',
    note: 'guaj dokusu, tekrarlanan',
  },
  // 4.6 icons
  ...['icon_undo', 'icon_restart', 'icon_home', 'icon_help'].map(icon),
  ...['icon_brain', 'icon_ghost', 'icon_map'].map(icon),
  ...[
    'icon_play',
    'icon_pause',
    'icon_step',
    'icon_step_back',
    'icon_fast_forward',
    'icon_rewind',
  ].map(icon),
  ...['icon_scissors', 'icon_node', 'icon_depth', 'icon_clock'].map(icon),
];
