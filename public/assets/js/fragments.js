// The last broadcasts of Harrow Point Relay.
// Each lost address tunes to one of these. Every fragment ends on the
// word "home", which becomes the working link once the signal locks.

export const FRAGMENTS = [
  "Good evening to the one still driving. Fog has come in thick past the quarry. If your headlights find a white gate, do not stop to open it. Nobody lives there anymore, and the gate knows that. Keep the sea on your left and keep going until you are home.",
  "Weather for whoever is out on the cliff path. Wind from the west, light rain, visibility forty steps. Someone has been counting steps out loud on this frequency for an hour. If that is you, you can stop counting now. Turn around. The lamp in the station window will walk you home.",
  "To the caller who asked for a page that isn't here: I looked through every drawer in the studio. I found your handwriting in one of them, which is strange, because we have never met. I left the drawer open for you. Whatever you lost, it isn't down this road. Come back up the hill and go home.",
  "Forecast for the lost. Harrow Point: fog, thickening. The Narrows: calm, too calm. Lantern Bank: a bell is ringing, and there is no bell on Lantern Bank. Advice to small boats and small hours: do not answer the bell. Follow my voice instead. My voice only goes one way, and that way is home.",
  "Hello again, little light on the road. I can see you from the window. You are walking slowly, like someone who expects a door to be where it used to be. The door moved. They do that here. The new one is just ahead of you, painted the colour of home.",
  "If you are listening in your car with the engine off, that is all right. Many people stop here. The static is only the sea, talking to itself about you, kindly. Count to ten, start the engine, and drive back the way you came. The road remembers the way home.",
  "Station notice. The studio clock has stopped at three seventeen. I have not wound it. I am telling you so that if your clock says the same, you will know it is not your fault. Some nights just stop. Put on a coat and walk toward the red beacon. Every time it blinks, it is spelling home.",
  "Directions, read slowly. Left at the fallen sign. Right at the place where the sign should be. Straight past the house with every window lit and no one inside. Do not wave. They will wave back. Then one more bend in the road, and you are home.",
  "For the one who typed the wrong address: you are not the first tonight. The log is full of you. Little misspellings, half-remembered names, doors that closed while you were still walking toward them. None of it is your fault. Stay on the line, and I will read you all the way home.",
];

// The operator's own channel, 404 kHz on the old AM band.
export const SECRET =
  "This is Edda Marr, night operator, Harrow Point. Last entry. I want it on the record that I am not lost. Around three the fog came into the studio and the walls went soft, and I understood that the station does not need me to read anymore. It reads itself. Every wrong turn anyone takes arrives here as a frequency, and the dial finds it, and the dial answers. This channel is the only one I kept for myself. Thank you for listening all the way down. Leave the lamp on when you go. Someone else is coming. Now go home.";

// Lines the operator adds as you keep coming back.
export function visitPreamble(visits) {
  if (visits >= 5) return "I know your footsteps now. Sit, if you like. The kettle is on.";
  if (visits === 4) return "Fourth time. I've stopped pretending I'm surprised.";
  if (visits === 3) return "Third time on this frequency. I've started leaving the door unlocked for you.";
  if (visits === 2) return "You came back. I hoped you might.";
  return "";
}

export function fullBroadcast(text, visits) {
  const pre = visitPreamble(visits);
  return pre ? pre + " " + text : text;
}
