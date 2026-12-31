# Working with many agents

Only the first lesson was rated high enough to be listed from the review; the rest comes from the checked [short version](../LEARNINGS.md).

## Test runs of many builders collide on one machine
- **Problem:** fixed ports and shared graphics slots let one builder photograph another's code or starve the live picture.
- **Solution:** locks per test place, one slot reserved for the version about to go live, own working copies, tests moved off the broadcast machine.
- **Seen.** See [testing](testing.md) and [live operation](live-operation.md).
- **File:** `tools/probe.sh`, `tools/merge.sh`

## Briefing and accepting work (**seen** or **assumed**, not measured)
- The bottleneck was test slots and compute load more than the number of agents.
- Quote the person's own words in the task, not your summary. Add a picture of the present state, a budget and an order of steps.
- Ask for steps with their own commit and the most visible one first, so that something can go on air early.
- "Done" from a builder is a claim. Two good branches can be wrong together, so look at the merged state.
- Keep builders who know a file and give them the next task in it.
- Ask for measurements in the task itself, for example: over a full cycle, the hammer never goes below the top of the block.
