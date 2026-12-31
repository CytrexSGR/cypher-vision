# Figures and dance

## Check retargeted motion for upper body and hips facing opposite ways
- **Problem:** arm and eye joints were side-swapped against the legs, so upper bodies were turned 180° against the hips. The user of the data found it, not its producer.
- **Solution:** compare shoulder line and chest direction with the hips per loop, as a test that fails first, and let the loader reject such loops. Judge the median: spinning dances show the back.
- **Measured:** the test failed on 9 of 9 clips, then on none.
- **File:** `figures/dance/check.py`, `src/17b-publikum.js`

## Video motion capture does not know where down is
- **Problem:** captured dancers leaned, standing foot behind the hip, because the camera was tilted and the pose estimate has no gravity direction. Only a side view shows it.
- **Solution:** fit one fixed pitch correction per clip so that the centre of mass lies over the standing foot in calm contact phases. Look at a side view before accepting a clip.
- **Measured:** centre-of-mass offsets of 17.4, 14.7 and -24.1 cm went to 0.0, one only from -7.8 to -4.7 cm. The 0.0 is the quantity that was optimised, so it is not independent proof.
- **File:** `figures/dance/plumb.py`

## Report foot sliding only with the number of frames in contact
- **Problem:** a fast clip can show 0 cm/s sliding because almost no frame counts as ground contact.
- **Solution:** measure foot speed in contact, the seam step against the mean step, and footfall offset against the beat, and print the contact share beside them.
- **Measured:** sliding from 14.7 cm/s to 0 in contact, seam 0.4 cm, footfall offset 60 ms; fast clips had only 1 to 9 % contact frames.
- **File:** `figures/dance/retarget.py`

## All or nothing, never half a figure
- **Problem:** figures faded in by scaling stood there as small people, near figures were swapped during a shot, performers jumped when one left.
- **Solution:** visibility all or nothing with staggered timing and a minimum adult size, half a second of dissolve with the contact shadow, re-decide who is near only at a camera cut, give each performer a fixed slot.
- **Seen:** three fix commits in a row.
- **File:** `src/17b-publikum.js`

## Make helper figures clearly not human
- **Problem:** dark brown procedural drummers with headbands risked reading as a caricature of people.
- **Solution:** stone golems of the material of the stones around them, glowing carvings, light slits for a face, no skin tone, hair or clothing. Then look for the same fault elsewhere on the stage.
- **Assumed:** a preventive judgement, nobody outside had complained.
- **File:** `src/16h-trommeln.js`
