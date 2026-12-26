import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/customer-fields.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});
const exports = {};
new Function("require", "exports", outputText)(createRequire(import.meta.url), exports);
const { customerEditValues, createCustomerSchema, updateCustomerSchema, emptyCustomerForm } =
  exports;
const valid = {
  ...emptyCustomerForm,
  no: "000123",
  name: "Customer",
  address2: "Floor 2",
  stateCode: "DL",
};

test("null fields prefill as empty inputs and require completion before saving", () => {
  const form = customerEditValues({
    name: "Legacy",
    address2: null,
    stateCode: null,
    opsRep: null,
    status: "INACTIVE",
  });
  assert.equal(form.address2, "");
  assert.equal(form.stateCode, "");
  assert.equal(form.opsRep, "");
  assert.equal(form.status, "INACTIVE");
  assert.equal(updateCustomerSchema.safeParse(form).success, false);
});

test("required customer fields reject whitespace", () => {
  for (const field of ["no", "name", "address2", "stateCode"]) {
    assert.equal(
      createCustomerSchema.safeParse({ ...valid, [field]: "   " }).success,
      false,
      field,
    );
  }
});

test("new fields accept the length limit and reject longer values", () => {
  for (const [field, limit] of Object.entries({
    address2: 500,
    stateCode: 20,
    opsRep: 120,
    salesCode: 64,
    contactPersonPhoneNo: 40,
  })) {
    assert.equal(
      createCustomerSchema.safeParse({ ...valid, [field]: "x".repeat(limit) }).success,
      true,
      field,
    );
    assert.equal(
      createCustomerSchema.safeParse({ ...valid, [field]: "x".repeat(limit + 1) }).success,
      false,
      field,
    );
  }
});

test("editing preserves available values, status, and string phone and postal codes", () => {
  const customer = {
    ...valid,
    status: "INACTIVE",
    state: "Delhi",
    phoneNo: "+91 00123",
    postalCode: "001234",
    opsRep: "Ops",
    salesCode: "0007",
    contactPersonPhoneNo: "+1 00123",
    city: "City",
    address: "Street",
    email: "test@example.com",
  };
  const payload = updateCustomerSchema.parse(customerEditValues(customer));
  const { no, ...expected } = customer;
  assert.deepEqual(payload, expected);
  assert.equal("no" in payload, false);
});

test("serialized updates include cleared optional fields and use only the new keys", () => {
  const payload = JSON.parse(
    JSON.stringify(updateCustomerSchema.parse({ ...valid, status: "ACTIVE" })),
  );
  for (const field of [
    "address",
    "city",
    "state",
    "postalCode",
    "email",
    "phoneNo",
    "opsRep",
    "salesCode",
    "contactPersonPhoneNo",
  ]) {
    assert.equal(payload[field], "", field);
  }
  for (const field of ["customerCode", "pincode", "phone", "no"])
    assert.equal(field in payload, false);
  assert.equal(createCustomerSchema.parse(valid).no, "000123");
});
