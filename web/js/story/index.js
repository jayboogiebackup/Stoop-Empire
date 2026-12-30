// Story scenes by id (see STORY.md and STORY in data.js). A scene is an array of shots for the player in cutscene.js.
import { play, playIntro } from '../cutscene.js';
import { EARLY } from './early.js';
import { MID } from './mid.js';
import { LATE } from './late.js';
export const SCENES = { ...EARLY, ...MID, ...LATE };
export const hasScene = id => id === 'intro' || !!SCENES[id];
export const playStory = (id, container, opts = {}) => id === 'intro' ? playIntro(container, opts) : play(container, SCENES[id], opts);
