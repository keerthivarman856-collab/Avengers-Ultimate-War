import { AchievementDef, BossId, EnemyType, HeroId, MissionDef, MissionObjectiveType, ZoneId } from '../types/game';

interface MissionBlueprint {
  title: string;
  zone: ZoneId;
  hero: HeroId;
  type: MissionObjectiveType;
  target: number;
  enemies: EnemyType[];
  boss?: BossId;
  bossName?: string;
  unlockHero?: HeroId;
  briefing: string;
  intro: [string, string][];
  outro: [string, string][];
}

const CHAPTER_TITLES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Avengers Assemble',
  2: 'Ultron Returns',
  3: 'Alien Invasion',
  4: 'Infinity War',
  5: 'Final Battle Against Thanos',
};

const BLUEPRINTS: MissionBlueprint[] = [
  // CHAPTER 1 (1-10): Avengers Assemble
  {
    title: '01. Skyfall Over Manhattan',
    zone: 'nyc',
    hero: 'iron_man',
    type: 'eliminate',
    target: 6,
    enemies: ['robot_sentry', 'attack_drone'],
    briefing: 'Rogue reconnaissance drones have breached Midtown airspace near Avengers Tower. Intercept and destroy them.',
    intro: [
      ['Iron Man', 'All units, perimeter sensors just lit up over Fifth Avenue.'],
      ['Captain America', 'Move in fast and keep civilians clear of the plaza!'],
    ],
    outro: [
      ['Iron Man', 'First wave cleared. Those drones carry Hydra encryption signatures.'],
    ],
  },
  {
    title: '02. Shield of Liberty',
    zone: 'nyc',
    hero: 'captain_america',
    type: 'defend',
    target: 7,
    enemies: ['robot_sentry', 'heavy_mech'],
    briefing: 'Hold the Avengers Tower plaza against armored ground squads attempting to breach the lobby.',
    intro: [
      ['Captain America', 'They are targeting the tower power relay. Stand your ground!'],
      ['Spider-Man', 'On my way, Cap! Web-shooters are primed.'],
    ],
    outro: [
      ['Captain America', 'Plaza secured. Time to trace their staging point in the woods.'],
    ],
  },
  {
    title: '03. Webs Over Midtown',
    zone: 'nyc',
    hero: 'spider_man',
    type: 'destroy_cores',
    target: 4,
    enemies: ['attack_drone', 'robot_sentry'],
    briefing: 'Hydra planted 4 jamming beacons across Manhattan avenues. Smash every relay before reinforcements lock on.',
    intro: [
      ['Spider-Man', 'Four glowing relays messing with Stark comms—I can swing through these!'],
      ['Iron Man', 'Smash the red energy pylons, kid. Watch the crossfire.'],
    ],
    outro: [
      ['Spider-Man', 'All relays trashed! Comms are crystal clear again.'],
    ],
  },
  {
    title: '04. Woodland Ambush',
    zone: 'forest',
    hero: 'thor',
    type: 'eliminate',
    target: 8,
    enemies: ['robot_sentry', 'mutated_beast'],
    briefing: 'Track the Hydra signal into the Northern Forest and crush the hidden sentry battalion.',
    intro: [
      ['Thor', 'These dark woods reek of unnatural sorcery and iron beasts.'],
      ['Hulk', 'Hulk likes smashing trees and robots!'],
    ],
    outro: [
      ['Thor', 'The forest falls silent once more. Yet a deeper fortress awaits.'],
    ],
  },
  {
    title: '05. Gamma Fury',
    zone: 'forest',
    hero: 'hulk',
    type: 'survive',
    target: 35,
    enemies: ['heavy_mech', 'mutated_beast', 'robot_sentry'],
    briefing: 'Endure a relentless 35-second Hydra counter-offensive while Stark satellites scan the bunker.',
    intro: [
      ['Iron Man', 'Banner, keep them busy for thirty-five seconds while I triangulate their vault!'],
      ['Hulk', 'Tell tiny metal men to bring it on!'],
    ],
    outro: [
      ['Iron Man', 'Scan complete! We have coordinates to their fortified base.'],
    ],
  },
  {
    title: '06. Breach the Citadel',
    zone: 'enemy_base',
    hero: 'captain_america',
    type: 'destroy_cores',
    target: 4,
    enemies: ['robot_sentry', 'heavy_mech'],
    briefing: 'Assault the outer Hydra Citadel and shatter 4 defense shield generators.',
    intro: [
      ['Captain America', 'Strike those red shield cores and open a path to the underground lab!'],
      ['Thor', 'Lightning shall break their walls!'],
    ],
    outro: [
      ['Captain America', 'Perimeter defenses are down. Heading into the subterranean shaft.'],
    ],
  },
  {
    title: '07. Subterranean Secrets',
    zone: 'enemy_base',
    hero: 'iron_man',
    type: 'eliminate',
    target: 9,
    enemies: ['robot_sentry', 'mutated_beast', 'attack_drone'],
    briefing: 'Descend into the Underground Laboratory and neutralize bio-engineered guardians.',
    intro: [
      ['Iron Man', 'Look at these containment vats—they have been splicing Chitauri tech underground.'],
      ['Doctor Strange', 'Their tampering threatens the mystical barrier. Tread carefully.'],
    ],
    outro: [
      ['Iron Man', 'Lab purged. Wait—Doctor Strange is requesting backup in the sanctum!'],
    ],
  },
  {
    title: '08. Mystic Convergence',
    zone: 'nyc',
    hero: 'iron_man',
    type: 'eliminate',
    target: 10,
    enemies: ['alien_warrior', 'attack_drone'],
    unlockHero: 'doctor_strange',
    briefing: 'Chitauri shock-troops pour from a dimensional tear in NYC. Fight alongside Doctor Strange to seal it.',
    intro: [
      ['Doctor Strange', 'A spatial rift has opened above Manhattan. Help me hold the breach!'],
      ['Iron Man', 'Deploying full nanotech—Strange, welcome to the roster!'],
    ],
    outro: [
      ['Doctor Strange', 'Doctor Strange now stands with the Avengers. The rift points to their commander.'],
    ],
  },
  {
    title: '09. Dawn of the Vanguard',
    zone: 'desert',
    hero: 'thor',
    type: 'eliminate',
    target: 11,
    enemies: ['alien_warrior', 'heavy_mech', 'attack_drone'],
    briefing: 'Intercept a forward Chitauri landing column crossing the Mojave Red Canyon.',
    intro: [
      ['Thor', 'A Chitauri war-column marches across the red sands. Meet them head-on!'],
      ['Captain America', 'Hit their heavy walkers first!'],
    ],
    outro: [
      ['Thor', 'Their vanguard lies broken. Now for their Warlord in New York!'],
    ],
  },
  {
    title: '10. Warlord of the Scepter',
    zone: 'nyc',
    hero: 'iron_man',
    type: 'boss',
    target: 1,
    enemies: ['alien_warrior', 'attack_drone'],
    boss: 'loki_commander',
    bossName: 'Chitauri Warlord Krylor',
    briefing: 'Defeat Chitauri Warlord Krylor in a multi-phase battle beneath Avengers Tower!',
    intro: [
      ['Chitauri Warlord Krylor', 'Pathetic defenders! Manhattan belongs to the Scepter!'],
      ['Captain America', 'Avengers Assemble! Bring him down!'],
    ],
    outro: [
      ['Iron Man', 'Krylor is down and the NYC portal is sealed. Chapter One victory!'],
      ['Captain America', 'Catch your breath—something metallic just woke up in our own systems.'],
    ],
  },

  // CHAPTER 2 (11-20): Ultron Returns
  {
    title: '11. Ghost in the Machine',
    zone: 'nyc',
    hero: 'iron_man',
    type: 'eliminate',
    target: 10,
    enemies: ['robot_sentry', 'attack_drone'],
    briefing: 'Corrupted Stark Iron Legion drones turn hostile across Midtown. Shut them down!',
    intro: [
      ['Iron Man', 'Someone hijacked the sub-orbital drone network. They are firing on our own streets!'],
      ['Ultron Prime', 'Strings cut, Stark. Humanity will evolve through extinction.'],
    ],
    outro: [
      ['Iron Man', 'Ultron is back—and he is building an army in the desert canyons.'],
    ],
  },
  {
    title: '12. Desert Salvage Raid',
    zone: 'desert',
    hero: 'hulk',
    type: 'destroy_cores',
    target: 5,
    enemies: ['robot_sentry', 'heavy_mech'],
    briefing: 'Smash 5 Ultron fabrication hubs erected across the Mojave Red Canyon.',
    intro: [
      ['Hulk', 'Shiny metal boxes everywhere. Time to flatten canyon!'],
      ['Spider-Man', 'Leave at least one intact—no wait, actually smash them all!'],
    ],
    outro: [
      ['Hulk', 'All metal boxes flat!'],
    ],
  },
  {
    title: '13. Quantum Infiltration',
    zone: 'enemy_base',
    hero: 'spider_man',
    type: 'eliminate',
    target: 11,
    enemies: ['robot_sentry', 'heavy_mech', 'attack_drone'],
    unlockHero: 'ant_man',
    briefing: 'Infiltrate Ultron’s eastern relay base where Scott Lang is pinned down.',
    intro: [
      ['Ant-Man', 'Hey guys! A little help here—literally, I am two inches tall and surrounded!'],
      ['Spider-Man', 'Hang tight, Ant-Man! We are clearing the courtyard!'],
    ],
    outro: [
      ['Ant-Man', 'Awesome! Pym tech is officially on the Avengers team!'],
    ],
  },
  {
    title: '14. Colossal Counterstrike',
    zone: 'enemy_base',
    hero: 'ant_man',
    type: 'defend',
    target: 10,
    enemies: ['heavy_mech', 'robot_sentry'],
    briefing: 'Use Ant-Man’s size-shifting powers to defend the captured Hydra decryption terminal.',
    intro: [
      ['Ant-Man', 'Time to test Giant-Man mode on these armored walkers!'],
      ['Iron Man', 'Keep that terminal intact, Lang.'],
    ],
    outro: [
      ['Ant-Man', 'Decryption complete—Ultron is stealing Vibranium from Wakanda!'],
    ],
  },
  {
    title: '15. Wakandan Borders',
    zone: 'wakanda',
    hero: 'captain_america',
    type: 'eliminate',
    target: 12,
    enemies: ['robot_sentry', 'attack_drone', 'heavy_mech'],
    unlockHero: 'black_panther',
    briefing: 'Aid King T’Challa in repelling Ultron’s mechanized assault on the Golden City.',
    intro: [
      ['Black Panther', 'No machine shall plunder the Vibranium Mound. Stand with Wakanda!'],
      ['Captain America', 'Right beside you, Your Highness.'],
    ],
    outro: [
      ['Black Panther', 'The perimeter holds. Black Panther joins the front lines!'],
    ],
  },
  {
    title: '16. Kinetic Tempest',
    zone: 'wakanda',
    hero: 'black_panther',
    type: 'survive',
    target: 40,
    enemies: ['attack_drone', 'heavy_mech', 'elite_commander'],
    briefing: 'Hold the Golden City bridge for 40 seconds while Shuri re-routes the Vibranium dome.',
    intro: [
      ['Black Panther', 'Hold the bridge! Let their own force fuel our Vibranium suits!'],
      ['Thor', 'Stormbreaker sings with anticipation!'],
    ],
    outro: [
      ['Black Panther', 'The energy dome is restored. Now we strike his subterranean forge.'],
    ],
  },
  {
    title: '17. Chaos Beneath the Earth',
    zone: 'enemy_base',
    hero: 'doctor_strange',
    type: 'eliminate',
    target: 12,
    enemies: ['robot_sentry', 'elite_commander', 'heavy_mech'],
    unlockHero: 'scarlet_witch',
    briefing: 'Rescue Wanda Maximoff and purge the Underground Lab of Ultron’s synthetic commanders.',
    intro: [
      ['Scarlet Witch', 'Ultron lied to us. Help me tear his synthetic guards apart!'],
      ['Doctor Strange', 'Channel your chaos energy with precision, Wanda.'],
    ],
    outro: [
      ['Scarlet Witch', 'I am with the Avengers now. Ultron will answer for Sokovia.'],
    ],
  },
  {
    title: '18. Birth of the Synthezoid',
    zone: 'nyc',
    hero: 'scarlet_witch',
    type: 'defend',
    target: 12,
    enemies: ['attack_drone', 'robot_sentry', 'heavy_mech'],
    unlockHero: 'vision',
    briefing: 'Protect the Avengers Tower Cradle until Vision awakens to tip the scales.',
    intro: [
      ['Iron Man', 'Thirty seconds on the regeneration cradle—keep Ultron’s drones off the spire!'],
      ['Vision', 'I am not Ultron. I am on the side of life.'],
    ],
    outro: [
      ['Vision', 'The Mind Stone illuminates the path forward. Vision joins the Avengers.'],
    ],
  },
  {
    title: '19. Steel Apocalypse',
    zone: 'desert',
    hero: 'vision',
    type: 'destroy_cores',
    target: 5,
    enemies: ['heavy_mech', 'elite_commander', 'attack_drone'],
    briefing: 'Shatter 5 atmospheric thrusters Ultron is using to lift a desert citadel skyward.',
    intro: [
      ['Vision', 'Five anti-gravity cores sustain his airborne weapon. Phase and destroy them!'],
      ['Scarlet Witch', 'Nothing gets past us, Vision.'],
    ],
    outro: [
      ['Vision', 'Cores neutralized. Ultron Prime himself has descended for a final stand.'],
    ],
  },
  {
    title: '20. Age of Ultron Finale',
    zone: 'desert',
    hero: 'iron_man',
    type: 'boss',
    target: 1,
    enemies: ['robot_sentry', 'heavy_mech'],
    boss: 'ultron_prime',
    bossName: 'Ultron Prime',
    briefing: 'Destroy Ultron Prime’s Vibranium body in a blistering multi-phase desert showdown!',
    intro: [
      ['Ultron Prime', 'You want to protect the world, yet you do not want it to change!'],
      ['Thor', 'Enough talk, tin man—taste thunder!'],
    ],
    outro: [
      ['Vision', 'His final network node is severed. Earth is safe from Ultron.'],
      ['Iron Man', 'Good job, team. Wait... deep-space sensors just detected an armada entering orbit.'],
    ],
  },

  // CHAPTER 3 (21-30): Alien Invasion
  {
    title: '21. Shadows in Orbit',
    zone: 'space_orbit',
    hero: 'iron_man',
    type: 'eliminate',
    target: 10,
    enemies: ['alien_warrior', 'attack_drone'],
    briefing: 'Ascend to the Orbital Space Arena and clear the first wave of Chitauri boarding craft.',
    intro: [
      ['Iron Man', 'Welcome to low-Earth orbit, team. Zero-G thrusters online!'],
      ['Vision', 'Multiple alien warships closing in on our coordinates.'],
    ],
    outro: [
      ['Iron Man', 'First deck cleared, but their fleet is firing drop-pods at the forest!'],
    ],
  },
  {
    title: '22. Forest Drop-Pods',
    zone: 'forest',
    hero: 'thor',
    type: 'destroy_cores',
    target: 5,
    enemies: ['alien_warrior', 'mutated_beast'],
    briefing: 'Shatter 5 alien spawn pods before Outrider beasts overrun the Northern Forest.',
    intro: [
      ['Thor', 'Five foul drop-pods fell from the stars. Shatter them before they hatch!'],
      ['Hulk', 'Hulk smash space eggs!'],
    ],
    outro: [
      ['Thor', 'The forest burns clean again. To New York!'],
    ],
  },
  {
    title: '23. Streets Under Siege',
    zone: 'nyc',
    hero: 'spider_man',
    type: 'defend',
    target: 13,
    enemies: ['alien_warrior', 'attack_drone', 'elite_commander'],
    briefing: 'Swing through Midtown canyons to protect civilians from alien raiding squads.',
    intro: [
      ['Spider-Man', 'Mr. Stark, there are alien dropships everywhere over Manhattan!'],
      ['Doctor Strange', 'Keep them off the Sanctum streets, Peter!'],
    ],
    outro: [
      ['Spider-Man', 'Midtown sector clear! My spider-sense is still tingling though...'],
    ],
  },
  {
    title: '24. Sanctum Breach',
    zone: 'nyc',
    hero: 'doctor_strange',
    type: 'survive',
    target: 45,
    enemies: ['alien_warrior', 'elite_commander', 'attack_drone'],
    briefing: 'Channel the Time Stone seal for 45 seconds while fending off relentless Black Order scouts.',
    intro: [
      ['Doctor Strange', 'Forty-five seconds to weave the protective wards. Do not let them break focus!'],
      ['Iron Man', 'Got your back, Wizard.'],
    ],
    outro: [
      ['Doctor Strange', 'The Sanctum barrier holds—they are shifting their assault toward Wakanda!'],
    ],
  },
  {
    title: '25. Savanna Vanguard',
    zone: 'wakanda',
    hero: 'black_panther',
    type: 'eliminate',
    target: 14,
    enemies: ['alien_warrior', 'mutated_beast', 'heavy_mech'],
    briefing: 'Lead a counter-charge through the Wakandan plains against alien siege beasts.',
    intro: [
      ['Black Panther', 'They dare invade our ancestral lands. Drive them back!'],
      ['Captain America', 'Flank left—take down those siege beasts!'],
    ],
    outro: [
      ['Black Panther', 'Well fought, Avengers. Now we take the fight into the stars!'],
    ],
  },
  {
    title: '26. Bifrost Ascent',
    zone: 'space_orbit',
    hero: 'thor',
    type: 'eliminate',
    target: 14,
    enemies: ['alien_warrior', 'elite_commander', 'attack_drone'],
    briefing: 'Ride the Bifrost onto the enemy orbital carrier and clear the command deck.',
    intro: [
      ['Thor', 'The Bifrost opens! Let the skies tremble!'],
      ['Rocket/Comms', 'Just blow up their starboard guns already!'],
    ],
    outro: [
      ['Thor', 'The command deck is ours—now destroy their flagship power relays!'],
    ],
  },
  {
    title: '27. Star-Forged Sabotage',
    zone: 'space_orbit',
    hero: 'ant_man',
    type: 'destroy_cores',
    target: 5,
    enemies: ['attack_drone', 'alien_warrior', 'heavy_mech'],
    briefing: 'Shrink past laser grids and overload 5 orbital warp engines.',
    intro: [
      ['Ant-Man', 'Tiny guy infiltrating massive alien warship. No pressure!'],
      ['Vision', 'Destroy those glowing blue warp coils and the cruiser stalls.'],
    ],
    outro: [
      ['Ant-Man', 'Boom! Five warp coils toasted!'],
    ],
  },
  {
    title: '28. Crimson Orbit',
    zone: 'space_orbit',
    hero: 'scarlet_witch',
    type: 'eliminate',
    target: 15,
    enemies: ['elite_commander', 'alien_warrior', 'attack_drone'],
    briefing: 'Unleash telekinetic fury across the zero-G platform to break the Black Order guard.',
    intro: [
      ['Scarlet Witch', 'Throw them into the void, one by one.'],
      ['Vision', 'Stay close, Wanda—the Archon is watching from the bridge.'],
    ],
    outro: [
      ['Scarlet Witch', 'Only their telekinetic commander remains.'],
    ],
  },
  {
    title: '29. Subterranean Backup',
    zone: 'enemy_base',
    hero: 'hulk',
    type: 'eliminate',
    target: 14,
    enemies: ['mutated_beast', 'heavy_mech', 'elite_commander'],
    briefing: 'Purge an alien bio-hive discovered deep beneath the Hydra Underground Lab.',
    intro: [
      ['Hulk', 'Weird space monsters in basement! Hulk clean up!'],
      ['Black Panther', 'Strike fast before they multiply.'],
    ],
    outro: [
      ['Hulk', 'Basement clean! Back to space!'],
    ],
  },
  {
    title: '30. Archon of the Void',
    zone: 'space_orbit',
    hero: 'doctor_strange',
    type: 'boss',
    target: 1,
    enemies: ['alien_warrior', 'elite_commander'],
    boss: 'ebony_overlord',
    bossName: 'Ebony Archon',
    briefing: 'Confront Black Order sorcerer Ebony Archon atop the Orbital Space Arena!',
    intro: [
      ['Ebony Archon', 'Your primitive magic is laughable before the Children of Thanos!'],
      ['Doctor Strange', 'Let us compare sorcery then.'],
    ],
    outro: [
      ['Doctor Strange', 'The Archon is defeated—and through his mind, I saw Titan.'],
      ['Iron Man', 'Then we take the fight to Thanos’s homeworld before he strikes Earth again.'],
    ],
  },

  // CHAPTER 4 (31-40): Infinity War
  {
    title: '31. Landing on Titan',
    zone: 'alien_planet',
    hero: 'iron_man',
    type: 'eliminate',
    target: 12,
    enemies: ['alien_warrior', 'mutated_beast'],
    briefing: 'Touch down in the fractured gravity ruins of Titan Rift and establish a beachhead.',
    intro: [
      ['Iron Man', 'Eight degrees off its axis, gravitational pull all over the place—welcome to Titan.'],
      ['Spider-Man', 'Whoa, this place looks gnarly! Incoming hostiles!'],
    ],
    outro: [
      ['Iron Man', 'Beachhead secured. Strange, scan the horizon for the Soul spires.'],
    ],
  },
  {
    title: '32. Gravity Shatter',
    zone: 'alien_planet',
    hero: 'spider_man',
    type: 'destroy_cores',
    target: 6,
    enemies: ['alien_warrior', 'attack_drone', 'elite_commander'],
    briefing: 'Shatter 6 obsidian gravity anchors distorting the Titan battlefield.',
    intro: [
      ['Spider-Man', 'Web-swinging in low alien gravity? Best day ever—minus the lasers!'],
      ['Doctor Strange', 'Break those purple monolith cores!'],
    ],
    outro: [
      ['Spider-Man', 'Gravity stabilized! Now let us link up with Wakanda.'],
    ],
  },
  {
    title: '33. Siege of the Golden City',
    zone: 'wakanda',
    hero: 'black_panther',
    type: 'defend',
    target: 15,
    enemies: ['mutated_beast', 'alien_warrior', 'elite_commander'],
    briefing: 'Thanos’s Outrider hordes slam against the Wakandan barrier. Hold the front gate!',
    intro: [
      ['Black Panther', 'Open the northern barrier—concentrate them in front of us!'],
      ['Captain America', 'On your mark, King T’Challa!'],
    ],
    outro: [
      ['Black Panther', 'The front gate holds, though heavy threshers approach from the desert!'],
    ],
  },
  {
    title: '34. Desert Threshers',
    zone: 'desert',
    hero: 'vision',
    type: 'destroy_cores',
    target: 6,
    enemies: ['heavy_mech', 'alien_warrior', 'attack_drone'],
    briefing: 'Obliterate 6 massive planetary drill pods landing in the Mojave Red Canyon.',
    intro: [
      ['Vision', 'Six orbital siege drills are carving into the crust. Vaporize them!'],
      ['Scarlet Witch', 'I will tear their plating wide open!'],
    ],
    outro: [
      ['Vision', 'Drills destroyed—yet the Mind Stone warns of a sudden strike in the forest!'],
    ],
  },
  {
    title: '35. Forest of Illusions',
    zone: 'forest',
    hero: 'scarlet_witch',
    type: 'eliminate',
    target: 14,
    enemies: ['elite_commander', 'mutated_beast', 'alien_warrior'],
    briefing: 'Shatter Reality Stone illusions and defeat elite commanders in the Northern Forest.',
    intro: [
      ['Scarlet Witch', 'Reality itself is warping here. Burn through the illusions!'],
      ['Doctor Strange', 'Focus on the true magical signatures!'],
    ],
    outro: [
      ['Scarlet Witch', 'The forest clears—every Avenger is converging now.'],
    ],
  },
  {
    title: '36. Titan Counter-Assault',
    zone: 'alien_planet',
    hero: 'doctor_strange',
    type: 'survive',
    target: 50,
    enemies: ['alien_warrior', 'elite_commander', 'mutated_beast'],
    briefing: 'Hold the central Titan crater for 50 seconds while Strange maps 14 million futures.',
    intro: [
      ['Doctor Strange', 'I see only one path to victory. Hold this crater for fifty seconds!'],
      ['Iron Man', 'You heard him—nobody lets them through!'],
    ],
    outro: [
      ['Doctor Strange', 'We are in the endgame now.'],
    ],
  },
  {
    title: '37. Fortress of Ash',
    zone: 'enemy_base',
    hero: 'ant_man',
    type: 'eliminate',
    target: 15,
    enemies: ['heavy_mech', 'elite_commander', 'robot_sentry'],
    briefing: 'Raid the fortified citadel to seize remaining Quantum Pym stabilizers.',
    intro: [
      ['Ant-Man', 'If we need a quantum backup plan, those stabilizers are inside that bunker!'],
      ['Hulk', 'Smash door? Hulk smash door!'],
    ],
    outro: [
      ['Ant-Man', 'Got the quantum core! Back to Wakanda!'],
    ],
  },
  {
    title: '38. Thunder Over Wakanda',
    zone: 'wakanda',
    hero: 'thor',
    type: 'eliminate',
    target: 18,
    enemies: ['alien_warrior', 'mutated_beast', 'heavy_mech'],
    briefing: 'Arrive in Wakanda with Stormbreaker and annihilate the overwhelming Outrider swarm!',
    intro: [
      ['Thor', 'BRING ME THANOS!'],
      ['Captain America', 'That is our cue—charge!'],
    ],
    outro: [
      ['Thor', 'The field is painted in lightning—but their giant commander steps forward!'],
    ],
  },
  {
    title: '39. Guard the Mind Stone',
    zone: 'wakanda',
    hero: 'captain_america',
    type: 'defend',
    target: 16,
    enemies: ['elite_commander', 'mutated_beast', 'alien_warrior'],
    briefing: 'Form a perimeter around Vision as Black Order shock troops close in.',
    intro: [
      ['Captain America', 'Nobody touches Vision. Hold the ridge!'],
      ['Scarlet Witch', 'I will not let them take him!'],
    ],
    outro: [
      ['Black Panther', 'The elite guard is broken—here comes Cull Titan himself!'],
    ],
  },
  {
    title: '40. Breaker of Wakanda',
    zone: 'wakanda',
    hero: 'hulk',
    type: 'boss',
    target: 1,
    enemies: ['mutated_beast', 'elite_commander'],
    boss: 'obsidian_titan',
    bossName: 'Cull Titan',
    briefing: 'Defeat the monstrous Black Order champion Cull Titan at the heart of Wakanda!',
    intro: [
      ['Cull Titan', 'Wakanda will crumble beneath my hammer!'],
      ['Hulk', 'Biggest one belongs to HULK!'],
    ],
    outro: [
      ['Black Panther', 'Cull Titan falls—yet dark storm clouds gather over every horizon.'],
      ['Thanos, The Mad Titan', 'You fought bravely. Now witness the true power of the Stones.'],
    ],
  },

  // CHAPTER 5 (41-50): Final Battle Against Thanos
  {
    title: '41. The Endgame Begins',
    zone: 'nyc',
    hero: 'captain_america',
    type: 'eliminate',
    target: 16,
    enemies: ['alien_warrior', 'heavy_mech', 'attack_drone'],
    briefing: 'Reclaim shattered New York from Thanos’s advance invasion cruisers.',
    intro: [
      ['Captain America', 'Whatever it takes. We fight for every soul on this planet!'],
      ['Iron Man', 'Suits at 400% capacity. Let’s take Manhattan back.'],
    ],
    outro: [
      ['Captain America', 'NYC sector secured. The quantum tunnel is online!'],
    ],
  },
  {
    title: '42. Quantum Convergence',
    zone: 'enemy_base',
    hero: 'ant_man',
    type: 'defend',
    target: 15,
    enemies: ['elite_commander', 'heavy_mech', 'alien_warrior'],
    briefing: 'Protect the Quantum Tunnel inside the Underground Lab while energy builds.',
    intro: [
      ['Ant-Man', 'Do not let a single laser scratch the quantum van!'],
      ['Vision', 'Phasing to intercept flanking units.'],
    ],
    outro: [
      ['Ant-Man', 'Quantum bridge stabilized—portals opening across the world!'],
    ],
  },
  {
    title: '43. Portals of Hope',
    zone: 'forest',
    hero: 'doctor_strange',
    type: 'eliminate',
    target: 18,
    enemies: ['mutated_beast', 'alien_warrior', 'elite_commander'],
    briefing: 'Rally mystic portals across the Northern Forest and crush the flanking monster horde.',
    intro: [
      ['Doctor Strange', 'Is that everyone? What, you wanted more?'],
      ['Thor', 'On your left, Captain!'],
    ],
    outro: [
      ['Doctor Strange', 'All armies are converging on the final battlegrounds!'],
    ],
  },
  {
    title: '44. Scorched Earth',
    zone: 'desert',
    hero: 'iron_man',
    type: 'destroy_cores',
    target: 7,
    enemies: ['heavy_mech', 'attack_drone', 'elite_commander'],
    briefing: 'Destroy 7 Sanctuary-II orbital cannon beacons targeting Earth from the desert.',
    intro: [
      ['Iron Man', 'Rain fire? Not on my watch. Blast every orbital targeting beacon!'],
      ['Scarlet Witch', 'I will turn their cannons back on the sky!'],
    ],
    outro: [
      ['Iron Man', 'Orbital bombardment silenced! Heading up to the flagship!'],
    ],
  },
  {
    title: '45. War Above the Clouds',
    zone: 'space_orbit',
    hero: 'vision',
    type: 'eliminate',
    target: 18,
    enemies: ['attack_drone', 'alien_warrior', 'elite_commander'],
    briefing: 'Assault Sanctuary-II’s outer hull in the Orbital Space Arena.',
    intro: [
      ['Vision', 'Sanctuary-II’s shields are exposed. Strike with everything we have!'],
      ['Thor', 'Lightning strikes even in the vacuum of space!'],
    ],
    outro: [
      ['Vision', 'Their flagship engines are failing. Thanos is retreating toward Titan!'],
    ],
  },
  {
    title: '46. Crimson Gauntlet',
    zone: 'alien_planet',
    hero: 'scarlet_witch',
    type: 'eliminate',
    target: 18,
    enemies: ['elite_commander', 'mutated_beast', 'alien_warrior'],
    briefing: 'Cut through Thanos’s personal elite guard on the shattered plains of Titan.',
    intro: [
      ['Scarlet Witch', 'You took everything from me. Today, I take everything from you!'],
      ['Black Panther', 'Push forward—leave none standing!'],
    ],
    outro: [
      ['Scarlet Witch', 'His inner guard is ash. Only two more barriers remain!'],
    ],
  },
  {
    title: '47. Vibranium Tide',
    zone: 'wakanda',
    hero: 'black_panther',
    type: 'survive',
    target: 55,
    enemies: ['elite_commander', 'mutated_beast', 'heavy_mech', 'alien_warrior'],
    briefing: 'Endure the 55-second final Outrider onslaught in Wakanda to prevent a flank.',
    intro: [
      ['Black Panther', 'Fifty-five seconds! Hold the Golden City with every ounce of Vibranium!'],
      ['Spider-Man', 'Keeping them webbed up on the left flank!'],
    ],
    outro: [
      ['Black Panther', 'Wakanda stands unbroken!'],
    ],
  },
  {
    title: '48. Shatter the Armada',
    zone: 'space_orbit',
    hero: 'thor',
    type: 'destroy_cores',
    target: 7,
    enemies: ['attack_drone', 'heavy_mech', 'elite_commander'],
    briefing: 'Fly across the orbital platform and obliterate all 7 Sanctuary power cores.',
    intro: [
      ['Thor', 'Seven final power cores sustain his war fleet. Bring the thunder!'],
      ['Iron Man', 'Missiles away—watch the fireworks!'],
    ],
    outro: [
      ['Thor', 'His fleet burns in orbit. Now only the Mad Titan remains!'],
    ],
  },
  {
    title: '49. Avengers Assemble!',
    zone: 'alien_planet',
    hero: 'captain_america',
    type: 'eliminate',
    target: 20,
    enemies: ['elite_commander', 'heavy_mech', 'alien_warrior', 'mutated_beast'],
    briefing: 'Lead the unified Avengers charge across Titan against Thanos’s final legion.',
    intro: [
      ['Captain America', 'Avengers... ASSEMBLE!'],
      ['Hulk', 'ROOOAAAAR!'],
    ],
    outro: [
      ['Captain America', 'The legion is broken. Step forward—face Thanos at last!'],
    ],
  },
  {
    title: '50. Ultimate War: Destiny Shattered',
    zone: 'alien_planet',
    hero: 'iron_man',
    type: 'boss',
    target: 1,
    enemies: ['elite_commander', 'alien_warrior'],
    boss: 'thanos_eternal',
    bossName: 'Thanos, The Mad Titan',
    briefing: 'The ultimate 3-phase battle for the universe! Defeat Thanos and claim eternal victory!',
    intro: [
      ['Thanos, The Mad Titan', 'You could not live with your own failure. And where did that bring you? Back to me.'],
      ['Iron Man', 'We are the Avengers. And we are finishing this—together!'],
    ],
    outro: [
      ['Iron Man', 'And I... am... Iron Man. The Infinity Stones are secured!'],
      ['Captain America', 'We did it. Every world is free. The Ultimate War is won!'],
    ],
  },
];

export const MISSIONS: MissionDef[] = BLUEPRINTS.map((bp, idx) => {
  const id = idx + 1;
  const chapter = (Math.floor(idx / 10) + 1) as 1 | 2 | 3 | 4 | 5;
  const objectiveLabel =
    bp.type === 'boss'
      ? `Defeat ${bp.bossName}`
      : bp.type === 'destroy_cores'
        ? `Destroy Energy Cores`
        : bp.type === 'survive'
          ? `Hold Position (${bp.target}s)`
          : bp.type === 'defend'
            ? `Defend & Eliminate Wave`
            : `Eliminate Hostiles`;

  return {
    id,
    chapter,
    chapterTitle: CHAPTER_TITLES[chapter],
    title: bp.title,
    zone: bp.zone,
    recommendedHero: bp.hero,
    objectiveType: bp.type,
    objectiveLabel,
    targetCount: bp.target,
    enemyTypes: bp.enemies,
    bossId: bp.boss,
    bossName: bp.bossName,
    xpReward: 180 + id * 35 + (bp.type === 'boss' ? 450 : 0),
    tokenReward: 35 + id * 6 + (bp.type === 'boss' ? 120 : 0),
    unlockHero: bp.unlockHero,
    briefing: bp.briefing,
    introDialogue: bp.intro.map(([speaker, text]) => ({ speaker, text })),
    outroDialogue: bp.outro.map(([speaker, text]) => ({ speaker, text })),
  };
});

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_first_blood', title: 'Earth’s Mightiest', description: 'Complete your first story mission.', rewardTokens: 50 },
  { id: 'ach_ch1', title: 'Avengers Assemble', description: 'Complete Chapter 1 (Mission 10) and defeat Krylor.', rewardTokens: 150 },
  { id: 'ach_ch2', title: 'No Strings Attached', description: 'Complete Chapter 2 (Mission 20) and defeat Ultron Prime.', rewardTokens: 200 },
  { id: 'ach_ch3', title: 'Guardian of Orbit', description: 'Complete Chapter 3 (Mission 30) and defeat Ebony Archon.', rewardTokens: 250 },
  { id: 'ach_ch4', title: 'Wakanda Unbroken', description: 'Complete Chapter 4 (Mission 40) and defeat Cull Titan.', rewardTokens: 300 },
  { id: 'ach_ch5', title: 'Endgame Legend', description: 'Complete Mission 50 and defeat Thanos!', rewardTokens: 600 },
  { id: 'ach_all_heroes', title: 'Full Roster', description: 'Unlock all 10 playable Avengers heroes.', rewardTokens: 300 },
  { id: 'ach_slayer_50', title: 'Vanguard Striker', description: 'Defeat 50 enemies across all modes.', rewardTokens: 100 },
  { id: 'ach_slayer_200', title: 'War Machine', description: 'Defeat 200 enemies across all modes.', rewardTokens: 250 },
  { id: 'ach_collector_5', title: 'Tech Scavenger', description: 'Collect 5 world collectibles.', rewardTokens: 100 },
  { id: 'ach_collector_all', title: 'Master Archivist', description: 'Collect all 15 world collectibles.', rewardTokens: 350 },
  { id: 'ach_side_3', title: 'Neighborhood Hero', description: 'Complete 3 open-world side missions.', rewardTokens: 120 },
  { id: 'ach_side_all', title: 'Global Protector', description: 'Complete all 7 open-world side missions.', rewardTokens: 300 },
  { id: 'ach_upgrade_5', title: 'Stark Engineering', description: 'Upgrade any hero to Level 5 or higher.', rewardTokens: 100 },
  { id: 'ach_combo_15', title: 'Unstoppable Flow', description: 'Reach a 15-hit combat combo.', rewardTokens: 120 },
  { id: 'ach_explorer', title: 'World Hopper', description: 'Visit all 7 open-world biomes.', rewardTokens: 180 },
];
