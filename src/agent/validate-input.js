// A small JSON Schema subset for WebMCP tool input; no schema library.
// Supported: type, properties, required, additionalProperties: false, enum,
// minLength, maxLength, pattern, minimum, maximum. Errors start with the
// field path so an agent can correct its call.
const TYPES = {
  object: (v) => v !== null && typeof v === 'object' && !Array.isArray(v),
  string: (v) => typeof v === 'string',
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  integer: (v) => Number.isInteger(v),
  boolean: (v) => typeof v === 'boolean',
};

const join = (path, key) => (path ? `${path}.${key}` : key);

function check(schema, value, path, errors) {
  const name = path || 'input';
  if (schema.type && !TYPES[schema.type](value)) {
    errors.push(`${name}: must be ${schema.type}`);
    return;
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${name}: must be one of ${schema.enum.join(', ')}`);
  }
  if (typeof value === 'string') {
    const length = [...value].length;
    if (schema.minLength !== undefined && length < schema.minLength) {
      errors.push(`${name}: needs at least ${schema.minLength} characters`);
    }
    if (schema.maxLength !== undefined && length > schema.maxLength) {
      errors.push(`${name}: allows at most ${schema.maxLength} characters`);
    }
    if (schema.pattern && !new RegExp(schema.pattern, 'u').test(value)) {
      errors.push(`${name}: does not match ${schema.pattern}`);
    }
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(`${name}: must be at least ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(`${name}: must be at most ${schema.maximum}`);
    }
  }
  if (schema.type === 'object') {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) {
        errors.push(`${join(path, key)}: is required`);
      }
    }
    for (const [key, child] of Object.entries(value)) {
      const childSchema = schema.properties?.[key];
      if (childSchema) check(childSchema, child, join(path, key), errors);
      else if (schema.additionalProperties === false) {
        errors.push(`${join(path, key)}: is not an allowed property`);
      }
    }
  }
}

export function validateInput(schema, value) {
  const errors = [];
  check(schema, value, '', errors);
  return errors.length ? { ok: false, errors } : { ok: true };
}
