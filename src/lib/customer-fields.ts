import { z } from "zod";

import type { BusinessCustomerResponse } from "@/services/admin-api.service";

export const editableCustomerSchema = z.object({
  name: z.string().trim().min(1, "Customer Name is required"),
  address: z.string().trim(),
  address2: z.string().trim().min(1, "Address 2 is required").max(500),
  city: z.string().trim(),
  state: z.string().trim(),
  stateCode: z.string().trim().min(1, "State Code is required").max(20),
  postalCode: z.string().trim(),
  email: z.string().trim(),
  phoneNo: z.string().trim(),
  opsRep: z.string().trim().max(120),
  salesCode: z.string().trim().max(64),
  contactPersonPhoneNo: z.string().trim().max(40),
});

export const createCustomerSchema = editableCustomerSchema.extend({
  no: z.string().trim().min(1, "Customer No. is required"),
});

export const updateCustomerSchema = editableCustomerSchema.extend({
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type CustomerForm = z.infer<typeof createCustomerSchema>;
export type EditCustomerForm = z.infer<typeof updateCustomerSchema>;

export function customerEditValues(customer?: BusinessCustomerResponse): EditCustomerForm {
  return {
    name: customer?.name ?? "",
    address: customer?.address ?? "",
    address2: customer?.address2 ?? "",
    city: customer?.city ?? "",
    state: customer?.state ?? "",
    stateCode: customer?.stateCode ?? "",
    postalCode: customer?.postalCode ?? "",
    email: customer?.email ?? "",
    phoneNo: customer?.phoneNo ?? "",
    opsRep: customer?.opsRep ?? "",
    salesCode: customer?.salesCode ?? "",
    contactPersonPhoneNo: customer?.contactPersonPhoneNo ?? "",
    status: customer?.status ?? "ACTIVE",
  };
}

const { status: _status, ...emptyEditableValues } = customerEditValues();
export const emptyCustomerForm: CustomerForm = { no: "", ...emptyEditableValues };
