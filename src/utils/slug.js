// URL slugs: "Music & Concerts" → "music-and-concerts"

const slugify = (text = '') =>
    String(text)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '') // é → e
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, '-') // anything else becomes a single dash
        .replace(/^-+|-+$/g, '')
        .slice(0, 120)
        .replace(/-+$/, '');

// A slug may contain only lowercase letters, digits and single dashes between them
const SLUG_PATTERN = '^[a-z0-9]+(?:-[a-z0-9]+)*$';

module.exports = { slugify, SLUG_PATTERN };
