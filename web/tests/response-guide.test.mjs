import test from 'node:test';
import assert from 'node:assert/strict';
import { responseGuide, exclusiveOutputs, prettyValue } from '../app/lib/response-guide.ts';
const invocation = { agent:'prepare.writer', prompt:'Prepare the report. Full details follow.', contract:'( prepare.packet | prepare.blocked )', allowed_effects:{'prepare.packet':'string','prepare.blocked':'string'}, trigger_values:{} };
test('double-encoded values display decoded', () => {
  const value = JSON.stringify(JSON.stringify({ mode:'draft', projectRoot:null }));
  assert.doesNotMatch(prettyValue(value), /\\"/);
});
test('alternative outcomes do not misrepresent conjunctions or nested contracts', () => {
  assert.deepEqual(exclusiveOutputs(invocation), ['prepare.packet','prepare.blocked']);
  assert.equal(exclusiveOutputs({...invocation,contract:'prepare.packet , prepare.blocked'}), null);
  assert.equal(exclusiveOutputs({...invocation,contract:'( prepare.packet | prepare.blocked ), other'}), null);
});
test('copy comes only from the invocation, never from request fields or names', () => {
  const single = {...invocation, contract:'prepare.report_draft', allowed_effects:{'prepare.report_draft':'string'}};
  assert.equal(responseGuide(single).title, 'Provide report draft');
  assert.equal(responseGuide(invocation).title, 'Submit a response');
  assert.equal(responseGuide(invocation).summary, 'Prepare the report.');
  const request = {...invocation, agent:'prepare.chatgpt', trigger_values:{request:{productionAuthorized:false, dateNewYork:null, storyBrief:null}}};
  assert.deepEqual(responseGuide(request), responseGuide(invocation));
});

test('the authored question tells a preference from an observed count, even with the same output', () => {
  const count = { ...invocation, reaction: 'order.read', allowed_effects: { 'order.quantity': 'int' } };
  const snapshot = { reactions: [{ name: count.reaction, title: 'Choose the notebook quantity' }] };
  for (const question of ['How many notebooks would you like a quote for?', 'How many notebooks are on the shelf right now?']) {
    const details = 'Enter a whole number from 1 to 100.';
    const copy = responseGuide({ ...count, prompt: question + '\n' + details }, snapshot);
    assert.equal(copy.title, question);
    assert.equal(copy.summary, details);
    assert.deepEqual(copy.instructions, []);
    assert.equal(copy.showFullInstructions, false);
  }
  const legacy = responseGuide({ ...count, prompt: 'Enter 3 for the sample order.' }, snapshot);
  assert.equal(legacy.title, 'Choose the notebook quantity');
  assert.equal(legacy.summary, 'Enter 3 for the sample order.');
});

test('a question keeps long instructions accessible and leaves a later question inside a manual task', () => {
  const long = 'How many bottles did you count? Include sealed bottles. ' + 'Additional instructions. '.repeat(20);
  assert.equal(responseGuide({ ...invocation, prompt: long }).showFullInstructions, true);
  assert.equal(responseGuide({ ...invocation, prompt: 'Review the packet. Is it complete?' }).title, 'Submit a response');
});
