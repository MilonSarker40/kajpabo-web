import type {
  EmploymentType,
  JobEmploymentType,
  JobWorkMode,
} from "@prisma/client";

export interface JobEmploymentInput {
  employmentType?: EmploymentType;
  employmentTypes?: JobEmploymentType[];
  workMode?: JobWorkMode;
}

export interface JobEmploymentState {
  employmentType: EmploymentType;
  employmentTypes: JobEmploymentType[];
  workMode: JobWorkMode | null;
}

export function hasEmploymentChange(input: JobEmploymentInput) {
  return input.employmentType !== undefined ||
    input.employmentTypes !== undefined ||
    input.workMode !== undefined;
}

// Old records or older clients may have only the scalar value.
export function readEmploymentState(job: JobEmploymentState): JobEmploymentState {
  return {
    employmentType: job.employmentType,
    employmentTypes: job.employmentTypes?.length
      ? [...job.employmentTypes]
      : job.employmentType === "REMOTE"
        ? []
        : [job.employmentType],
    workMode: job.workMode ?? (job.employmentType === "REMOTE" ? "REMOTE" : null),
  };
}

// TEMPORARY is not in the legacy enum. CONTRACT is a compatibility
// projection only; new readers always use employmentTypes.
function legacyProjection(types: JobEmploymentType[]): EmploymentType {
  const primary = types[0];
  if (!primary) return "REMOTE";
  return primary === "TEMPORARY" ? "CONTRACT" : primary;
}

export function resolveEmployment(
  input: JobEmploymentInput,
  previous?: JobEmploymentState,
): JobEmploymentState {
  const current = previous ? readEmploymentState(previous) : undefined;

  // Explicit new array always wins over the legacy scalar.
  if (input.employmentTypes !== undefined) {
    const employmentTypes = [...new Set(input.employmentTypes)];
    if (!employmentTypes.length) {
      throw new Error("At least one employment type is required");
    }
    return {
      employmentType: legacyProjection(employmentTypes),
      employmentTypes,
      workMode: input.workMode ?? current?.workMode ?? null,
    };
  }

  if (input.employmentType !== undefined) {
    // Old clients may send back the same scalar on every edit.
    // Do not silently collapse a newer multi-select record.
    if (current && input.employmentType === current.employmentType) {
      return { ...current, workMode: input.workMode ?? current.workMode };
    }

    // REMOTE describes location, not an employment relationship.
    if (input.employmentType === "REMOTE") {
      const types = current?.employmentTypes ?? [];
      return {
        employmentType: types.length ? legacyProjection(types) : "REMOTE",
        employmentTypes: types,
        workMode: "REMOTE",
      };
    }

    return {
      employmentType: input.employmentType,
      employmentTypes: [input.employmentType],
      workMode: input.workMode ?? current?.workMode ?? null,
    };
  }

  if (!current) {
    throw new Error("Employment information is required");
  }

  return { ...current, workMode: input.workMode ?? current.workMode };
}
