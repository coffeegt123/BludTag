BLUDTAG - READY TO RUN
========================

HOW TO PLAY (v43 - no .bat, no server, no folder picker)
  1. Unzip the whole folder (Extract All - do not run it from inside the zip).
  2. Double-click index.html, click "PLAY ON PC (WASD)".
  WASD move, mouse look, Space jump, Shift sprint, T join a room, P the computer menu (owner/dev/mod tools too), Esc menu.
  The maps, models and sounds are packed as small numbered .js files inside the maps / models / sounds folders (a page
  opened from disk can only load files that way, so the original .glb/.png/.wav files are not included). The first load takes a while because the maps are big.
  If you see a plain brown/green fallback forest instead of the real map, something blocked the data files:
  turn off the ad blocker for the page (Opera GX: the shield icon) or try Chrome / Edge.
  - The game code runs from bludtag.bundle.js (all of js/ in one file). If you EDIT anything in js/, rebuild it:
    npm i esbuild  then  node build-bundle.mjs
  - Owner / dev / mod ID: press P > ID, copy the 8 characters into my-ids.js, save, refresh. (This copy makes its own
    ID, so your old one will not show up until you add the new one.)
  - Not available without a server: camera photo upload and the ban / report / gift mailboxes (skipped quietly).
    Multiplayer rooms still work. The Quest-over-USB setup (start.bat / quest.bat) was removed; it needs a server.

OLD NOTES FROM EARLIER VERSIONS (the start.bat / quest.bat lines below no longer apply)

PLAY ON PC (WASD)
  1. Double-click start.bat   (leave the black window open)
  2. Your browser opens the game. Click "PLAY ON PC (WASD)".
  WASD move, mouse look, Space jump, Shift sprint, T join a room, P the computer menu (owner/dev/mod tools too), Esc menu.
  First load is slow (big maps).

PLAY ON QUEST
  1. Double-click start.bat and leave it open.
  2. Plug the Quest in over USB (developer mode on), accept the USB debugging prompt.
  3. Double-click quest.bat (needs adb), then open http://localhost:8080 in the Quest browser
     and tap ENTER VR.

MULTIPLAYER
  Everyone needs to reach the game over https/localhost. Join the same room code
  (T on PC, the stump computer in VR, or open http://localhost:8080/?room=CODE).
  Online lobbies are separate from the original NosMonke game (own prefix "bludtag-bt1" in js/net.js).

YOUR OWNER ID
  Open js/ident.js and put your own 8-character ID (shown on the in-game computer's ID page,
  on PC: press P, then arrow down to ID) in OWNER_IDS if you want owner/ban tools. It is empty right now.

CHRISTMAS UPDATE (v9)
  Snow falls around you and settles on the ground, a pale winter sky, candy-cane poles with fairy lights round the stump,
  little lit trees over the forest, lights and a snow cap on the computer (its screen is red / white / gold with a
  countdown), and four Christmas sticks in the wardrobe's HOLD tab: CANDY CANE, XMAS LIGHTS, EVERGREEN, FROSTY.
  City's candy corn and bat particles are snowflakes and baubles now (the originals are in maps/gt-game/fx/_halloween_backup).
  Add ?noxmas to the address to turn it all off.
  Blue map fix: the game now checks that the map is really being drawn and, if not, steps through fixes by itself and
  tells you on screen (a lost graphics context is handled too). F-keys / yellow panel still work as before.

NOTE: the maps, cosmetics and sounds are Gorilla Tag's. Fine for private testing; swap in your own
before publishing the game publicly.

v17 TEXTURE FIX: the map's real textures live only in maps/gt-game/*-etc.bin (ETC2); the PNGs inside the .glb files are
  1x1 placeholders. PCs can't read ETC2 on the GPU, so they got broken / blue textures. js/etc2.js now decodes them on
  the CPU (a few seconds at load) so every PC gets the real textures.
v16: new Christmas BludTag sign above the City mirror (js/bludsign.js) replaces the PROJECT NEON plaque.

v18 BLUE-SCREEN FIX (the real cause): the yellow debug panel in index.html opened a NEW WebGL context every second and never
  released it. Browsers allow about 16, then kill the oldest one - the game's own - and the whole map turned sky-blue after a
  few seconds. The panel now checks the GPU once. Checked in a headless browser: 2 contexts total, steady (was +1 per second).
  The texture decoder (js/etc2.js) was also checked against an independent decoder on every layer of all 14 texture groups
  (forest + City, 3 mip levels): 0 differing pixels.
v18 SIGN: redrawn BludTag sign (aurora sky, moon, snowy hills with lit trees and presents, glossy outlined letters with snow
  and a Santa hat, red ribbon banner, gold star on top, presents by the posts). The credit now reads "made by Elijah".

v19 OWNER MENU + BADGES: press P on PC to open the stump computer (your OWNER / DEV / MOD section shows if your ID is in js/ident.js).
  Twenty new custom staff badges, shaped like the DEV / MOD / OWNER ones (js/badgepaint.js): FOUNDER, VERIFIED, LEGEND, BUILDER, TESTER,
  HELPER, SECURITY, EVENT HOST, GUARDIAN, CHAMP, PHOENIX, STAFF, MANAGER, ARTIST, STREAMER, SPONSOR, VETERAN, NINJA, PARTNER, MYTHIC.
  The OWNER wears all of them (wardrobe > BADGE tab) and can gift any one to an ID: computer > OWNER > 0 OWNER TOOLS > GIFT.

v20 STAFF EFFECTS, HOLDABLES, HATS, CHRISTMAS STAFF PAGE
  CROWN + AURA + BEAM: every staff badge (OWNER, DEV, MOD, FOUNDER and all the rest, plus GT's admin / AA / illustrator /
    finger painter badges and TRUSTED) puts a crown on your head, an aura round your body and a beam of light from the sky onto
    your head, each one different (js/staffaura.js). OWNER, DEV and FOUNDER are the biggest (arches, wings, halos, 3 aura layers,
    pulsing beams). You can't see your own in first person; the mirror shows them.
  NEW HOLDABLES (wardrobe > HOLD / ARMS, held like the mod stick: bonk + thumb-flick spin):
    MOD tier (mod, dev, owner):  MOD BATON, JUDGES GAVEL, GUARDIAN ROD, SIREN STICK, SILVER SCEPTER, SHERIFF WAND
    DEV tier (dev, owner):       CODE STAFF, DEBUG WAND, CIRCUIT BLADE, PIXEL SWORD, DATA SPIRE, BUG SWATTER
    OWNER only:                  FREEZE STICK, LAG STICK, ROYAL SCEPTER, GALAXY STAFF, PHOENIX STAFF, THUNDER HAMMER, VOID SCYTHE, RAINBOW BLADE
    everyone: RAINBOW LOLLIPOP, NEON SABER, STARDUST WAND, SEA TRIDENT, BIG CARROT, GIANT PAINTBRUSH, TIKI TORCH, BUBBLE WAND
  FREEZE STICK: bonk a player (or bot) with it and they freeze solid and turn to ice for 6 s.
  LAG STICK: bonk someone and for 9 s their movement stutters and everyone else sees them freeze and jump, like bad ping.
    Both are checked by the host: only a signed OWNER can do it. Short cooldown per player.
  HATS (free, wardrobe > HAT): SANTA HAT, ELF HAT, REINDEER ANTLERS, SNOWMAN TOP HAT, CHRISTMAS TREE HAT, PRESENT HAT, WINTER BEANIE,
    WIZARD HAT, ANGEL HALO, DEVIL HORNS, CAT EARS, PROPELLER CAP, CHEF HAT, BUNNY EARS, PIRATE HAT.
  BADGES (free, wardrobe > BADGE): XMAS TREE, SANTA, SNOWFLAKE, PRESENT, CANDY CANE, NORTH STAR, JINGLE BELL, INFERNO, THUNDER,
    GALAXY, RAINBOW, SKULL, DIAMOND.
  CHRISTMAS STAFF PAGE: the OWNER / DEV / MOD section of the computer (press P) is a Christmas workshop: aurora sky, falling snow,
    candy-cane frame, holly, a tier crest in a Santa hat; the P menu window is festive too. ?noxmas turns it off.

v21 FIXES
  TEXTURES: the map's textures are atlases (many small textures on one sheet), and Windows PCs were shrunk to 512 px, which turned
    the stump floor / walls into big flat blocks. Now 1024 px like everyone else (js/realgt.js). Add ?lowmem to the address if a
    weak GPU can't cope.
  CITY COLOUR: City's lightmap is already full brightness but was boosted like the forest's (4.6x), burning everything yellow-white.
    City now has its own gain of 1 (js/realgt.js, js/compatmap.js).
  SNOW ON THE COMPUTER: a lumpy snow drift with tufts over the front edge, grainy surface and a few glints replaces the white slab
    (new js/snowcap.js, used by js/christmas.js).

v22 TEXTURES
  PC now loads GT's textures at their real size (2048 px sheets were being cut to 1024). Loading takes a few seconds longer.
    Add ?lowmem to the address if a weak GPU can't cope (512 px).
  The wardrobe's big worn-head model uses four texture layers but only got one of them; every layer is drawn now (js/realgt.js).

v23 SKIN WALL (js/skinwall.js)
  A wall of 143 skin orbs stands on its own posts to the left of City's dressing-room mirror (from the mirror's glass, 3.6 m along).
  Every orb is a named material (GLITTER, GALAXY, LAVA, ICE, GOLD, TIGER, CANDY CANE, ... plus "<COLOUR> <PATTERN>" ones like
  BLUE POLKA or GREEN CAMO). Point at one (PC: crosshair, VR: your fingertip) and its name shows on the Christmas sign under the
  wall ("$SKIN" + name). Click / touch it to wear it; the first orb, YOUR OWN COLOUR, turns it off ("$SKIN OFF").
  The mirror shows it, and your pick is remembered. Add ?noskinwall to the address to leave the wall out.
  It only changes how YOUR monke looks on your screen for now (other players don't see it yet).

v31 HOLDABLE MODELS: every custom holdable (all 44 sticks incl. the 4 Christmas ones) was remodelled: turned lathe hilts with wrapped grips,
  bevelled parts, tapered tubes, layered glows, feathers, gems, eyes, faces. Parts live in js/stickkit.js, models in js/stickmodels_a/b1/b2/b3.js.

v31 STAFF EFFECTS: beams have flowing light streaks, a soft outer glow, rising motes and ground ripples; every badge gets a spinning magic circle under the feet, a two-layer flame aura, orbiting crown sparks, rounder crowns and fuller feathered wings (js/staffaura.js).

v40 SNOW DAY
  Halloween decorations taken out of the forest and City maps (and their collision, so nothing invisible is left).
  The forest ground is snow and the autumn leaves are frosted. Hands that touch the snow leave prints that melt
  after 45 s (js/snowprints.js). These map changes are built into the files, so ?noxmas does not undo them.
