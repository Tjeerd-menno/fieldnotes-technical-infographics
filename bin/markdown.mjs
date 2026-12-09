export function plain(text) {
  return text.replace(/\s+/gu, ' ').replace(/[&<>"\[\]\\*_`~|{}#!$]/gu, char => `&#${char.codePointAt(0)};`);
}
