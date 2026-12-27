import assert from 'node:assert/strict';
import {
  calculateStudentOverallAverage,
  computeAnnualCumulativeForStudent,
  computeClassRankings,
  computeSubjectPositionsForStudent,
  getSubjectScoreTotal
} from '../src/utils/grading';
import type { Student, SubjectScore, TermType } from '../src/types';

const session = '2026/2027';
const terms: TermType[] = ['First Term', 'Second Term', 'Third Term'];
const score = (StudentID: string, Term: TermType, Subject: string, CA1: number | null, CA2: number | null, Exam: number | null, UpdatedAt?: string): SubjectScore => ({
  StudentID, Term, Session: session, Subject, CA1, CA2, Exam,
  Total: CA1 === null && CA2 === null && Exam === null ? null : (CA1 ?? 0) + (CA2 ?? 0) + (Exam ?? 0),
  UpdatedAt
});

// Missing components add zero, while a recorded zero remains a recorded assessment.
assert.equal(getSubjectScoreTotal(score('A', 'First Term', 'Mathematics', 0, null, null)), 0);
assert.equal(getSubjectScoreTotal(score('A', 'First Term', 'Mathematics', null, null, null)), null);
assert.deepEqual(calculateStudentOverallAverage([
  { subject: 'Mathematics', total: 90 },
  { subject: 'English', total: null },
  { subject: 'Science', total: null }
]), { completedCount: 1, totalMarks: 90, average: 30 });

const annual = (scores: SubjectScore[]) => computeAnnualCumulativeForStudent('A', session, scores, ['Mathematics'], 'Primary 1');
const allThreeTerms = terms.map((term) => score('A', term, 'Mathematics', 20, 20, 60));
assert.equal(annual([]).promotionStatus, 'Pending', 'No-result pupils must remain pending');
assert.equal(annual(allThreeTerms).promotionStatus, 'Promoted to Primary 2');

// 7/9 = 77.78%: manual review. 8/9 = 88.89%: normal promotion criteria apply.
const sevenOfNine = [
  score('A', 'First Term', 'Mathematics', 20, 20, 60),
  score('A', 'Second Term', 'Mathematics', 20, null, 60),
  score('A', 'Third Term', 'Mathematics', 20, null, 60)
];
assert.equal(annual(sevenOfNine).recordedAssessmentCount, 7);
assert.equal(annual(sevenOfNine).promotionStatus, 'Manual Review Required');
const eightOfNine = sevenOfNine.map((row) => row.Term === 'Second Term' ? { ...row, CA2: 20 } : row);
assert.equal(annual(eightOfNine).recordedAssessmentCount, 8);
assert.equal(annual(eightOfNine).promotionStatus, 'Promoted to Primary 2');
const fiveSubjects = ['Mathematics', 'English', 'Science', 'History', 'ICT'];
const exactEighty = terms.flatMap((term) =>
  fiveSubjects.slice(0, 4).map((subject) => score('A', term, subject, 20, 20, 60))
);
const exactEightyResult = computeAnnualCumulativeForStudent('A', session, exactEighty, fiveSubjects, 'Primary 1');
assert.equal(exactEightyResult.expectedAssessmentCount, 45);
assert.equal(exactEightyResult.recordedAssessmentCount, 36);
assert.equal(exactEightyResult.completionPercentage, 80);
assert.equal(exactEightyResult.promotionStatus, 'Promoted to Primary 2', 'Exactly 80% must pass the completion gate');
const belowEighty = exactEighty.map((item, index) => index === 0 ? { ...item, CA1: null } : item);
assert.equal(computeAnnualCumulativeForStudent('A', session, belowEighty, fiveSubjects, 'Primary 1').promotionStatus, 'Manual Review Required');

// 36/45 = exactly 80%: this must proceed to the existing promotion criteria.
const fiveSubjects = ['Mathematics', 'English', 'Science', 'Social Studies', 'French'];
const exact80Scores = terms.flatMap((term) =>
  fiveSubjects.map((subject) => score('A', term, subject, 0, null, 0))
);
for (let i = 0; i < 6; i++) exact80Scores[i].CA2 = 0;
const exact80 = computeAnnualCumulativeForStudent('A', session, exact80Scores, fiveSubjects, 'Primary 1');
assert.equal(exact80.expectedAssessmentCount, 45);
assert.equal(exact80.recordedAssessmentCount, 36);
assert.equal(exact80.completionPercentage, 80);
assert.equal(exact80.promotionStatus, 'Advised to Repeat Primary 1');

// Missing every exam in one term takes priority over the 80% check.
const missingSecondTermExam = [
  score('A', 'First Term', 'Mathematics', 20, 20, 60),
  score('A', 'Second Term', 'Mathematics', 20, 20, null),
  score('A', 'Third Term', 'Mathematics', 20, 20, 60)
];
assert.equal(annual(missingSecondTermExam).promotionStatus, 'Pending');

const pupils: Student[] = [
  { StudentID: 'A', FullName: 'Pupil A', Class: 'Primary 1' },
  { StudentID: 'B', FullName: 'Pupil B', Class: 'Primary 1' },
  { StudentID: 'C', FullName: 'Pupil C', Class: 'Primary 1' }
];
const classScores = [
  score('A', 'First Term', 'Mathematics', 0, null, null),
  score('B', 'First Term', 'Mathematics', 10, null, null)
];
const rankings = computeClassRankings(pupils, classScores, session, 'First Term', ['Mathematics', 'English']);
assert.equal(rankings.find((row) => row.student.StudentID === 'A')?.positionNumber, 2, 'A recorded zero must still rank');
assert.equal(rankings.find((row) => row.student.StudentID === 'C')?.positionLabel, '—', 'No-result pupil must have no position');

// Subject rank must use the same duplicate-row resolver as the report card, not the maximum duplicate total.
const duplicateScores = [
  score('A', 'First Term', 'Mathematics', 20, 20, 40, '2026-01-01T00:00:00.000Z'),
  score('A', 'First Term', 'Mathematics', 10, 10, 20, '2026-01-02T00:00:00.000Z'),
  score('B', 'First Term', 'Mathematics', 20, 20, 20, '2026-01-01T00:00:00.000Z')
];
const subjectPositions = computeSubjectPositionsForStudent(pupils[0], pupils, duplicateScores, session, 'First Term', ['Mathematics']);
assert.equal(subjectPositions.mathematics, '2nd');

console.log('Grading and promotion regression checks passed.');