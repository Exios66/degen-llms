/** Writes the noise and every loop of ambience-loops.js away from the page, and hands each over as it is done. */
import { LOOP_NAMES, loopData, noiseData } from "./ambience-loops.js";

const hand = (name, { data, rate }) => postMessage({ name, data, rate }, [data.buffer]);

hand("noise", noiseData());
for (const name of LOOP_NAMES) hand(name, loopData(name));
postMessage(null);
