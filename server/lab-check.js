import { labs } from '../src/features/laboratories/catalog.js';
import { models, calculate } from '../src/features/laboratories/models.js';
import { observationEnd } from '../src/features/laboratories/execution.js';
import { checkComprehension, cleanAnswers } from '../src/features/laboratories/comprehension.js';
import { assessmentConditions, modelVersion } from '../src/features/laboratories/measurement-data.js';
import {
 practicalModels, practicalState, practicalReadings, capturePractical, checkPractical
} from '../src/features/laboratories/practical.js';

const byId = new Map(labs.map(lab => [lab.id, lab]));
const MIN_NOTE = 10;
const MIN_CONDITIONS = 3;

// JSON stores a non-finite reading as null; browsers may differ in the last digits of Math functions.
const agrees = (saved, expected) => Number.isFinite(expected)
 ? Number.isFinite(saved) && Math.abs(saved - expected) <= 1e-6 * Math.max(1, Math.abs(expected))
 : saved === null;

// Instrument labs store what the student read and worked out, so the reading is rebuilt from the same conditions.
function instrumentValues(lab, parameters, time, sample) {
 const [first, second] = sample.values;
 const practical = practicalState({
  counterMass: first, cycles: sample.observables?.cycles, answer: lab.model === 'microscope' ? String(second) : '1'
 });
 practical.zeroed = true;
 if (lab.model !== 'lever') {
  if (capturePractical(lab, parameters, Infinity, practical) !== 'captured') return null;
  // The typed answer is kept only for the microscope; elsewhere the reading itself is checked.
  if (lab.model !== 'microscope') practical.answer = String(checkPractical(lab, parameters, practical).estimate);
 }
 practical.verified = true;
 if (!checkPractical(lab, parameters, practical).passed) return null;
 return practicalReadings(lab, parameters, calculate(lab, parameters, time), {executionMode: 'manual', practical});
}

function genuineSample(lab, sample) {
 const {controls, outputs} = models[lab.model];
 if (!sample || typeof sample !== 'object' || sample.model !== lab.model || sample.modelVersion !== modelVersion(lab)) return null;
 const parameters = {};
 for (const {key, min, max} of controls) {
  const value = sample.parameters?.[key];
  if (!Number.isFinite(value) || value < min || value > max) return null;
  parameters[key] = value;
 }
 const {time, values} = sample;
 if (!Number.isFinite(time) || time < 0 || time > observationEnd(lab, parameters) + 1e-6) return null;
 if (!Array.isArray(values) || values.length !== outputs.length) return null;
 const expected = practicalModels.has(lab.model)
  ? instrumentValues(lab, parameters, time, sample) : calculate(lab, parameters, time);
 return expected?.every((value, index) => agrees(values[index], value)) ? {...sample, parameters} : null;
}

/**
 * Repeats on the server every condition for finishing a lab instead of trusting the browser's `completed` flag.
 * Returns null for records that are not catalog labs, otherwise the list of unmet requirements.
 */
export function missingWork(labId, record) {
 const lab = byId.get(labId);
 if (!lab || lab.model === 'language') return null;
 const missing = [];
 const noted = text => typeof text === 'string' && text.trim().length >= MIN_NOTE;
 if (!noted(record.hypothesis) || !noted(record.conclusion)) missing.push('notes');
 const samples = (Array.isArray(record.samples) ? record.samples.slice(-100) : [])
  .map(sample => genuineSample(lab, sample)).filter(Boolean);
 if (assessmentConditions(lab, {samples}) < MIN_CONDITIONS) missing.push('measurements');
 if (!checkComprehension(lab, cleanAnswers(record.quiz?.answers)).every(Boolean)) missing.push('questions');
 return missing;
}
