// The checked-in file declares the root and the routes through it.
// Derived branch membership belongs to a reading.
import { theoryLabel } from './browse.mjs';

const choices = {
  checks: ['layer', 'record'],
  subjects: ['kind', 'use'],
  files: ['role', 'folder'],
  review: ['kind', 'theory'],
};

export const pages = ['theories', ...Object.keys(choices)];

// A character that no font draws is no text, although it has a length.
export const hasText = (text) => typeof text === 'string' && text.isWellFormed() && /[^\p{C}\p{Z}\p{Default_Ignorable_Code_Point}\u2800]/u.test(text);

export function heading(text, field) {
  if (!hasText(text) || text !== text.trim() || /[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(text))
    throw new Error(field + ' needs a single line of text without surrounding spaces.');
  return text;
}

function object(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object.');
  for (const field of Object.keys(value)) {
    if (!allowed.includes(field)) throw new Error('Unknown view field ' + field + '.');
  }
}

export function rules(value = { format: 1 }, hasSystem = false) {
  object(value, ['format', 'title', 'groupBy', 'views']);
  if (value.format !== 1) throw new Error('Use format 1 in forma/view.json.');
  const { title, groupBy = {} } = value;
  if (title !== undefined) heading(title, 'Project title');
  object(groupBy, Object.keys(choices));
  const resolved = {};
  for (const [page, options] of Object.entries(choices)) {
    const group = Object.hasOwn(groupBy, page) ? groupBy[page] : options[0];
    if (!options.includes(group)) throw new Error('Group ' + page + ' by ' + options.join(' or ') + '.');
    resolved[page] = group;
  }
  return { format: 1, ...(title && { title }), groupBy: resolved,
    views: value.views === undefined ? defaults(hasSystem) : validateViews(value.views) };
}

const names = { topic: 'Topics', area: 'Areas', stage: 'Models', participant: 'Participants', interaction: 'Interactions' };
const other = 'Other theories';

function defaults(hasSystem) {
  const dimensions = hasSystem ? ['participant', 'topic', 'area', 'stage', 'interaction'] : ['topic', 'area', 'stage'];
  return Object.fromEntries(dimensions.map((by) => [names[by], { by: [by] }]));
}

function entries(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length)
    throw new Error('Give ' + path + ' at least one named group.');
  return Object.entries(value);
}

// Use exact local labels in views. A bare ID always refers to the
// root area, even when a component currently has the only match.
export function viewLabel(key) {
  return /^\.\/[^/]+$/.test(key) ? key.slice(2) : theoryLabel(key);
}

function validate(group, path) {
  for (const [name, value] of entries(group, path)) {
    heading(name, 'Group in ' + path);
    if (Array.isArray(value)) {
      if (!value.length) throw new Error('Name a theory under ' + path + '/' + name + '.');
      for (const key of value) {
        heading(key, 'Theory in ' + path + '/' + name);
        const parts = viewLabel(key).split('/');
        if (parts.slice(0, -1).some((part) => ['', '.', '..', 'forma'].includes(part)) ||
            !/^[a-z][a-z0-9-]{0,63}$/.test(parts.at(-1))) {
          throw new Error('Use a theory label such as delivery or editor/delivery in ' + path + '/' + name + '.');
        }
      }
    } else validate(value, path + '/' + name);
  }
}

function validateViews(views) {
  for (const [name, rule] of entries(views, 'views')) {
    heading(name, 'View');
    const fields = entries(rule, name);
    if (fields.length === 1 && Object.hasOwn(rule, 'groups')) {
      validate(rule.groups, name);
      if (Object.hasOwn(rule.groups, other)) throw new Error('Leave “' + other + '” for new theories in ' + name + '.');
    } else if (fields.length !== 1 || !Array.isArray(rule.by) || !rule.by.length ||
      rule.by.some((key) => typeof key !== 'string' || !Object.hasOwn(names, key)) || new Set(rule.by).size !== rule.by.length) {
      throw new Error('Give ' + name + ' groups or a by list using topic, area, stage, participant and interaction once each.');
    }
  }
  return views;
}
