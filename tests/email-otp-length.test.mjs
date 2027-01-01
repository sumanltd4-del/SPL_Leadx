import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EMAIL_OTP_LENGTH,isEmailOtp,normalizeEmailOtp} from '../src/lib/emailOtp.js';
const source = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('email OTP is exactly six ASCII digits, including leading zeros',()=>{
 assert.equal(EMAIL_OTP_LENGTH,6);
 for(const value of ['000001','123456','987654']) assert.equal(isEmailOtp(value),true);
 for(const value of ['12345','1234567','12345678','abcdef','12345a',' 123456','123456\n',123456,null]) assert.equal(isEmailOtp(value),false);
 assert.equal(normalizeEmailOtp('01 23-45'), '012345');
 assert.equal(normalizeEmailOtp('12345678'),'123456');
});
test('every email OTP entry enforces the same helper and length',()=>{
 for(const path of ['src/pages/LoginPage.jsx','src/pages/RegisterPage.jsx','src/pages/VerifyEmailPage.jsx','src/pages/SecurityAccountPage.jsx','src/pages/DeleteAccountPage.jsx']){
  const code=source(path);
  assert.match(code,/isEmailOtp\(/);
  assert.match(code,/(?:maxLength|length)=\{EMAIL_OTP_LENGTH\}/);
  assert.doesNotMatch(code,/8-digit|8-Digit|\\d\{6,8\}|\\d\{8\}|(?:maxLength|length)=\{8\}/);
 }
 assert.match(source('src/context/AuthContext.jsx'),/!isEmailOtp\(cleanToken\)/);
});
test('phone onboarding and staff MFA remain distinct six-digit flows',()=>{
 assert.match(source('supabase/functions/spl-onboarding/handler.mjs'),/pinPattern\.test\(input\.otp\)/);
 assert.match(source('src/components/AccessMfaGate.jsx'),/6-digit authenticator code/);
 assert.match(source('src/pages/RegisterPage.jsx'),/6-digit SMS code/);
});
