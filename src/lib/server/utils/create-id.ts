import { monotonicFactory } from "ulid";
import { parse, type GenericSchema, type InferOutput } from "valibot";

const nextUlid = monotonicFactory();

/** Monotonic ULID parsed through a brand schema — no cast into the brand. */
export const createId = <TSchema extends GenericSchema<string>>(
  schema: TSchema
): InferOutput<TSchema> => parse(schema, nextUlid());
