# WILDSHIFT

**One run. Every ride.**

[Play Wildshift online](https://jhurlb.github.io/wildshift/) in a WebGL 2 browser with graphics acceleration enabled.

For local play, run `python3 build.py` to create a single offline copy named **Wildshift.html**, then open it. Rebuild after source changes, then reload your tab. The game files use `import` and `export`, which the build strips, so `dist/index.html` does not open directly.

Your best distances, Field Log, jacket and audio preference carry over from Skybreak when the browser can access the same local storage. If your browser stores progress separately for each local file, use your original bookmark on this installation.

On the title screen, choose **Coast Run** to start on foot or **Frontier** to start on a BMX. Use the left and right arrows or tap either tour, then press **Play**. Both tours loop until the run ends. They share jacket unlocks and track separate best distances. Open **Gear + Log** to see your compasses and change your look.

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Start or retry | Space or Enter | Play or Try Again |
| Change lanes | Left / Right or A / D | Swipe sideways |
| Jump or climb | Up, W or Space | Swipe up |
| Duck, slide or dive | Down or S | Swipe down |
| Speed boost | Shift | Tap the full Boost meter |
| Start a trick | X or tap Up twice | Swipe up twice |
| Perfect landing | Down at the cue | Swipe down at the cue |
| Rewind a crash | R | Rewind |
| Pause or resume | P or Escape | Pause or Resume |
| Toggle audio | M | Speaker |
| Toggle measured frame rate | F | — |

You can steer in midair and swipe down to cut a jump short. Select **?** on the title screen to see the controls and all three pickups.

| Pickup | What it does |
| --- | --- |
| Gold coin | Adds five points and charges the Boost meter. |
| Turquoise lightning ring | Gives you an **Aura** that deflects one hit. A second ring while protected pays 15 coins. |
| Orange double chevrons | Banks a full **Boost** and keeps your existing charge. The thin bar under the meter shows the reserve. |

The orange ring appears every two or three rides. You can store two full Boosts. A third pays 15 coins.

An Aura carries over when you change rides. A hit spends it and gives you 1.65 seconds to recover. You can steer immediately, and any Aura you collect during that window stays yours.

Choose **Protection** in **Gear + Log** or **Pause** to preview the five styles on your current ride. **Use Aura** saves the look. **Cancel** or Escape keeps your previous choice. Every style has the same protection.

Follow the coin trails through three curving lanes. At each ride change, a trail marked by turquoise diamonds follows the rider's arc. Collect at least 17 of those 22 coins for a 10-coin bonus. The rider changes equipment automatically, so you can focus on steering.

## Scoring and routes

Earn one point per metre, five per coin and style points for moves. **Best Runs** keeps the top ten scores for each tour on this device. Distance breaks a tie, followed by the longest chain. Rewinding a crash restores the previous leaderboard until you finish the run again.

- **Race Kite.** At the start of each ride, collect coins and perform moves to catch the teal ghost. A coin counts once toward the target. A successful move counts twice. Kite follows the open lanes and can pass through you. Win the race for 12 bonus coins.
- **Take the side route.** Watch for a lane name and a pair of teal chevrons. Move into that lane, wait for **UP NOW** and jump through. Jump again at the brass compass farther along the route. Staying low at the first gate keeps you on the main course. Both paths rejoin before the event.
- **Build Flow.** Jump low obstacles, slide under high ones, or cut close to an obstacle and clear its tail. Link three moves with less than 4.8 seconds between them for seven seconds of double coins. More moves extend Flow, up to nine seconds. After three simple spins, vary your moves or time a landing to keep the chain going. An Aura save breaks the chain.
- **Rewind a crash.** Press **R** or tap **Rewind** during the wipeout or on the results screen. Each run gets two chances to replay about two seconds. Your position, Flow, boost, coins and gates all roll back together. You can enter your next move as the rewind ends.
- **Use Boost.** Coins and moves fill the meter under the sound controls. Press **Shift** or tap the full meter to ride up to 25% faster for three seconds. Each coin on the route pays one extra while boosted, including during Flow. A hit cuts the burst short. You still need an Aura for protection.
- **Take a ramp.** Line up with the chevrons on a snow jump, dune or timber ramp. The lip launches you automatically. Collect all three coins for Big Air. Hold Down to roll over it or follow the main coin trail to bypass it.
- **Stick the landing.** Start a trick early in a jump with a second Up or a lane change. You can still steer. Tap Down when **DOWN NOW** appears to earn six coins for a perfect landing. Diving early cancels the trick. Once the landing locks, tap Up or Down to queue a jump or duck for touchdown. On the ground, tap Down just before steering to drift or carve.
- **Follow the marked line.** Tap Down at the cue to lift the front wheel on a BMX, motocross or mountain bike. The same input slides between the rails on foot, grinds a low ledge on a board or inline skates, glides over ice, skims through a current or tucks into the wind. On water, jump from the marked wake with Up.
- **Escape the event.** Follow all three orange gates for a 15-coin bonus on each ride. Copper Strand keeps the gates in clear view. Watch for a crossing express, an avalanche or a blackout. Wind affects balance and slick surfaces slow the start of a lane change.
- **Time the transfer.** Tap Up or Down at the launch cue to earn another 10 coins. You still change equipment if you miss. The music plays through the handoff. A timed accent marks your arrival.

The Field Log under **Gear + Log** shows all 22 rides in travel order. A new compass fills its slot permanently when browser storage is available. Collect 1, 3, 6, 10, 15 and 21 distinct compasses to unlock six jacket colors. Select a swatch to wear it. Repeat finds still earn a bonus.

## Coast Run

| Place | Ride | What to look for |
| --- | --- | --- |
| Cliffside | Running | Oncoming express trains, viaducts and the cliff launch |
| Cloud Sea | Wingsuit | Flocks of kites, speed wings, prop planes, balloons and the ice arch |
| Frostline | Snowboard | Snowmen, a roaring yeti, cable cars and waterfalls |
| Glass Bay | Jet ski | Moving and anchored launches, whitecaps and a breaching whale |
| Tidal Gardens | Sea scooter | Coral, turtles, jellyfish and rays moving in both directions |
| Tidal Bore | Surfboard | A moving river wave, waiting surfers, paddlers, driftwood and diving gulls |
| Copper Strand | ATV | Walkers, dogs on leads, joggers, sunbathers, coolers and rescue crews |
| Sunset Pier | Skateboard | A Ferris wheel on the pier, waterfront kiosks, the Arcade and a light show |
| Port Circuit | Go-kart | 31 rivals, the pit road and a floodlit finish |
| High Street | Inline skates | Cars, buses, trams, work crews, police stops and fire engines |

The first lap takes about 5 minutes 37 seconds. Speed starts at 18.6 m/s and gains 0.32 m/s each second of play. Without a boost, you reach 114.6 m/s at five minutes and 210.6 m/s at ten minutes. There is no speed cap or reset between rides. Every run draws a new obstacle layout, and rewinding a crash keeps the layout you were on. The gold coins mark a way through every row, and silver coins mark an optional jump. On about 40% of rows they arc over something to jump or dip under something to duck. A green arrow above an obstacle means jump and a pink arrow means duck. In the wingsuit and hang glider rides the arrows appear in every lane, so an obstacle without one has to be dodged. The first 20 seconds and Port Circuit keep the coin lane open. Each lap adds distance to maintain ride time. The HUD tracks distance, coins, protection and progress through the current ride.

The beach begins about 3 minutes 34 seconds into the first lap. Steer around beachgoers and occupied loungers. Jump coolers and sandcastles. Duck under the boards carried by rescue crews. The ATV leaves twin ruts in the sand, and its wheels follow the course as the rider jumps off at the pier.

Some trains are parked, including the one on the starting platform. Oncoming trains, cars and buses can sound a warning when you are in their lane and their front is within 18 meters. Beachgoers in your lane can shout within 12 meters. People on the sidewalk stay quiet. Change lanes early to avoid the warning and clear the entire vehicle. The coin line shows a safe route.

**Tidal Gardens** starts with the jet ski dive. Dodge the pink jellyfish, climb over amber turtles and tuck below indigo rays. Silver schools and the two whales are harmless. The seafloor slopes into a deeper channel with overgrown arches. The teal gate leads to Lost Hull.

**Tidal Bore** starts when you break the surface at the river mouth. Lean into the wave with Down and a lane change for a rail cut. Steer around surfers sitting on their boards. Jump prone paddlers catching the wave, loose timbers and porpoises. Duck under gulls. Ride the Oyster Cut through the working estuary, then watch for cross swell at the orange gates.

The louder plane, gull, foghorn and underwater cues trigger in your lane within 18 meters. A rival kart gets a sharper engine accent within 10 meters. You can hear quieter engines, train wheels and swimming strokes in neighboring lanes. Pitch, direction and volume follow the pass after you dodge.

## Frontier

The first lap takes about 6 minutes 39 seconds.

| Place | Ride | Side route | Event |
| --- | --- | --- | --- |
| Breakbulk | BMX | Bonded Shed | Yard Lights |
| Azure Coast | Road bike | High Road | Air Show |
| Spillway | Raft | Outlet | Whitewater |
| Old Estuary | Kayak | Arches | Whale Song |
| Root Sound | Airboat | Canopy | Squall |
| Salt Mirror | Land yacht | Wind Gates | Dust Front |
| Cinder Cone | Motocross | Lava Tube | Ash Fall |
| Red Narrows | Hang glider | Slot Canyon | Airlift |
| North Pass | Snowmobile | Blue Ice | Whiteout |
| Still Fjord | Ice skates | Ice Palace | Polar Lights |
| Fir Line | Downhill MTB | Old Growth | Rockfall |
| Rain Steps | Longboard | Upper Deck | Power Cut |

## Ride handling

Every ride uses the same three lanes. A second input can redirect a turn before it finishes. The kart changes lanes in about a quarter of a second. The quad takes about 0.30 seconds, the jet ski 0.32 seconds and the sea scooter 0.33 seconds. The course clock and acceleration continue through all these moves.

- The wingsuit banks into turns. Climbing and diving pitch the body. Underwater, the scooter turns more gradually and the diver kicks through the stroke.
- On the bay, the bow and both sides of the hull follow the same surface as the water. Steering loads the outside spray. A jump breaks the wake and landing throws water out again.
- The quad’s body moves on its suspension while the tires follow the sand. Ruts start under the rear wheels. Watch for runners, dog walkers, surfers and guests carrying coolers.
- On the pier the board leans over its two trucks. On the street the skater alternates the planted foot and recovery stroke.
- The kart’s front wheels and steering wheel turn together. The loaded rear tire leaves a darker trace. Rivals travel in your direction at about 65–71% of your speed after leaving the grid. Each clean overtake earns 10 points. An Aura save costs the chance to pass that rival. Finish first for another 250 points, second or third for 120, or farther back for 50.

On Frostline, a lateral input starts a carve. You can redirect it before reaching the next lane. The board follows the rider’s speed and path, rolls onto its edge, and leaves a groove and a fan of snow. Steering in the air still works. Landings compress the knees before the rider regains balance.

Change lanes to dodge snowmen. Jump low boulders and duck beneath the striped gates. Once per descent, a yeti rises on a randomly chosen snowbank, turns toward you and roars. You can keep your line in any lane.

## Art, motion and sound

The Wildshift wordmark uses beveled 3D letters. Coast Run opens with orange railway ties beside the tagline. Switch to Frontier to see turquoise BMX tread marks. Both title screens use the same camera as the start of the run.

An Aura can launch a train out over the water on an open stretch of track. Under a low bridge, the carriage breaks apart. Hit a snowman and a few clumps of powder stick to the edges of the view. Feathers tumble past the camera, water sprays from broken fittings and bubbles rise around a startled jellyfish. Rewind runs those movements backward with the rider.

The coastal architecture pairs ivory cast concrete with oxidized orange panels and polished steel. The WebGL 2 renderer builds characters, vehicles, scenery, weather, effects and visible controls from geometry. Empty HTML buttons supply accessible input targets. The game loads no images.

Original hand-keyed motion, two-bone inverse kinematics and springs control the rider's gait, balance and landing compression. The knees follow the track axis through the pelvis twist. A slide loads the knees, leads with one heel and plants the other foot to get back up. Pack straps use distance constraints. The wingsuit inflates along flexible ribs. Wind and wetness affect the fabric.

Daylight, local lamps and shadow maps work with approximate indirect light from the sky and terrain. The sky combines high, wind-sheared wisps with translucent 3D cloud banks. The renderer samples density along each sight line and toward the sun. Ground haze, mountain mist and the cloud layer along the wingsuit path respond to the light and weather.

In the wingsuit pass, the valleys and cloud banks share the same turns. Each bank keeps its own position and density pattern as you fly by. High wisps still move with the wind.

On the opening coastline, five fractured profiles form the limestone stacks. Each block has a strip of foam fitted to the rock at sea level. The strip changes detail with the rock so the two stay together on approach.

The jet ski and the waves share a displacement function. Foam follows the hull’s recent path, including the outside of turns. At the two highest detail settings, a 512 × 512 reflected view supplies moving silhouettes on the bay, coast and rain-soaked roads. At lower settings, sky reflections and wave highlights remain. The dive blends toward transparent water. From below, refracted light moves across the sand, swimmers and coral. The bottom slopes back up to the shoreline.

In the game, train wheels roll over paired joints and engine pitch follows the passing vehicle. The stereo rain builds with the visible shower and softens under cover. Flipper movements stir the water, and the second phrase of the whale call carries through the dive. The volume of each paddle stroke follows the blade as it dips on the left or right. You can also hear breaking waves, a waterfall, leaves, bicycle hubs and edges cutting across snow or ice.

The music keeps its pulse underwater as depth softens the high notes. Motor resonance, bubbles and whale calls replace open-air wind. A jellyfish makes a soft pulse, a turtle beats its flippers twice and a ray sweeps past. The mix changes with depth and opens up as you break the surface.

The environmental mix follows up to eight sources at a time and gives nearby warnings priority. Impact sounds follow the parts as they move. Warnings and Aura saves leave the music level alone. A limiter catches unusually loud peaks. Pause and mute fade out the scene, and resuming partway through a whale call picks up the phrase in progress.

The soundtrack draws on all 15 stems of Wildshift Volumes 1, 2 and 3. A continuous 104-bar arrangement blends the drums, bass, guitar and synths across rides. The music starts near 110 BPM and approaches 130 as speed builds. Even with Boost it stays below 140 BPM. The recordings are built into the offline copy. A synthesized score covers playback if decoding fails.

Web Audio creates the effects. The train’s air horn combines five tones, an air rush and short reflections from the viaduct. Cars and buses have distinct horns. Three crowd calls use synthesized vowel sounds. Once a warning begins, its pitch, loudness and stereo position follow the source through the pass. The Doppler shift depends on both the rider’s motion and the vehicle’s speed. The snowboard’s edge pressure controls the tone and volume of sliding snow. Each ride has its own pickup sound, with a short attack, a ringing overtone and a lighter second strike. The pitch follows the current chord, the stereo position follows the lane, and long streaks add echo accents.

## Materials and level of detail

The game bakes four seamless 4096 × 4096 material fields on the GPU at startup. Rock strata, woven fibers, directional grain and fine surface wear share the channels of one RGBA8 texture. Materials combine them with object or course coordinates and procedural shading. Filtered height changes perturb the surface normals. Woven cloth, brushed metal, rubber, grip tape, painted fairings and the undersides of the boards respond differently to the same light. All 13 mip levels use about 85 MiB together. A second, periodic 256³ single-channel volume uses about 18 MiB including its mip levels. It supplies 3D variation for clouds, wavelets, caustics, vegetation and eroded rock. Distance filtering reduces shimmer. If the GPU cannot allocate the 4K map, the procedural shading still works. Render resolution and shadow buffers scale independently of the surface maps.

Continuous level of detail blends geometry and normals before lighting and shadow rendering. The larger meshes have corresponding vertices on the next coarser mesh. Extra tree branches and palm leaflets fold into the base geometry at distance. Small accents such as bolts, track ballast and coral tips taper off as the camera moves away. Long decks and their supports stay loaded until the full span has passed the camera. New scenery blends in over the distant terrain. Some minor props still use discrete distance limits.

The renderer shares indexed vertices only where position, normal and parent geometry agree. Instanced rounded blocks and tubes carry the corner radius and taper per instance. Separate visibility checks keep offscreen shadow casters when their shadows can still reach the course. The camera bounds include the bend of the road, camera roll and moving water.

## Performance and source

For development, type **DEVMODE** on the title screen within five seconds, starting with the first D. Choose a tour and **Browse Rides**. Practice starts on the actual approach and leaves records, compasses and wins alone. Escape goes back. Closing development mode restores the regular title.

Press **F** during a run to check the frame rate. The game targets 60 FPS and adjusts resolution, geometry, weather density and shadow quality across four tiers. Performance depends on the GPU, browser, display and power settings.

After building, run `node tests/gameplay.cjs` to exercise the packaged game with simulated input, storage, graphics and audio APIs. The suite lives in `tests/gameplay/`, one file per area, and the files run in order as one program. Tests cover the controls, five laps without Aura assistance, timing, rider transforms, knee alignment, slides, beach collisions, strap constraints, bonus scoring, pickup waveforms, 4K allocation, cloud density and placement, shoreline geometry, reflection settings, mesh correspondence and graphics adaptation. The suite also checks ride timing and reversals, rear-wheel and hull contact, airborne trails, moving and parked traffic, beach activities, racing pace, both swimming directions, proximity cues, the opening galleries and quays, snowboard edge changes and landings, Aura particles and deflections, vehicle motion, lane and distance checks, Doppler pitch, stereo direction and crowd responses.

A second automated rider completes both tours with and without Boost, skips all Aura saves, takes all 22 side routes, reaches every compass and passes all three event gates on every ride. The tests also exercise Kite, Flow, close calls, canceled tricks, perfect landings, transfers and unlocks.

The Frostline tests check snowman collisions, randomized sightings, lane clearance and the timing and direction of the roar. The audio tests check loop seams, passing trains, rainfall, launches, marine life, whale calls across a pause, the number of simultaneous sources, warning priority and mute.

The Coast Run contact checks sample 1,764 foot contacts, 1,176 hand positions and 294 fin poses. The suite also checks the overhead train at the return to the rails.

Run `node tests/gameplay.cjs --profile` for average draw calls, instances and triangles across 100 frames of each of the 22 rides at both quality extremes. These are command counts. Measure actual FPS with **F** on the target hardware.

The HUD lettering uses geometry derived from Noto Sans Black under the SIL Open Font License. See dist/OFL.txt.
