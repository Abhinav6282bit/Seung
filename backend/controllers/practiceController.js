import { PracticeProgress, SparringFixture, Student } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { getInstructorForUser } from '../middleware/auth.js';
import { ROLES, PRACTICE_CATEGORIES, PERFORMANCE_LEVELS } from '../utils/constants.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toCorner(student) {
  if (!student) return { studentId: null, name: 'TBD', serialNumber: null, score: 0, gamJeom: 0 };
  return {
    studentId: student._id,
    name: student.personalDetails?.fullName || 'Student',
    serialNumber: student.serialNumber ?? null,
    score: 0,
    gamJeom: 0,
  };
}

function roundLabelFor(round, totalRounds) {
  if (totalRounds === 1) return 'Final';
  if (round === totalRounds) return 'Final';
  if (round === totalRounds - 1) return 'Semifinal';
  if (round === totalRounds - 2) return 'Quarterfinal';
  return `Round ${round}`;
}

export const getPracticeMetadata = asyncHandler(async (_req, res) =>
  sendSuccess(res, { categories: PRACTICE_CATEGORIES, performanceLevels: PERFORMANCE_LEVELS })
);

export const createPracticeRecord = asyncHandler(async (req, res) => {
  const instructor = req.user.role === ROLES.INSTRUCTOR ? await getInstructorForUser(req.user._id) : null;
  const doc = await PracticeProgress.create({
    ...req.body,
    studentId: req.targetStudent._id,
    instructorId: instructor?._id || null,
    recordedBy: req.user._id,
    trainingDate: req.body.trainingDate ? new Date(req.body.trainingDate) : new Date(),
  });
  const populated = await PracticeProgress.findById(doc._id)
    .populate('studentId', 'serialNumber studentId personalDetails.fullName')
    .populate('recordedBy', 'name role');
  return sendSuccess(res, populated, 'Practice progress recorded.', 201);
});

export const listAllPractice = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.practiceType) filter.practiceType = req.query.practiceType;
  if (req.query.studentId) filter.studentId = req.query.studentId;
  const records = await PracticeProgress.find(filter)
    .populate('studentId', 'serialNumber studentId personalDetails.fullName')
    .populate('recordedBy', 'name role')
    .sort({ trainingDate: -1, createdAt: -1 })
    .limit(200);
  return sendSuccess(res, records);
});

export const listStudentPractice = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await PracticeProgress.find({ studentId: req.targetStudent._id })
      .populate('recordedBy', 'name role')
      .sort({ trainingDate: -1 })
  )
);

export const updatePracticeRecord = asyncHandler(async (req, res) => {
  const record = await PracticeProgress.findById(req.params.id);
  if (!record) throw new AppError('Practice record not found.', 404, 'NOT_FOUND');
  Object.assign(record, req.body);
  await record.save();
  return sendSuccess(res, record, 'Practice progress updated.');
});

export const deletePracticeRecord = asyncHandler(async (req, res) => {
  await PracticeProgress.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Practice record deleted.');
});

export const getPracticeSummary = asyncHandler(async (req, res) => {
  const records = await PracticeProgress.find({ studentId: req.targetStudent._id }).sort({ trainingDate: 1 });
  const map = new Map();
  for (const r of records) {
    if (!map.has(r.category)) map.set(r.category, { category: r.category, total: 0, count: 0, latest: r });
    const c = map.get(r.category); c.total += r.score; c.count += 1; c.latest = r;
  }
  const byCategory = Array.from(map.values()).map((c) => ({
    category: c.category,
    averageScore: Number((c.total / c.count).toFixed(2)),
    recordsCount: c.count,
    latestLevel: c.latest.performanceLevel,
    latestScore: c.latest.score,
  }));
  return sendSuccess(res, {
    totalRecords: records.length,
    averageScore: records.length ? Number((records.reduce((a, r) => a + r.score, 0) / records.length).toFixed(2)) : 0,
    byCategory,
  });
});

// ================= SPARRING FIXTURES =================

export const createFixture = asyncHandler(async (req, res) => {
  const { title, sessionDate, weightCategory, method = 'knockout', participantIds = [], redStudentId, blueStudentId } = req.body;
  if (!title || !weightCategory) throw new AppError('Title and weight category are required.', 400, 'VALIDATION_ERROR');

  let matches = [];
  let usedParticipantIds = participantIds;

  if (method === 'manual') {
    if (!redStudentId || !blueStudentId || redStudentId === blueStudentId) {
      throw new AppError('Select two different students for Red and Blue corners.', 400, 'INVALID_MATCH');
    }
    const targetDate = sessionDate ? new Date(sessionDate) : new Date();
    const dayStart = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate()));
    const dayEnd = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate(), 23, 59, 59, 999));
    const dup = await SparringFixture.exists({
      method: 'manual',
      weightCategory,
      sessionDate: { $gte: dayStart, $lte: dayEnd },
      participantIds: { $all: [redStudentId, blueStudentId] },
    });
    if (dup) {
      throw new AppError('A match between these two fighters already exists for this date and weight category.', 409, 'DUPLICATE_FIXTURE');
    }
    const [red, blue] = await Promise.all([Student.findById(redStudentId), Student.findById(blueStudentId)]);
    if (!red || !blue) throw new AppError('Selected students not found.', 404, 'STUDENT_NOT_FOUND');
    usedParticipantIds = [red._id, blue._id];
    matches = [{
      round: 1,
      roundLabel: 'Exhibition Match',
      matchNumber: 1,
      redCorner: toCorner(red),
      blueCorner: toCorner(blue),
      status: 'scheduled',
    }];
  } else {
    const students = await Student.find({ _id: { $in: participantIds } }).sort({ serialNumber: 1 });
    if (students.length < 2) throw new AppError('Select at least 2 students to generate a fixture.', 400, 'MIN_STUDENTS');
    usedParticipantIds = students.map((s) => s._id);

    if (method === 'round_robin') {
      let matchNo = 1;
      for (let i = 0; i < students.length; i += 1) {
        for (let j = i + 1; j < students.length; j += 1) {
          matches.push({
            round: 1,
            roundLabel: 'Round Robin',
            matchNumber: matchNo,
            redCorner: toCorner(students[i]),
            blueCorner: toCorner(students[j]),
            status: 'scheduled',
          });
          matchNo += 1;
        }
      }
    } else {
      // Knockout bracket (power of 2 with BYEs where needed)
      const shuffled = shuffle(students);
      let bracketSize = 2;
      while (bracketSize < shuffled.length) bracketSize *= 2;
      const totalRounds = Math.log2(bracketSize);
      const r1MatchesCount = bracketSize / 2;
      let matchNo = 1;

      const r1 = [];
      for (let i = 0; i < r1MatchesCount; i += 1) {
        const sA = shuffled[i * 2] || null;
        const sB = shuffled[i * 2 + 1] || null;
        const isBye = Boolean(sA && !sB);
        r1.push({
          round: 1,
          roundLabel: roundLabelFor(1, totalRounds),
          matchNumber: matchNo,
          redCorner: toCorner(sA),
          blueCorner: isBye ? { studentId: null, name: 'BYE', serialNumber: null, score: 0, gamJeom: 0 } : toCorner(sB),
          winnerId: isBye ? sA._id : null,
          winnerCorner: isBye ? 'red' : null,
          status: isBye ? 'bye' : 'scheduled',
        });
        matchNo += 1;
      }
      matches.push(...r1);

      // Placeholder future rounds
      let prevCount = r1MatchesCount;
      for (let r = 2; r <= totalRounds; r += 1) {
        const count = prevCount / 2;
        for (let i = 0; i < count; i += 1) {
          matches.push({
            round: r,
            roundLabel: roundLabelFor(r, totalRounds),
            matchNumber: matchNo,
            redCorner: toCorner(null),
            blueCorner: toCorner(null),
            status: 'scheduled',
          });
          matchNo += 1;
        }
        prevCount = count;
      }

      // Advance Round 1 BYEs straight into Round 2
      if (totalRounds > 1) {
        const r2Matches = matches.filter((m) => m.round === 2);
        r1.forEach((m, idx) => {
          if (m.status === 'bye' && m.winnerId) {
            const target = r2Matches[Math.floor(idx / 2)];
            if (target) {
              const slot = idx % 2 === 0 ? 'redCorner' : 'blueCorner';
              target[slot] = { ...m.redCorner, score: 0, gamJeom: 0 };
            }
          }
        });
      }
    }
  }

  const fixture = await SparringFixture.create({
    title,
    sessionDate: sessionDate ? new Date(sessionDate) : new Date(),
    weightCategory,
    method,
    participantIds: usedParticipantIds,
    matches,
    createdBy: req.user._id,
  });

  return sendSuccess(res, fixture, 'Sparring fixture created.', 201);
});

export const listFixtures = asyncHandler(async (_req, res) => {
  const fixtures = await SparringFixture.find()
    .populate('createdBy', 'name role')
    .sort({ sessionDate: -1, createdAt: -1 })
    .limit(50);
  return sendSuccess(res, fixtures);
});

export const updateFixtureMatch = asyncHandler(async (req, res) => {
  const { matchId, redScore, blueScore, redGamJeom, blueGamJeom, winnerCorner, status, notes } = req.body;
  const fixture = await SparringFixture.findById(req.params.id);
  if (!fixture) throw new AppError('Fixture not found.', 404, 'NOT_FOUND');

  const match = fixture.matches.id(matchId);
  if (!match) throw new AppError('Match not found in fixture.', 404, 'MATCH_NOT_FOUND');

  if (redScore !== undefined) match.redCorner.score = Math.max(0, Number(redScore));
  if (blueScore !== undefined) match.blueCorner.score = Math.max(0, Number(blueScore));
  if (redGamJeom !== undefined) match.redCorner.gamJeom = Math.max(0, Number(redGamJeom));
  if (blueGamJeom !== undefined) match.blueCorner.gamJeom = Math.max(0, Number(blueGamJeom));
  if (notes !== undefined) match.notes = notes;

  if (status) match.status = status;
  if (winnerCorner !== undefined) {
    match.winnerCorner = winnerCorner;
    if (winnerCorner === 'red') {
      match.winnerId = match.redCorner.studentId || null;
      match.status = 'completed';
    } else if (winnerCorner === 'blue') {
      match.winnerId = match.blueCorner.studentId || null;
      match.status = 'completed';
    } else if (winnerCorner === 'draw') {
      match.winnerId = null;
      match.status = 'completed';
    }
  }

  // Auto-advance winner in Knockout brackets
  if (fixture.method === 'knockout' && match.status === 'completed' && (match.winnerCorner === 'red' || match.winnerCorner === 'blue')) {
    const currentRoundMatches = fixture.matches.filter((m) => m.round === match.round);
    const idxInRound = currentRoundMatches.findIndex((m) => String(m._id) === String(match._id));
    const nextRoundMatches = fixture.matches.filter((m) => m.round === match.round + 1);
    if (nextRoundMatches.length > 0 && idxInRound >= 0) {
      const nextMatch = nextRoundMatches[Math.floor(idxInRound / 2)];
      const winnerObj = match.winnerCorner === 'red' ? match.redCorner : match.blueCorner;
      const slot = idxInRound % 2 === 0 ? 'redCorner' : 'blueCorner';
      nextMatch[slot] = {
        studentId: winnerObj.studentId,
        name: winnerObj.name,
        serialNumber: winnerObj.serialNumber,
        score: 0,
        gamJeom: 0,
      };
    }
  }

  // Mark entire fixture completed if every match is done
  if (fixture.matches.every((m) => m.status === 'completed' || m.status === 'bye')) {
    fixture.status = 'completed';
  }

  await fixture.save();
  return sendSuccess(res, fixture, 'Match score updated.');
});

export const deleteFixture = asyncHandler(async (req, res) => {
  await SparringFixture.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Fixture deleted.');
});
