import test from "node:test";
import assert from "node:assert/strict";
import { transferOptions } from "./transferOptions.mjs";
test("bank transfers require opt-in and preserve legacy gift-only settings", () => {
  assert.deepEqual(transferOptions({}), {supportsBankTransfer:false, supportsGiftTransfer:false});
  assert.deepEqual(transferOptions({MARSA_GIFT_TRANSFER:"1"}), {supportsBankTransfer:false, supportsGiftTransfer:true});
  assert.deepEqual(transferOptions({MARSA_BANK_TRANSFER:"1"}), {supportsBankTransfer:true, supportsGiftTransfer:true});
});
