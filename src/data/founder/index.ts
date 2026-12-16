import snapshot from './profile.snapshot.json' with { type: 'json' };
import { founderProfileSchema } from './profile-schema';

/** The reviewed snapshot; an invalid one fails the build. */
export const founder = founderProfileSchema.parse(snapshot);
