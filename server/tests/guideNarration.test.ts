import { describe, expect, it } from 'vitest';
import { buildGuideNarrationText, type PageGuide } from '../../client/src/lib/guide-content';

const sampleGuide: PageGuide = {
  pageTitle: 'لوحة التحكم',
  pageExplanation: 'شرح مختصر للصفحة.',
  importantButtons: [{ title: 'زر', content: 'وصف الزر' }],
  notesAndTips: ['نصيحة واحدة'],
};

describe('buildGuideNarrationText', () => {
  it('includes Arabic section labels', () => {
    const text = buildGuideNarrationText(sampleGuide, 'ar');
    expect(text).toContain('لوحة التحكم');
    expect(text).toContain('الأزرار الهامة');
    expect(text).toContain('نصيحة واحدة');
  });

  it('includes English section labels', () => {
    const text = buildGuideNarrationText(sampleGuide, 'en');
    expect(text).toContain('Important buttons');
  });

  it('includes Urdu home script when path is home', () => {
    const text = buildGuideNarrationText(sampleGuide, 'ur', '/home');
    expect(text).toContain('نینوش');
  });
});