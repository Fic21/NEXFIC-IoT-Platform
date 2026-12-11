import type {
  DiscoveredField,
} from "../../../../../lib/rest-pull/api-discovery";

export type RestPullParameter = {
  code: string;
  name: string;
  dataType: "number" | "integer" | "string" | "boolean" | "json";
  unit: string;
  description: string;
  endpointName: string;
  externalKey: string;
  jsonPath: string;
  valueTransform: string;
  priority: number;
  isPrimary: boolean;
};

export function getValidSelectedDiscoveryFields(
  fields: DiscoveredField[],
  selectedFieldIds: string[],
): DiscoveredField[] {
  return fields.filter(
    (field) =>
      selectedFieldIds.includes(field.id) &&
      field.selector.kind === "json_path" &&
      Boolean(field.selector.jsonPath) &&
      ["number", "string", "boolean"].includes(field.dataType),
  );
}

export function buildDiscoveredParameters(
  fields: DiscoveredField[],
  selectedFieldIds: string[],
  endpointName: string,
  existingParameters: RestPullParameter[],
): RestPullParameter[] {
  const selectedFields = getValidSelectedDiscoveryFields(
    fields,
    selectedFieldIds,
  );

  const next = [...existingParameters];

  const usedCodes = new Set(
    next.map((p) => p.code.trim().toLowerCase()).filter(Boolean),
  );

  const existingPaths = new Set(
    next
      .filter((p) => p.endpointName === endpointName)
      .map((p) => p.jsonPath),
  );

  for (const field of selectedFields) {
    const jsonPath = field.selector.jsonPath!;

    if (existingPaths.has(jsonPath)) continue;

    const baseCode =
      field.sourceKey.trim().toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "parameter";

    let code = baseCode;
    let suffix = 2;

    while (usedCodes.has(code)) {
      code = `${baseCode}_${suffix++}`;
    }

    usedCodes.add(code);
    existingPaths.add(jsonPath);

    const dataType: "number" | "string" | "boolean" =
      field.dataType === "number"
        ? "number"
        : field.dataType === "boolean"
          ? "boolean"
          : "string";

    const newParameter: RestPullParameter = {
      code,
      name: field.sourceKey
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^./, (character) => character.toUpperCase()),
      dataType,
      unit: "",
      description: `Discovered from ${endpointName}. Sample: ${
        typeof field.sampleValue === "object"
          ? JSON.stringify(field.sampleValue)
          : String(field.sampleValue ?? "")
      }`,
      endpointName,
      externalKey: field.sourceKey,
      jsonPath,
      valueTransform: "",
      priority: next.length + 1,
      isPrimary: true,
    };

    const emptyIndex = next.findIndex(
      (p) => !p.code.trim() && !p.name.trim() && !p.jsonPath.trim(),
    );

    if (emptyIndex >= 0) {
      next[emptyIndex] = newParameter;
    } else {
      next.push(newParameter);
    }
  }

  return next;
}
