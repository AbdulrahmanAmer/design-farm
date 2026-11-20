# Job 5: use what the farm knows to create a new component

The farm holds more than code: measured references, the principles that made them work, and every earlier
answer to a similar problem. Start from those, and record where the idea came from.

## Steps

1. **Ask the farm.** `farm_search` the problem in plain words, without a kind filter: principles (the KEEP lines
   of remix contracts, each with its why), references (their notes hold measured values), components, languages.
2. **Read the two or three best hits.** `farm_get` for a reference (its notes and what it gave the farm), a
   remix run (principles and what was dropped) or a language; `farm_component_code` for the nearest component.
3. **Write down what you take**, one line each: a principle and its why, a measured value, a structure. A line
   that only says how something looked is surface; leave it. This is the provenance.
4. **Scaffold with provenance.** `farm_component_new` with `from` = the ids you took from (references,
   components, `<run>/<keep-id>` principles). The registry keeps them with the component.
5. **Build and check** as in job 2, steps 3 to 6 (`farm_guide` with job `component`).
6. **Report** what the farm knew that shaped the component, and what is UNPROVEN.
