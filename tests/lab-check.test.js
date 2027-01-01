import test from 'node:test';
import assert from 'node:assert/strict';
import { labs } from '../src/features/laboratories/catalog.js';
import { models, parametersFor } from '../src/features/laboratories/models.js';
import { observationEnd } from '../src/features/laboratories/execution.js';
import { correctComprehension } from '../src/features/laboratories/comprehension.js';
import { measurement } from '../src/features/laboratories/measurement-data.js';
import { isWeighingLab } from '../src/features/laboratories/chemistry-protocol.js';
import {
 practicalModels, practicalState, titrationSamples, practicalMeasurement, capturePractical, checkPractical
} from '../src/features/laboratories/practical.js';
import { missingWork } from '../server/lab-check.js';

// Takes one reading the way the lab page does, including the balance, zeroing and the typed answer.
function read(lab, parameters) {
 const time = observationEnd(lab, parameters), sample = measurement(lab, parameters, time);
 if (isWeighingLab(lab)) Object.assign(sample, {protocol: 'weighing-v1', verified: true});
 if (!practicalModels.has(lab.model)) return sample;
 const practical = practicalState({counterMass: parameters.m * parameters.l / parameters.r, cycles: 4});
 if (lab.model !== 'lever') {
  practical.zeroed = true;
  if (capturePractical(lab, parameters, Infinity, practical) !== 'captured') return null;
  practical.answer = '1';
  practical.answer = String(Number(checkPractical(lab, parameters, practical).estimate.toFixed(4)));
 }
 practical.verified = true;
 const observed = practicalMeasurement(lab, parameters, time, {executionMode: 'manual', practical});
 return observed && Object.assign(sample, observed);
}
function honestRecord(lab) {
 const samples = new Map(), base = {...parametersFor(lab), ...lab.presets[0].parameters};
 const add = parameters => {
  const key = JSON.stringify(parameters);
  const sample = samples.size < 3 && !samples.has(key) && read(lab, parameters);
  if (sample) samples.set(key, sample);
 };
 for (const preset of lab.presets) add({...base, ...preset.parameters});
 // Neutral point of each unknown acid: 25 ml of it against 0.1 M titrant.
 if (lab.model === 'titration') for (const a of titrationSamples(lab)) add({...base, a, v: Number((a * 250).toFixed(1))});
 for (const control of models[lab.model].controls) {
  for (let i = 0; i <= 100 && samples.size < 3; i++) {
   const value = Number((control.min + Math.round((control.max - control.min) * i / 100 / control.step) * control.step).toFixed(5));
   if (value <= control.max) add({...base, [control.key]: value});
  }
 }
 // The browser sends JSON, so the check sees exactly what survives it.
 return JSON.parse(JSON.stringify({
  hypothesis: 'Величина изменится', conclusion: 'Гипотеза подтвердилась', completed: true,
  samples: [...samples.values()], quiz: {answers: correctComprehension(lab).map(String), passed: true}
 }));
}

test('honest work is accepted in every catalog lab', () => {
 for (const lab of labs) assert.deepEqual(missingWork(lab.id, honestRecord(lab)), [], lab.id);
});

test('a bare completed flag is rejected in every catalog lab', () => {
 for (const lab of labs) {
  assert.deepEqual(missingWork(lab.id, {completed: true, quiz: {passed: true}}), ['notes', 'measurements', 'questions'], lab.id);
 }
});

test('invented readings are rejected in every catalog lab', () => {
 for (const lab of labs) {
  const record = honestRecord(lab);
  for (const sample of record.samples) sample.values = sample.values.map(value => (value ?? 0) * 1.5 + 7);
  assert.deepEqual(missingWork(lab.id, record), ['measurements'], lab.id);
 }
});

test('repeated, demonstration, outdated and malformed measurements do not count', () => {
 const lab = labs.find(item => item.id === 'physics-8-1');
 const reject = change => {
  const record = honestRecord(lab);
  change(record);
  assert.deepEqual(missingWork(lab.id, record), ['measurements']);
 };
 reject(record => { record.samples = record.samples.map((_, i) => ({...record.samples[0], parameters: {...record.samples[0].parameters, extra: i}})); });
 reject(record => { record.samples[1].source = 'demonstration'; });
 reject(record => { record.samples[1].modelVersion = 'old'; });
 reject(record => { record.samples[1].time = 1e9; });
 for (const samples of [null, 'x', {}, [null, 1, {}], Array(3).fill({model: lab.model})]) reject(record => { record.samples = samples; });
 reject(record => { for (const sample of record.samples) delete sample.parameters; });
});

test('each question is checked and unknown records are left alone', () => {
 const lab = labs.find(item => item.id === 'physics-8-1');
 for (const index of [0, 1, 2]) {
  const record = honestRecord(lab);
  record.quiz.answers[index] = '987654';
  assert.deepEqual(missingWork(lab.id, record), ['questions']);
 }
 assert.equal(missingWork('test', {completed: true}), null);
});
