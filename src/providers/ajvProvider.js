// Fluent JSON-schema builder for route validation.
//
//   const V = require('../providers/ajvProvider');
//   body: V.schema({ email: V.email().max(254).label('Email').required() })
//
// The built schemas are compiled by Fastify's own Ajv (see app.js). Each field
// carries an `errorMessage` object ({ keyword: message }) that
// utils/validation-error.js reads to answer with readable messages.

// `transform` keyword: changes a string before the keywords after it run,
// e.g. V.string().transform(['trim', 'toLowerCase']).enum(['low', 'high']).
const TRANSFORMS = {
  trim: s => s.trim(),
  trimStart: s => s.trimStart(),
  trimEnd: s => s.trimEnd(),
  toLowerCase: s => s.toLowerCase(),
  toUpperCase: s => s.toUpperCase(),
};

const transformKeyword = {
  keyword: 'transform',
  // No `type` and `before: 'enum'` put it in Ajv's first rule group, so enum,
  // maxLength, pattern... all see the transformed string
  before: 'enum',
  modifying: true,
  errors: false,
  schemaType: 'array',
  compile: names => {
    const steps = names.map(name => {
      if (!TRANSFORMS[name]) throw new Error(`Unknown transform "${name}"`);
      return TRANSFORMS[name];
    });
    return (data, ctx) => {
      // Non-strings are left to the type check; the top-level value has no parent to write back to
      if (typeof data === 'string' && ctx && ctx.parentData !== undefined && ctx.parentDataProperty !== undefined) {
        ctx.parentData[ctx.parentDataProperty] = steps.reduce((value, step) => step(value), data);
      }
      return true;
    };
  },
};

const DEFAULT_ENFORCE_CAMEL_CASE = true;
const CAMEL_CASE_PATTERN = '^[a-z][a-zA-Z0-9]*$';
const CAMEL_CASE_MESSAGE = 'Top-level keys must be camelCase';

const DEFAULT_MESSAGES = {
  type: '{label} must be of type {type}',
  format: '{label} is not in the correct format',
  pattern: '{label} does not match the expected pattern',
  minLength: '{label} must be at least {minLength} characters long',
  maxLength: '{label} must be at most {maxLength} characters long',
  minimum: '{label} must be greater than or equal to {minimum}',
  maximum: '{label} must be less than or equal to {maximum}',
  exclusiveMinimum: '{label} must be greater than {exclusiveMinimum}',
  exclusiveMaximum: '{label} must be less than {exclusiveMaximum}',
  multipleOf: '{label} must be a multiple of {multipleOf}',
  required: '{label} is required',
  const: '{label} must be exactly {const}',
  enum: '{label} must be one of the following values: {enum}',
  uniqueItems: '{label} must not contain duplicate values',
  minItems: '{label} must contain at least {minItems} item(s)',
  maxItems: '{label} must contain at most {maxItems} item(s)',
  minProperties: '{label} must have at least {minProperties} properties',
  maxProperties: '{label} must have at most {maxProperties} properties',
  additionalProperties: '{label} contains unknown or not allowed properties',
  propertyNames: 'Each property name in {label} must match the expected pattern or constraints',
  dependentRequired: '{label} requires the following property(ies): {dependentRequired}',
  patternProperties: 'One or more properties in {label} do not match required patterns',
  // 🔁 Conditional / combinators
  if: '{label} does not meet required conditions',
  then: '{label} fails conditional validation (then)',
  else: '{label} fails conditional validation (else)',
  allOf: '{label} must satisfy all of the required conditions',
  anyOf: '{label} must satisfy at least one of the allowed conditions',
  oneOf: '{label} must satisfy exactly one of the allowed conditions',
  not: '{label} must not match the restricted pattern',
};

function interpolate(template, data = {}) {
  return template.replace(/{(.*?)}/g, (_, key) => {
    const value = data[key];
    return Array.isArray(value) ? value.join(', ') : value ?? '';
  });
}

// SchemaBuilder class for fluent schema generation
class SchemaBuilder {
  constructor(type = null) {
    this.schema = type ? { type } : {};
    this.meta = { label: null, messages: {} };
    this.isRequired = false;
    this._allowAdditionalProps = false;
  }

  // Fluent configuration methods
  label(label) {
    this.meta.label = label;
    return this;
  }

  propertyNames(schema) {
    this.schema.type = 'object';
    this.schema.propertyNames = schema;
    return this;
  }

  // Add inside SchemaBuilder class
  transform(transforms) {
    if (!['string'].includes(this.schema.type)) {
      throw new Error(`Transform can only be applied to string types`);
    }

    this.schema.transform = Array.isArray(transforms) ? transforms : [transforms];
    return this;
  }

  // Or convenience wrapper
  trim() {
    this.transform('trim');
    return this;
  }

  // Converts string to lowercase using ajv-keywords
  lowercase() {
    this.transform('toLowerCase');
    return this;
  }

  // Converts string to uppercase using ajv-keywords
  uppercase() {
    this.transform('toUpperCase');
    return this;
  }

  message(messages) {
    this.meta.messages = { ...this.meta.messages, ...messages };
    return this;
  }
  required() {
    this.isRequired = true;
    return this;
  }
  enum(values) {
    this.schema.enum = values;
    return this;
  }
  const(value) {
    this.schema.const = value;
    return this;
  }
  pattern(regex) {
    this.schema.pattern = regex;
    return this;
  }
  format(value) {
    this.schema.format = value;
    return this;
  }
  default(value) {
    this.schema.default = value;
    return this;
  }
  description(text) {
    this.schema.description = text;
    return this;
  }
  examples(list) {
    this.schema.examples = list;
    return this;
  }
  min(val) {
    if (this.schema.type === 'string') this.schema.minLength = val;
    if (['number', 'integer'].includes(this.schema.type)) this.schema.minimum = val;
    return this;
  }
  max(val) {
    if (this.schema.type === 'string') this.schema.maxLength = val;
    if (['number', 'integer'].includes(this.schema.type)) this.schema.maximum = val;
    return this;
  }
  minLength(val) {
    this.schema.minLength = val;
    return this;
  }
  maxLength(val) {
    this.schema.maxLength = val;
    return this;
  }
  minimum(val) {
    this.schema.minimum = val;
    return this;
  }
  maximum(val) {
    this.schema.maximum = val;
    return this;
  }
  exclusiveMinimum(val) {
    this.schema.exclusiveMinimum = val;
    return this;
  }
  exclusiveMaximum(val) {
    this.schema.exclusiveMaximum = val;
    return this;
  }
  multipleOf(val) {
    this.schema.multipleOf = val;
    return this;
  }

  // Array helpers
  items(itemSchema) {
    this._itemBuilder = itemSchema instanceof SchemaBuilder ? itemSchema : null;
    this.schema.items = itemSchema instanceof SchemaBuilder ? {} : itemSchema;
    return this;
  }
  contains(schema) {
    this.schema.contains = schema instanceof SchemaBuilder ? schema.schema : schema;
    return this;
  }
  prefixItems(schemas) {
    this.schema.prefixItems = schemas.map(s => (s instanceof SchemaBuilder ? s.schema : s));
    return this;
  }
  minItems(val) {
    this.schema.minItems = val;
    return this;
  }
  maxItems(val) {
    this.schema.maxItems = val;
    return this;
  }
  uniqueItems(val = true) {
    this.schema.uniqueItems = val;
    return this;
  }

  noTrimSpaces() {
    return this.pattern('^(?!\\s)(.*\\S)?$');
  }

  // Object helpers
  minProperties(val) {
    this.schema.minProperties = val;
    return this;
  }

  maxProperties(val) {
    this.schema.maxProperties = val;
    return this;
  }

  // Combinators
  anyOf(schemas) {
    this.schema.anyOf = schemas.map(s => (s instanceof SchemaBuilder ? s.schema : s));
    return this;
  }
  allOf(schemas) {
    this.schema.allOf = schemas.map(s => (s instanceof SchemaBuilder ? s.schema : s));
    return this;
  }
  oneOf(schemas) {
    this.schema.oneOf = schemas.map(s => (s instanceof SchemaBuilder ? s.schema : s));
    return this;
  }
  not(schema) {
    this.schema.not = schema instanceof SchemaBuilder ? schema.schema : schema;
    return this;
  }
  if(schema) {
    this.schema.if = schema instanceof SchemaBuilder ? schema.schema : schema;
    return this;
  }
  then(schema) {
    this.schema.then = schema instanceof SchemaBuilder ? schema.schema : schema;
    return this;
  }
  else(schema) {
    this.schema.else = schema instanceof SchemaBuilder ? schema.schema : schema;
    return this;
  }

  additionalProperties(value) {
    this._allowAdditionalProps = value;
    return this;
  }

  // Builds the final schema object
  build(key) {
    const errorMessage = {};
    const label = this.meta.label || key;
    const values = { label, ...this.schema };

    // Populate base-level error messages
    for (const keyword in DEFAULT_MESSAGES) {
      const userMsg = this.meta.messages[keyword];
      if (userMsg || DEFAULT_MESSAGES[keyword]) {
        errorMessage[keyword] = interpolate(userMsg || DEFAULT_MESSAGES[keyword], values);
      }
    }

    // Handle nested object properties
    if (this.schema.type === 'object' && this.schema.properties) {
      const properties = {};
      const required = [];
      const propErrorMessage = { properties: {}, required: {} };

      for (const prop in this.schema.properties) {
        const propBuilder = this.schema.properties[prop];
        if (propBuilder instanceof SchemaBuilder) {
          const built = propBuilder.build(prop);
          properties[prop] = built[prop];

          if (propBuilder.isRequired) {
            required.push(prop);
            propErrorMessage.required[prop] = interpolate(
              propBuilder.meta.messages.required || DEFAULT_MESSAGES.required,
              { label: propBuilder.meta.label || prop }
            );
          }

          const keywords = [
            'type',
            'format',
            'pattern',
            'minLength',
            'maxLength',
            'minimum',
            'maximum',
            'exclusiveMinimum',
            'exclusiveMaximum',
            'multipleOf',
            'minItems',
            'maxItems',
            'uniqueItems',
            'minProperties',
            'maxProperties',
            'propertyNames',
            'const',
            'enum',
            // Add these
            'if',
            'then',
            'else',
            'allOf',
            'anyOf',
            'oneOf',
            'not',
          ];

          for (const keyword of keywords) {
            if (propBuilder.schema[keyword]) {
              propErrorMessage.properties[prop] = interpolate(
                propBuilder.meta.messages[keyword] || DEFAULT_MESSAGES[keyword] || '',
                { label: propBuilder.meta.label || prop, ...propBuilder.schema }
              );
            }
          }
        }
      }

      this.schema.properties = properties;
      if (required.length) this.schema.required = required;
      if (!Object.keys(propErrorMessage.required).length) delete propErrorMessage.required;
      if (!Object.keys(propErrorMessage.properties).length) delete propErrorMessage.properties;
      if (Object.keys(propErrorMessage).length) {
        this.schema.errorMessage = { ...this.schema.errorMessage, ...propErrorMessage };
      }
    }

    // Handle array item schema
    if (this.schema.type === 'array' && this._itemBuilder instanceof SchemaBuilder) {
      const builtItem = this._itemBuilder.build('item');
      this.schema.items = {
        ...builtItem.item,
        ...(this._itemBuilder._allowAdditionalProps ? {} : { additionalProperties: false }),
      };
      if (builtItem.item.errorMessage) {
        this.schema.items.errorMessage = builtItem.item.errorMessage;
      }
    }

    // ✅ Add array-level error messages
    const arrayKeywords = ['minItems', 'maxItems', 'uniqueItems'];
    for (const keyword of arrayKeywords) {
      if (this.schema[keyword]) {
        errorMessage[keyword] = interpolate(
          this.meta.messages[keyword] || DEFAULT_MESSAGES[keyword] || '',
          values
        );
      }
    }

    const schemaToReturn = {
      ...this.schema,
      errorMessage,
      ...(this._allowAdditionalProps ? {} : { additionalProperties: false }),
    };

    if (schemaToReturn.additionalProperties !== undefined && !schemaToReturn.type) {
      schemaToReturn.type = 'object';
    }

    if (schemaToReturn.additionalProperties === undefined) {
      schemaToReturn.additionalProperties = this._allowAdditionalProps;
    }

    return {
      [key]: schemaToReturn,
      ...(this.isRequired ? { required: [key] } : {}),
    };
  }
}

// Exported API
const V = {
  string: () => new SchemaBuilder('string'),
  number: () => new SchemaBuilder('number'),
  integer: () => new SchemaBuilder('integer'),
  float: () => new SchemaBuilder('number'),
  boolean: () => new SchemaBuilder('boolean'),
  array: () => new SchemaBuilder('array'),

  // Fix: object accepts fields now
  object: (fields = null) => {
    const builder = new SchemaBuilder('object');
    if (fields) {
      builder.schema.properties = fields;
    }
    return builder;
  },

  email: () => new SchemaBuilder('string').format('email'),
  url: () => new SchemaBuilder('string').format('uri'),
  uuid: () => new SchemaBuilder('string').format('uuid'),
  ip: () => new SchemaBuilder('string').format('ipv4'),

  nullable(typeBuilder) {
    if (!(typeBuilder instanceof SchemaBuilder)) {
      throw new Error('nullable() requires a SchemaBuilder instance');
    }
    const newSchema = new SchemaBuilder();
    newSchema.schema = {
      ...typeBuilder.schema,
      type: [typeBuilder.schema.type, 'null'],
    };
    newSchema.meta = { ...typeBuilder.meta };
    newSchema.isRequired = typeBuilder.isRequired;
    return newSchema;
  },

  // Builds full schema with top-level validation
  schema(fields, options = {}) {
    const properties = {};
    const required = [];
    const errorMessage = { required: {}, properties: {} };
    const enforceCamelCase = options.enforceCamelCase ?? DEFAULT_ENFORCE_CAMEL_CASE;

    for (const key in fields) {
      const field = fields[key];
      if (!(field instanceof SchemaBuilder)) {
        throw new Error(`Field "${key}" must be a SchemaBuilder instance`);
      }

      const built = field.build(key);
      const schemaEntry = built[key];
      properties[key] = schemaEntry;

      const label = field.meta.label || key;
      if (field.isRequired) {
        required.push(key);
        errorMessage.required[key] = interpolate(
          field.meta.messages.required || DEFAULT_MESSAGES.required,
          { label }
        );
      }

      const keywords = [
        // Type & Format
        'type',
        'format',
        'pattern',

        // String
        'minLength',
        'maxLength',

        // Number
        'minimum',
        'maximum',
        'exclusiveMinimum',
        'exclusiveMaximum',
        'multipleOf',

        // Array
        'minItems',
        'maxItems',
        'uniqueItems',

        // Object
        'minProperties',
        'maxProperties',
        'propertyNames',

        // Enums
        'const',
        'enum',
      ];

      for (const keyword of keywords) {
        if (field.schema[keyword]) {
          errorMessage.properties[key] = interpolate(
            field.meta.messages[keyword] || DEFAULT_MESSAGES[keyword] || '',
            { label, ...field.schema }
          );
        }
      }
    }

    if (!Object.keys(errorMessage.required).length) delete errorMessage.required;
    if (!Object.keys(errorMessage.properties).length) delete errorMessage.properties;
    errorMessage.additionalProperties = 'Unexpected: property is not allowed';
    errorMessage.type = 'Invalid request payload';

    const finalSchema = {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties,
      ...(required.length ? { required } : {}),
      ...(Object.keys(errorMessage).length ? { errorMessage } : {}),
    };

    // ✅ Only apply additionalProperties: false if all child fields allow it
    if (!Object.values(fields).some(f => f._allowAdditionalProps === true)) {
      finalSchema.additionalProperties = false;
    }

    if (enforceCamelCase) {
      finalSchema.propertyNames = {
        pattern: CAMEL_CASE_PATTERN,
      };
      finalSchema.errorMessage = {
        ...finalSchema.errorMessage,
        propertyNames: CAMEL_CASE_MESSAGE,
      };
    }

    return finalSchema;
  },
};

module.exports = V;
module.exports.SchemaBuilder = SchemaBuilder;
module.exports.transformKeyword = transformKeyword;
