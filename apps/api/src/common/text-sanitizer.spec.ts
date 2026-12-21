import { sanitizeTextInput } from './text-sanitizer';

describe('sanitizeTextInput', () => {
  it('strips HTML tags and control characters', () => {
    expect(
      sanitizeTextInput('<script>alert(1)</script>Street   271\u0007', 160),
    ).toBe('alert(1)Street 271');
  });

  it('returns null for empty or whitespace-only inputs', () => {
    expect(sanitizeTextInput('   <br/>  ', 160)).toBeNull();
    expect(sanitizeTextInput(undefined, 160)).toBeNull();
  });

  it('truncates to maximum length', () => {
    expect(sanitizeTextInput('abcdefghij', 5)).toBe('abcde');
  });
});
