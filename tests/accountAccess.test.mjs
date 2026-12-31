import test from 'node:test';
import assert from 'node:assert/strict';
import {portalDestination, documentReviewError, matchesSubmittedDocument} from '../src/utils/accountAccess.js';

const staff={user_id:'test-staff',role:'staff',session_valid:true,mfa:false,permissions:['members.read']};
test('scoped staff reaches MFA-gated workspace, never unrestricted admin',()=>{
  assert.equal(portalDestination(staff,'test-staff'),'/staff');
  assert.equal(portalDestination(staff,'test-staff','admin'),'/staff');
  assert.equal(portalDestination(staff,'other-user'),null);
  assert.equal(portalDestination({...staff,session_valid:false},'test-staff'),null);
  assert.equal(portalDestination({...staff,role:'member'},'test-staff'),null);
});
test('owner and genuine legacy administrator preserve admin routes',()=>{
  assert.equal(portalDestination({...staff,role:'super_admin'},'test-staff'),'/admin');
  assert.equal(portalDestination({...staff,role:'member'},'test-staff','admin'),'/admin');
  assert.equal(portalDestination({...staff,role:'none'},'test-staff','admin'),null);
});
test('manual review transcription is exact and errors are actionable',()=>{
  const fixture={name:'SYNTHETIC TEST',pan_mask:'••••••123Z'};
  assert.equal(matchesSubmittedDocument(fixture,' SYNTHETIC TEST ','123Z'),true);
  assert.equal(matchesSubmittedDocument(fixture,'SYNTHETIC OTHER','123Z'),false);
  assert.equal(matchesSubmittedDocument(fixture,'SYNTHETIC TEST','123Y'),false);
  assert.match(documentReviewError('approve',{message:'Existing identity conflict; use separate identity review'}),/conflicting trusted/);
  assert.match(documentReviewError('approve',{message:'Document details must match'}),/do not match/);
  assert.match(documentReviewError('approve',{message:'Open evidence again before deciding'}),/reopen/);
  assert.match(documentReviewError('open',{message:'Own request'}),/independent/);
});
