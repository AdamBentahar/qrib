import { Drafts } from './drafts';

describe('Drafts', () => {
  const drafts = new Drafts();

  afterEach(() => sessionStorage.clear());

  it('gives back what was being written', () => {
    drafts.keep('ask', { title: 'Where?', content: '' });

    expect(new Drafts().read('ask')).toEqual({ title: 'Where?', content: '' });
  });

  it('keeps nothing of an empty page', () => {
    drafts.keep('ask', { title: 'Where?' });
    drafts.keep('ask', { title: '  ' });

    expect(drafts.read('ask')).toEqual({});
  });

  it('forgets everything at once, and nothing that is not a draft', () => {
    sessionStorage.setItem('other', 'stays');
    drafts.keep('ask', { title: 'Where?' });
    drafts.keep('answer.1', { content: 'Here.' });
    drafts.forgetAll();

    expect(Object.keys(sessionStorage)).toEqual(['other']);
  });
});
