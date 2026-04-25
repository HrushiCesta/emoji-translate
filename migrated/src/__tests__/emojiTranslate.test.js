import { describe, it, expect } from 'vitest';
import {
  isMaybeAlreadyAnEmoji,
  getAllEmojiForWord,
  getEmojiForWord,
  translate,
} from '../lib/emojiTranslate';

describe('isMaybeAlreadyAnEmoji', () => {
  it('batman is not an emoji', () => {
    expect(isMaybeAlreadyAnEmoji('batman')).toBe(false);
  });

  it('🐳 is an emoji', () => {
    expect(isMaybeAlreadyAnEmoji('🐳')).toBe(true);
  });

  it('🤞🏿 is an emoji', () => {
    expect(isMaybeAlreadyAnEmoji('🤞🏿')).toBe(true);
  });

  it('👩🏽‍🏫 is an emoji', () => {
    expect(isMaybeAlreadyAnEmoji('👩🏽‍🏫')).toBe(true);
  });
});

describe('getAllEmojiForWord', () => {
  it('👀 is translated to 👀', () => {
    expect(getAllEmojiForWord('👀')[0]).toBe('👀');
  });

  it('cat is translated to many things', () => {
    const allCats = getAllEmojiForWord('cat');
    expect(allCats.length > 2).toBe(true);
  });

  it('cat is translated to 🐱', () => {
    const allCats = getAllEmojiForWord('cat');
    expect(allCats.indexOf('🐱') !== -1).toBe(true);
  });

  it('cat is translated to 🙀', () => {
    const allCats = getAllEmojiForWord('cat');
    expect(allCats.indexOf('🙀') !== -1).toBe(true);
  });

  it('cat is not translated to 👻', () => {
    const allCats = getAllEmojiForWord('cat');
    expect(allCats.indexOf('👻') === -1).toBe(true);
  });
});

describe('getEmojiForWord', () => {
  it('👀 is translated to 👀', () => {
    expect(getEmojiForWord('👀')).toBe('👀');
  });

  it('cat is translated to a string', () => {
    const translatedCat = getEmojiForWord('cat');
    expect(typeof translatedCat === 'string').toBe(true);
  });

  it('cat is translated to something in the list', () => {
    const allCats = getAllEmojiForWord('cat');
    const translatedCat = getEmojiForWord('cat');
    expect(allCats.indexOf(translatedCat) !== -1).toBe(true);
  });
});

describe('translate', () => {
  it('sentence can be translated to something with words', () => {
    const sentence = 'the house is on fire and the cat is eating the cake';
    const translatedWithWords = translate(sentence);
    expect(translatedWithWords !== '').toBe(true);
  });

  it('sentence can be translated to something without words', () => {
    const sentence = 'the house is on fire and the cat is eating the cake';
    const translatedWithoutWords = translate(sentence, true);
    expect(translatedWithoutWords !== '').toBe(true);
  });

  it('those two things are different', () => {
    const sentence = 'the house is on fire and the cat is eating the cake';
    const translatedWithWords = translate(sentence);
    const translatedWithoutWords = translate(sentence, true);
    expect(translatedWithWords !== translatedWithoutWords).toBe(true);
  });
});

describe('punctuation', () => {
  it('exclamation marks are preserved when translating with words', () => {
    expect(translate('YES! victory!').match(/!/g).length).toBe(2);
  });

  it('exclamation marks are not preserved when translating without words', () => {
    expect(translate('YES! victory!', true).match(/!/g)).toBe(null);
  });
});

describe('flags', () => {
  it('im should not become a flag', () => {
    expect(translate('im').trim()).toBe('im');
  });

  it('in should not become a flag', () => {
    expect(translate('in').trim()).toBe('in');
  });

  it('yes should not translate to 🇾🇪', () => {
    expect(getAllEmojiForWord('yes').indexOf('🇾🇪')).toBe(-1);
  });
});

describe('hard coded words', () => {
  it('i am is translated', () => {
    expect(translate('i am').trim()).not.toBe('i am');
  });

  it('she he is is translated', () => {
    expect(translate('she he is').trim()).not.toBe('she he is');
  });

  it('we they are is translated', () => {
    expect(translate('we they are').trim()).not.toBe('we they are');
  });

  it('thanks translates to 🙌', () => {
    expect(translate('thanks').trim()).toBe('🙌');
  });
});

describe('ing verbs', () => {
  it('saving is translated', () => {
    expect(translate('saving').trim()).not.toBe('saving');
  });

  it('running is translated', () => {
    expect(translate('running').trim()).not.toBe('running');
  });

  it('eating is translated', () => {
    expect(translate('eating').trim()).not.toBe('eating');
  });
});

describe('omg what is real', () => {
  it('hi is translated', () => {
    expect(translate('hi').trim()).not.toBe('hi');
  });

  it('long sentence with onlyEmoji is not empty', () => {
    expect(
      translate('welcome back, emoji robot! ready to take over the world?', true)
    ).not.toBe('');
  });
});
