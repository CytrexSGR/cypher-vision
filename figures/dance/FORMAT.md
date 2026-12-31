# Dance files (`media/tanz_skelett.json`, `media/tanz_schritte.json`)

One JSON file, joint angles only, no pictures. The key names are those the stage reads.

```
{ version: 1, knochen: 17,                    // bone count
  parent: [17], joints: [[x,y,z] x 17],       // rest skeleton, same as J/PARENT in src/17b-publikum.js
  loops: [{ name, stil,                       // stil: style
            frames: 64|128, beats: 8,
            energie: 0..1,                    // energy
            geeignet: ["lauf"|"break"|"aufbau"|"drop"],   // suits: running, break, build-up, drop
            hip:  [[x,y,z] x frames],         // place of the hip joint 0 (absolute, x = z = 0 on average)
            quat: [frames x 17 x 4 numbers]   // flat, index (frame*17 + bone)*4, x y z w, local to the parent bone
  }] }
```

Scale: a figure 1.75 tall, y up, +z to the front, x+ is the figure's left. Frame `f` lies on beat `f*8/frames`, the loop is
cyclic. Counting as in the stage code: beats 1, 3, 5, 7 are the back beats.

Bones: 0 hips, 1 spine, 2 chest, 3 neck, 4 head, 5/6/7 left arm (upper, lower, hand), 8/9/10 right arm,
11/12/13 left leg (thigh, shin, foot), 14/15/16 right leg.

One transform matrix per bone (the loader and `skeleton.fk` do the same):

```
world[0] = compose(hip, q0) * T(-J[0])
world[b] = world[parent[b]] * T(J[b]) * R(q_b) * T(-J[b])
```

Feet are solved (contacts are pinned): put no IK on top and do not rescale `hip.y`.
Mirroring: swap left and right bones, negate q.y, q.z and hip.x.
