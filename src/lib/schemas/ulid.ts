/**
 * Canonical ULID: 26 uppercase Crockford base32 characters.
 * The first character is the 48-bit time prefix, so it is only `0`–`7`.
 * Lowercase is rejected. Under SQLite's binary collation, `a` sorts after `Z`.
 */
export const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

export const ULID_LENGTH = 26;
