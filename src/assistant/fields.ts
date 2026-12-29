// What a tool takes, as an assistant reads it (JSON Schema), and whether what it gave is that.

export interface Field {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
  description?: string;
  enum?: readonly string[];
  minimum?: number;
  maximum?: number;
  minItems?: number;
  items?: Field;
  properties?: Record<string, Field>;
  required?: string[];
  additionalProperties?: false;
}

export const text = (description: string): Field => ({ type: 'string', description });
export const oneOf = (choices: readonly string[], description: string): Field => ({ type: 'string', enum: choices, description });
export const whole = (minimum: number, maximum: number, description: string): Field => ({ type: 'integer', minimum, maximum, description });
export const amount = (minimum: number, maximum: number, description: string): Field => ({ type: 'number', minimum, maximum, description });
export const yes = (description: string): Field => ({ type: 'boolean', description });
export const listOf = (items: Field, description: string): Field => ({ type: 'array', items, minItems: 1, description });
/** A name that ends with `?` may be left out. */
export function fields(all: Record<string, Field>, description?: string): Field {
  const names = Object.keys(all);
  return {
    type: 'object', ...(description && { description }),
    properties: Object.fromEntries(names.map((name) => [name.replace('?', ''), all[name]])),
    required: names.filter((name) => !name.endsWith('?')), additionalProperties: false,
  };
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function wrongNumber({ type, minimum = -Infinity, maximum = Infinity }: Field, value: unknown, where: string): string | null {
  if (typeof value !== 'number' || (type === 'integer' && !Number.isInteger(value))) return `${where} has to be ${type === 'integer' ? 'a whole number' : 'a number'}`;
  return value >= minimum && value <= maximum ? null : `${where} has to be from ${minimum} to ${maximum}`;
}

function wrongObject({ properties = {}, required = [] }: Field, value: unknown, where: string): string | null {
  if (!isObject(value)) return `${where} has to be an object`;
  const missing = required.find((name) => !(name in value));
  if (missing) return `${where} lacks "${missing}"`;
  const unknown = Object.keys(value).find((name) => !(name in properties));
  if (unknown) return `${where} has no field "${unknown}": it takes ${Object.keys(properties).join(', ') || 'nothing'}`;
  return Object.entries(value).map(([name, one]) => wrongIn(properties[name], one, `${where}.${name}`)).find(Boolean) ?? null;
}

/** What is wrong in what was given, in words; null when nothing is. */
export function wrongIn(field: Field, value: unknown, where = 'arguments'): string | null {
  if (field.type === 'object') return wrongObject(field, value, where);
  if (field.type === 'number' || field.type === 'integer') return wrongNumber(field, value, where);
  if (field.type === 'array') {
    if (!Array.isArray(value) || value.length < (field.minItems ?? 0)) return `${where} has to be a list that is not empty`;
    return value.map((one, i) => wrongIn(field.items!, one, `${where}[${i}]`)).find(Boolean) ?? null;
  }
  if (typeof value !== field.type) return `${where} has to be a ${field.type}`;
  return !field.enum || field.enum.includes(String(value)) ? null : `${where} has to be one of ${field.enum.join(', ')}`;
}
