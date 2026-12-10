# JZ Lights Show open issues

The first private snapshot is preserved at commit 52461d05. Work in progress goes to the dedicated work/r9c-v5-runtime branch in Shayan-Kazeyami/steampunk-ar. Verified major releases go to private main in Kazeyami-Innovations/jz-lights-show. This ledger tracks changes after the first snapshot.

## R12 working checkpoint

House and Driveway rear depth coverage is enabled in this camera-off snapshot. The expanded Garage depth remains an optional diagnostic while the Garage Left front artwork is checked. Registered AR, physical phone tests, and installed-print alignment remain separate release checks.

| Area | Status | Remaining work |
| --- | --- | --- |
| Seven-wall motion and effects | In progress | Compare the shipped runtime against the original wall-by-wall. Record each missing, recovered or held gear, clock, valve, lamp and steam cue. Verify the recovered cues on the wall and in the private tracked runtime. |
| Garage Right smoke | In progress | Restore the two source-backed projected plumes at their verified outlets and phases. Confirm that both appear under normal playback and handle pause, reset and wall switching. |
| Garage mechanisms and clock internals | Open | Separate painted artwork from movable modeled parts. Audit remaining exterior gears, Garage Left Wheel09, Garage Right inner clock parts and associated clearances. Recheck moved receiver n18 before enabling its motion. |
| Meshing gears | Open | Check each visible pair against the original. Confirm opposite or matching rotation as appropriate, tooth-count speed ratios, starting tooth phase and clearance through a full cycle. |
| Exact V5 borders and holdouts | Open | Compare the editable V5 borders and masks against the portable views. Resolve detached owners 7732 and 7733. Check the observed 17-face Narrow scope separately from the deeper faces and test the result at grazing angles. |
| Narrow decorative corners | Open | All four decorative corners appear fully gold compared with the original print render. Check the original print and exact V5 face assignments, then recover the intended dark and bronze detail. Compare all four corners head-on and at oblique angles before accepting the fix. |
| Left Side contact shadows | Candidate in progress | Bake contact AO on the identified brick receiver and check the exact map and binding in front and angled views. Preserve the existing 1.12× brick repeat and the surrounding dark trim. |
| Metal glare and garage pane peaks | Open | Check bright highlights at oblique angles and reduce the overbright metal and pane peaks while retaining the intended lit-window look. Compare front and grazing frames against the originals. |
| Grazing glass | Open | Check the gray appearance at shallow angles and retune surface response while retaining transparency, depth and the original frame occlusion. |
| Per-light fades and bloom | Open | Give each light its own irregular fade timing. Apply bloom selectively to the intended emissive lights and confirm that trim, glass and surrounding metal remain legible through each cue. |
| Bronze finish | Open | Compare hue, roughness and patina against the original render under matched lighting. Keep the approved shared clock relief and existing contact detail. |
| External authored animation | Asset split verified | The bare V5 GLB has zero embedded animation data. All 17 clips and 19 channels are separate, with exact source roundtrip and timed-sample parity. Verify loading and playback in the first runtime snapshot and confirm the private Git checkout. |

## Regression and release checks

- Preserve the approved brick scale, dark Left Side inner trim, shared clock relief and per-wall lower fill. Recheck the earlier color and print-reference matches and the accepted pacing on Garage Left, Left Side and Driveway.
- Verify the bare GLB geometry and finish, external clip bindings, and pause, play, reset and reduced-motion behavior. Check all seven walls after mount, switch and reacquire.
- Keep the runnable portable site below 50,000,000 extracted bytes without mesh decimation. Record the exact archive and private repository revision.
- Qualify Android and iPhone tracking, sustained mobile performance and installed-print alignment separately from desktop and synthetic AR.
