"use strict";
// Shared by the library and by the editor, which only has the installed effects.
// First match is the default section. Other matches also work as search filters.
window.EffectTypes=(()=>{
  // Curated in display order, independent of the language and catalogue numbers.
  const cells=[
    "k_holoCube","k_crescentBubbles","s_tommy_gun_scatter",
    "s_seq_zeus_burst","s_seq_zeus_intro","s_seq_zeus_multi","s_seq_zeus_bg","s_seq_frame_asia",
    "s_bg_wild_lock","s_bg_wild_meteor","s_bg_symbol_win_glitch_lock",
    "s_bg_wild_tesla_charge","s_bg_wild_step","s_bg_symbol_win_tesla_pulse",
    "s_bg_pulsating_frame_2","s_bg_toon_gacha_card_reveal"
  ];
  const impact=[
    "stars","k_mergeFlash","k_swordBuff","k_thunder",
    "k_vortexArc","k_vortexFire","k_vortexWater","k_vortexVolt",
    "k_iceCube","k_darkSmoke","k_blastPurple","k_hitBigDust","k_iceSummon","k_gemShatter",
    "s_merge_swirl","s_nova","s_seq_explosion_catrina","s_seq_explosion_catrina2",
    "s_seq_explosion_mexico","s_seq_explosion_asia","s_wild_forge_strike","s_seq_zeus_burst",
    "s_bg_wild_black_hole","s_bg_wild_slam","s_bg_wild_paint_splash",
    "s_bg_symbol_win_amethyst_shatter","s_bg_symbol_win_divine_strike",
    "s_bg_symbol_win_firecracker_fortune","s_bg_symbol_win_hellfire","s_bg_symbol_win_orbit_collapse",
    "s_bg_symbol_win_royal_gleam_high","s_bg_symbol_win_royal_gleam_low","s_bg_symbol_win_sun_heartbeat",
    "s_bg_big_win_thunder_jackpot","s_bg_explode","s_bg_toon_critical_impact_frame",
    "s_bg_toon_swirl_charge","s_bg_toon_slash_combo","s_bg_toon_hit",
    "s_bg_rift_amber_break","s_bg_rift_binary_fall","s_bg_rift_jade_gate","s_bg_rift_null_tide",
    "s_bg_rift_rift_hook","s_bg_rift_solar_well","s_bg_rift_sun_saber","s_bg_rift_storm_fork",
    "s_bg_rift_winterglass","s_bg_rift_viper_claw","s_bg_gyra_triple_combo","s_bg_tap_ripple",
    "s_street_fire_a3","s_street_vortex"
  ];
  // Custom_VFX: effects made for this site, grouped by what they show. [id, RU, EN, UK, effects in display order]
  const custom=[
    ["fire","Огонь","Fire","Вогонь","s_el_fire_ring s_el_fire_frame s_el_fire_strip s_el_fire_camp s_el_fire_pillar s_el_fire_burst s_el_fire_shot s_el_fire_impact s_el_fire_puff s_el_fire_wave s_el_fire_dash s_el_fire_bowl s_el_fire_jet s_el_fire_slash"],
    ["vortex","Вихри","Vortices","Вихори","s_el_fire_spiral s_el_fire_vortex s_el_wind_vortex s_el_wind_swirl s_street_vortex s_street_fire_a3"],
    ["air","Воздух","Air","Повітря","s_el_wind_crescent s_el_wind_wisp"],
    ["water","Вода","Water","Вода","s_el_water_ring s_el_water_crown s_el_water_fall"],
    ["volt","Молния","Lightning","Блискавка","s_el_lightning_orb s_el_lightning_spiral"],
    ["smoke","Дым","Smoke","Дим","s_el_dust_landing s_el_smoke_puff s_el_smoke_trail s_el_smoke_curl"],
    ["sparks","Искры","Sparks","Іскри","s_el_spark_burst s_el_spark_hit s_el_spark_halo s_el_spark_tristar s_el_spark_fountain"],
    ["energy","Энергия","Energy","Енергія","s_el_energy_nova s_el_energy_slash s_el_energy_star s_el_energy_coil s_el_energy_ground s_el_energy_wave s_el_energy_flourish"],
    ["comic","Комикс","Comic","Комікс","s_el_comic_boom"],
    ["symbols","Символы","Symbols","Символи","s_coin_studio s_seq_sym_anubis s_seq_sym_dragon s_seq_land_anubis s_seq_land_dragon"],
    ["transition","Переходы","Transitions","Переходи","s_el_transition_smoke s_el_transition_vortex s_el_transition_streaks s_el_transition_spiral s_el_transition_flash s_el_transition_crescents"]
  ].map(([id,ru,en,uk,keys])=>({id,labels:[ru,en,uk],keys:keys.split(" ")}));
  const customOf=new Map(custom.flatMap(g=>g.keys.map(k=>[k,g])));
  const elements=custom.flatMap(g=>g.keys);
  const curated={elements,cells,impact};
  const types=[
    ["elements","Custom_VFX","Custom_VFX","Custom_VFX"],
    ["cells","Ячейки","Cells","Комірки"],
    ["impact","Импакт","Impact","Імпакт"],
    ["fire","Огонь","Fire","Вогонь"],
    ["vortex","Вихри","Vortices","Вихори"],
    ["volt","Молнии","Lightning","Блискавки"],
    ["coins","Монеты","Coins","Монети"],
    ["light","Свет","Light","Світло"],
    ["smoke","Дым","Smoke","Дим"],
    ["burst","Взрывы","Bursts","Вибухи"],
    ["water","Вода и лёд","Water & ice","Вода й лід"],
    ["nature","Природа","Nature","Природа"],
    ["magic","Магия","Magic","Магія"],
    ["combat","Бой","Combat","Бій"],
    ["move","Движение","Motion","Рух"],
    ["cell","Символы","Symbols","Символи"],
    ["reel","Барабаны","Reels","Барабани"],
    ["win","Выигрыш","Wins","Виграш"],
    ["bg","Фоны","Backgrounds","Фони"],
    ["other","Прочее","Other","Інше"]
  ];
  const tags=new Map();
  function add(type,ids){
    for(const id of ids.split(/\s+/)){
      if(!tags.has(id))tags.set(id,new Set());
      tags.get(id).add(type);
    }
  }
  add("vortex","s_street_vortex s_street_fire_a3 k_vortexFire k_vortexWater k_vortexVolt k_vortexArc k_orbSwirl k_leafWhirl s_merge_swirl");
  // Procedural effects with their own shape, colour and detail controls (editor/js/elements.js).
  const el=id=>id.split(" ").map(k=>"s_el_"+k).join(" ");
  add("elements",el("fire_shot fire_impact fire_puff fire_wave fire_dash fire_bowl fire_jet fire_spiral fire_slash fire_burst fire_vortex fire_pillar fire_camp fire_strip fire_ring fire_frame water_ring water_crown water_fall lightning_orb lightning_spiral wind_swirl wind_crescent wind_vortex wind_wisp spark_halo dust_landing spark_burst spark_hit energy_nova energy_slash energy_star comic_boom transition_smoke transition_vortex transition_streaks"));
  add("fire",el("fire_shot fire_impact fire_puff fire_wave fire_dash fire_bowl fire_jet fire_spiral fire_slash fire_burst fire_vortex fire_pillar fire_camp fire_strip fire_ring fire_frame"));
  add("water",el("water_ring water_crown water_fall"));add("volt",el("lightning_orb lightning_spiral"));add("nature",el("wind_swirl wind_crescent wind_vortex wind_wisp"));
  add("smoke",el("dust_landing transition_smoke"));add("burst",el("spark_burst spark_hit spark_halo fire_burst comic_boom"));
  add("magic",el("energy_nova energy_slash energy_star"));add("vortex",el("transition_vortex wind_swirl"));
  add("coins","s_coin_studio s_flying_coins");
  add("fire","s_project_22_07 s_untitled_project");
  add("water","s_particles");
  add("combat","s_tommy_gun_scatter");
  add("fire","fire toon toonIdle toonPerim toonIgnite toonBurst toonImplode blast k_meteor k_orbFire k_vortexFire k_fireFrame s_street_fire_a3 s_comet_shower s_wild_forge_strike s_seq_trail_win s_seq_trail_shot");
  add("volt","electric k_thunder k_vortexVolt k_swordBuff s_beam_laser_sweep s_pulse_cannon");
  add("water","k_orbWater k_orbBubble k_orbSwirl k_vortexWater k_iceCube k_iceSummon k_crescentBubbles");
  add("nature","k_orbWind k_orbSlime k_leafWhirl k_crystalBloom");
  add("light","glint stars aura k_mergeFlash k_holoCube k_heartOrbit s_rays_from_point s_fountain_of_sparks s_beam_laser_sweep");
  add("smoke","puff k_darkSmoke k_hitDustRing k_hitBigDust k_iceSummon k_crescentBubbles");
  add("burst","pop crack dissolve k_cubeBlast k_blastPurple k_gemShatter s_nova s_seq_explosion_asia s_seq_explosion_mexico s_seq_explosion_catrina s_seq_explosion_catrina2 s_seq_zeus_burst toonBurst toonImplode blast");
  add("magic","k_darkEye k_runeCircle k_scar k_darkSmoke k_orbPink k_debuffMark k_arrowBuff k_vortexArc k_orbFire k_orbWater k_orbBubble k_orbSwirl k_orbWind k_orbSlime s_nova");
  add("combat","slash k_bladeHit k_swordBuff k_hitDustRing k_hitBigDust s_wild_forge_strike s_pulse_cannon s_seq_trail_shot");
  add("move","tfDrop tfSide tfZoom tfFloat tfJelly tfFlipY tfFlipX tfTilt tfSpinIn tfPopOut k_arrowUp");
  add("cell","k_unlock s_seq_land_anubis s_seq_land_dragon s_seq_sym_anubis s_seq_sym_dragon glint pop puff slash crack dissolve stars aura");
  add("reel","s_seq_frame_asia s_seq_spin_dragon s_seq_zeus_intro s_seq_zeus_multi");
  add("win","s_level_up s_seq_trail_win s_seq_zeus_multi s_fountain_of_sparks");
  add("bg","s_seq_zeus_bg");
  const groups={
    "Wilds":"cell","Win Symbols":"cell","Big Wins":"win","Backgrounds":"bg",
    "Reel Anticipation":"reel","Smoke & Steam":"smoke","Shatter & Time":"burst",
    "Character and Combat":"combat","Isometric RPG":"combat"
  };
  const rules={
    coins:/coins|money-rain|royal-treasury|plinko|dig-up-treasure/,
    vortex:/vortex|black-hole|swirl|spiral|tornado|whirlwind|sinkhole|orbit-collapse/,
    volt:/lightning|tesla|thunder|storm|static-aura|overcharge|overload/,
    fire:/hellfire|fireball|embers|meteor|magma|comet|solar-well/,
    water:/water|frost|cold-vortex|winterglass|tide|rainy|ripple|splash/,
    nature:/sakura|vine|glade|earth-fissure|toxic-pool/,
    smoke:/smoke|steam|mist/,
    burst:/explode|explosion|shatter|burst|firework|firecracker|amber-break|fissure/,
    light:/glow|shine|rays|light|gleam|sparks|spark-cascade|shimmer|bokeh|sunbeam|sun-heartbeat|sun-saber|firefly|holy-aura/,
    move:/velocity|bounce|dash|trail|bone-following|move-command|grapple|boomerang|launch|step/,
    win:/loot|level-up|gacha|firework|coins|treasure|confetti|shimmering-gems|plinko/,
    magic:/arcane|rift-|magic|heal|summon|aura|wisps|energy|elemental|shield|orb-pickup|sigil|gate|void/,
    combat:/blade|slam|strike|thud|impact|slash|hit|punch|combo|bullet|missiles|claw|blow|saber/,
    cell:/pulsating-frame|gacha|tap-ripple|button-glow/
  };
  function classify(key,bg){
    const sections=Object.keys(curated).filter(id=>curated[id].includes(key));
    const set=new Set(tags.get(key));
    const id=bg?.id||key.replace(/^s_bg_/,"").replaceAll("_","-").toLowerCase();
    if(bg||!set.size){
      if(bg?.cat==="Backgrounds")set.add("bg");
      for(const [type,re] of Object.entries(rules))if(re.test(id))set.add(type);
      if(groups[bg?.cat]&&(groups[bg.cat]!=="combat"||!set.size))set.add(groups[bg.cat]);
    }
    // A curated home takes priority without removing the other searchable tags.
    return sections.length||set.size?[...sections,...set]:["other"];
  }
  return {types,classify,curated,custom,customOf};
})();
