var { z } = require('zod');
var { tonalitySchema, fretAmountSchema, degreeListSchema, cagedSchema, stringsSchema } = require('./fretboard');
var { MAX_CHORDS } = require('../lib/limits');

// Mirrors ChordType in fret-wizard/src/lib/music-theory/progressions.ts.
var CHORD_TYPES = ['triad', 'seventh', 'power'];

// Mirrors ProgressionChordView in fret-wizard/src/services/adapters/localStorageAdapter.ts.
var chordViewSchema = z.object({
  hiddenTones: degreeListSchema('Hidden tones'),
  currentCAGED: cagedSchema,
  currentStrings: stringsSchema,
  fretAmount: fretAmountSchema,
});

var progressionChordSchema = z.object({
  degree: z.number().int().min(0).max(6),
  type: z.enum(CHORD_TYPES).optional(),
  view: chordViewSchema.optional(),
});

// Mirrors majorProgressionKeys / minorProgressionKeys in fret-wizard/src/lib/music-theory/progressions.ts.
var KEYS_BY_TONALITY = {
  Major: ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'],
  Minor: ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'E♭', 'B♭', 'F', 'C', 'G', 'D'],
};

var chordProgressionSchema = z.object({
  key: z.string(),
  tonality: tonalitySchema,
  progression: z.array(progressionChordSchema)
    .max(MAX_CHORDS, 'A progression can hold at most ' + MAX_CHORDS + ' chords'),
}).superRefine(function (value, ctx) {
  if (!KEYS_BY_TONALITY[value.tonality].includes(value.key)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['key'],
      message: value.key + ' is not a ' + value.tonality + ' progression key',
    });
  }
});

module.exports = { chordProgressionSchema };
