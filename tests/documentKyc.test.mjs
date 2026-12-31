import {test} from "node:test";
import assert from "node:assert/strict";
import {parsePanText,isAdult,PAN_FORMAT} from "../src/utils/documentKyc.js";
test("OCR extracts likely labels and does not mistake father's name",()=>{
  assert.deepEqual(parsePanText("INCOME TAX DEPARTMENT\nName: SAMPLE TEST ONLY\nDate of Birth\n01/01/1990\nABCPD1234E"),{name:"SAMPLE TEST ONLY",pan:"ABCPD1234E",dob:"1990-01-01"});
  assert.equal(parsePanText("Father's Name\nSAMPLE FATHER").name,"");
  assert.equal(parsePanText("31/02/1990").dob,"");
});
test("adult cutoff and PAN pattern are format checks only",()=>{
  assert.equal(isAdult("2010-01-01",new Date("2026-12-30")),false);
  assert.equal(isAdult("2008-12-30",new Date("2026-12-30")),true);
  assert.equal(PAN_FORMAT.test("INVALID"),false);
});
test("older unlabeled layout, newer labels, OCR substitutions and ambiguous PAN candidates",()=>{
  assert.deepEqual(parsePanText("INCOME TAX DEPARTMENT\nABCPD1234E\nSAMPLE TEST ONLY\nSAMPLE PARENT\n1/1/1990\nSIGNATURE"),{name:"SAMPLE TEST ONLY",pan:"ABCPD1234E",dob:"1990-01-01"});
  assert.deepEqual(parsePanText("Name\nSAMPLE TEST ONLY\nPermanent Account Number: ABC P D 1 2 3 4 E\nDOB 01-01-1990"),{name:"SAMPLE TEST ONLY",pan:"ABCPD1234E",dob:"1990-01-01"});
  assert.equal(parsePanText("PAN: ABCPD12O4E").pan,"ABCPD1204E");
  assert.equal(parsePanText("ABCPD1234E\nZZZPZ0000Z").pan,"");
  assert.equal(parsePanText("Name\nSAMPLE TEST ONLY\nFather's Name\nSAMPLE FATHER\nDOB 31/02/1990").dob,"");
});
