// A chord's type and view are optional on the frontend. A missing type or view is stored
// as NULL and left out of the response, so the chord reads back exactly as it was sent.

function toChordColumns(chord, position) {
  var view = chord.view;
  return {
    Position: position,
    Degree: chord.degree,
    ChordType: chord.type || null,
    FretAmount: view ? view.fretAmount : null,
    ShapeC: view ? view.currentCAGED.CShape : null,
    ShapeA: view ? view.currentCAGED.AShape : null,
    ShapeG: view ? view.currentCAGED.GShape : null,
    ShapeE: view ? view.currentCAGED.EShape : null,
    ShapeD: view ? view.currentCAGED.DShape : null,
    StringLowE: view ? view.currentStrings.E : null,
    StringA: view ? view.currentStrings.A : null,
    StringD: view ? view.currentStrings.D : null,
    StringG: view ? view.currentStrings.G : null,
    StringB: view ? view.currentStrings.B : null,
    StringHighE: view ? view.currentStrings.e : null,
    HiddenTones: view ? JSON.stringify(view.hiddenTones) : null,
  };
}

function toChordResponse(row) {
  var chord = { id: row.ProgressionChordId, degree: row.Degree };
  if (row.ChordType) chord.type = row.ChordType;
  if (row.FretAmount !== null) {
    chord.view = {
      hiddenTones: JSON.parse(row.HiddenTones),
      currentCAGED: {
        CShape: row.ShapeC,
        AShape: row.ShapeA,
        GShape: row.ShapeG,
        EShape: row.ShapeE,
        DShape: row.ShapeD,
      },
      currentStrings: {
        E: row.StringLowE,
        A: row.StringA,
        D: row.StringD,
        G: row.StringG,
        B: row.StringB,
        e: row.StringHighE,
      },
      fretAmount: row.FretAmount,
    };
  }
  return chord;
}

async function getProgression(db, userId) {
  var progression = await db.chordProgression.findUnique({
    where: { UserId: userId },
    include: { Chords: { orderBy: { Position: 'asc' } } },
  });
  if (!progression) return null;
  return {
    key: progression.KeyName,
    tonality: progression.Tonality,
    progression: progression.Chords.map(toChordResponse),
  };
}

async function hasProgression(db, userId) {
  return (await db.chordProgression.count({ where: { UserId: userId } })) > 0;
}

// Call inside a transaction: the upsert, delete and insert must land together.
async function replaceProgression(db, userId, input) {
  await db.chordProgression.upsert({
    where: { UserId: userId },
    create: { UserId: userId, KeyName: input.key, Tonality: input.tonality },
    update: { KeyName: input.key, Tonality: input.tonality },
  });
  await db.progressionChord.deleteMany({ where: { UserId: userId } });
  if (input.progression.length > 0) {
    await db.progressionChord.createMany({
      data: input.progression.map(function (chord, index) {
        return Object.assign({ UserId: userId }, toChordColumns(chord, index));
      }),
    });
  }
}

module.exports = { getProgression, hasProgression, replaceProgression };
