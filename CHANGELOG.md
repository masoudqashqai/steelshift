# Changelog

## V3.4

- Rebuilt the detached Maroun Hauler as a straight rear view with a centered cab, fifth wheel and dual rear tires.
- Replaced the cab's brake check with two spike-strip drops alongside its oil attack. The cab marks the lane before each drop. Hitting a strip costs speed and reduces acceleration for three seconds.

## V3.3.1

- Corrected the shape of the Maroun Hauler's rear cab window in the second phase of Stage 3.

## V3.3

- Redrew the Maroun Hauler's detached cab with a deeper chassis, twin rear tires, and progressive damage.
- Matched the tanker mirrors and anchored each turn signal and brake flash to its rear lens.
- Added a telegraphed brake check and one oil drop to the detached-cab chase. The cab slows briefly after each check, giving the player an opening.

## V3.2

- Staggered Maroun Pass traffic across both lanes to leave space for alternating passes.
- Added working brake lights to the S-91 GT.
- Added a wordless closing cinematic and original ending music after the final pursuit.

## V3.1

- Restored the short ramp and raised its lip and jump in Khor Musa Terminal and Maroun Pass.
- Rebuilt the Maroun hydroelectric dam in the valley and lowered the river beneath the bridge.
- Reworked the cab chase score with dark synth, metal guitar, industrial percussion, and flute.
- Added a local Stage 3 playtest shortcut at `?stage=3`.

## V3

- Added Maroun Pass, a Zagros pursuit toward Gachsaran with the Maroun River, a bridge, a hydroelectric dam, and steel lattice oil derricks.
- Connected Khor Musa Terminal and Maroun Pass with a radio dispatch and fade through black.
- Extended the Khor Musa ramp and added the same jump to Maroun Pass.
- Added the Maroun Hauler finale. Nine hits trigger the tanker release cutscene, then nine more stop the escaping cab.
- Added “Maroun Ascent” for the drive and “Last Light over Zagros” for the cab chase. The tanker opens with the shared boss theme.

## V2.1

- The boss pulls ahead briefly after a gentle flank contact so the cars separate and the player can set up another hit.
- Added a right-lane ramp at Khor Musa Terminal for jumping across a four-way service-road junction.

## V2

- Added Khor Musa Terminal, a coastal oil and petrochemical pursuit in Mahshahr, Khuzestan. Original pixel art includes oil derricks, refinery tanks, Persian signs, and the tidal bay on the horizon.
- Connected the stages with a short radio dispatch and a fade through black. Retries restart the current stage.
- Added the T-74 Breakwater with seven health points and up to three telegraphed oil drops per encounter.
- Composed a faster dark synth track for the Mahshahr approach. Both encounters use the original boss track.

## V1.6.7

- Made rear hits count at lower closing speeds and with more room to line up the bumpers. Light taps and glancing scrapes still cause no damage.
- Green Boost pads activate when any part of the S-91 GT overlaps them.

## V1.6.6

- Fixed rear bumper contacts holding the player against the boss while the cars were separating.
- Added enough separation after a soft rear contact to build speed for a damaging hit on the next approach.

## V1.6.5

- Kept the boss visibly ahead during the fight by matching its pace at the minimum pursuit gap, including during Boost.
- Tuned the gap in the neighboring lane to give the player room to line up a deliberate side hit.

## V1.6.4

- Let the player draw alongside the boss for side hits and increased the precision and closing speed needed for rear hits.
- Made the boss regain speed faster after rear hits and briefly open the gap after side hits.

## V1.6.3

- Replaced the tonal asphalt squeal with a smoother rubber scuff.

## V1.6.2

- Added a speed-sensitive asphalt tire squeal and reserved the granular tire sound for the shoulders.
- Raised the roadside warning and chevron boards on longer posts at the same face size.

## V1.6.1

- Calibrated the boss's sprite against the player's size while keeping its rear bumper on the contact point.
- Resized roadside chevrons and hazard boards and added date palms along the bypass.

## V1.6

- Added damaging side impacts to the boss encounter, with sparks at the point of contact.
- Colored Boost pads green and slowdown hazards red.
- Added independent optional oil spills and fallen steel. Oil weakens steering, while steel costs speed on impact.
- Reworked the tire slide sound and added cues for both new hazards.

## V1.5.4

- Replaced the slab trailer sprites with compact rigid cargo trucks and aligned the new rear bumper art with the existing collision footprint.

## V1.5.3

- Eased traffic into its alongside scale and carried it along the projected lane during overtakes.
- Smoothed the transition from the rear-bumper projection to the exit and softened the last visible pixels at the screen edge.

## V1.5.2

- Anchored traffic to its lane and let each vehicle slide out at a fixed size after an overtake.
- Made the rigid player sprite's 10 Hz engine vibration easier to see, with a peak of 0.25 logical pixels at driving speed.

## V1.5.1

- Held traffic sprites at their alongside scale through the final visible frame of an overtake.
- Tuned the rigid player sprite's vertical vibration to 10 Hz with a 0.12 logical pixel peak.

## V1.5

- Added subtle subpixel vibration to the rigid S-91 GT sprite.
- Redrew the traffic fleet and slab trucks, calibrated their scale at equal depth, and aligned their rear bumpers with the collision footprint.
- Expanded the boss encounter to five hits and 35 seconds, with progressive damage and a separate best-time record.
- Extended the far end of the road to cover the full encounter after a last-moment engagement.

## V1.4.1

- Anchored the rigid S-91 GT sprite at its projected front bumper and removed body vibration.
- Interpolated the camera and moving vehicles between simulation steps while preserving the resolved boss impact frame.
- Joined wire ends to the projected pole artwork, clipped wires at the viewing bounds, and retained subpixel coverage for thin road markings.

## V1.4

- Redrew the S-91 GT as one shaded daylight sprite with an anchored front bumper.
- Added a factory entrance and guard booth, a slab lift and coil yard, a process tower with ductwork, and a maintenance workshop.
- Added five Persian industrial signs and replaced route and hazard wording with pictograms.
- Added distinct victory and failure panels with run records and specific failure reasons.

## V1.3

- Stabilized the camera during impacts and softened the S-91 GT's body vibration.
- Aligned the boss rear bumper and player front bumper with the swept contact footprint and placed sparks at the point of impact.
- Switched the HUD to km/h for speed and to meters or kilometers for distance.
- Added Persian roadside signs and redrew the steel slab yard with stacked plates and rolled coils.

## V1.2

- Added gap-aware boss pacing and swept contact so passing attempts leave the boss ahead and lining up behind it still gives a clean shot.
- Replaced the score with two distinct dark synth loops and a crossfade into the boss encounter.
- Added four marked Boost pads, four lighter traffic vehicles, and two lane-local hazards with separate sound cues.
- Added render-only S-91 GT vibration under load, with a stronger response on Boost and rough ground.

## V1.1

- Added an original seamless industrial arcade score, a synchronized boss layer, a responsive engine, tire scrub, and distinct event cues using local Web Audio synthesis.
- Added the Sound button and M shortcut with browser storage for mute and fastest wins.
- Replaced the pursuit hold with a two-phase chase. Closing in before the bypass exit starts a fresh 20-second, three-hit boss encounter.
- Added separate rear impacts, progressive boss damage, sparks, smoke, and one signaled lane change.
- Extended the road past the bypass exit and updated the HUD and results for the encounter.

## V1

- Added Slab Yard Bypass, a single 3.3 km pursuit stage around a fictional steelworks in Khuzestan.
- Added the S-91 GT, original pixel scenery, two fixed-lane slab trucks, and an escaping target.
- Added acceleration, braking, steering, off-road slowdown, contact slowdown, and a three-second pursuit hold that drains outside range.
- Added one Boost pickup on the straight after the slab yard.
- Added the MPH, gap, exit distance, and pursuit displays, plus keyboard controls for starting, pausing, and replaying.
- Prepared direct offline launch and GitHub Pages project-site hosting from the same root files.
