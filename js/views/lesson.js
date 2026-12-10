// Khối lý thuyết: bài học chi tiết + những ý cần học thuộc.
import { el, paragraphs } from '../dom.js';
import { figure } from './figure.js';

export function theoryBlock(theory) {
  const sections = theory.sections.map((s) =>
    el('section', { class: 'card' }, [
      el('h3', {}, [s.heading]),
      ...paragraphs(s.content),
      figure(s.figure),
      s.examples && s.examples.length
        ? el('div', { class: 'examples' }, [
            el('p', { class: 'examples-title' }, ['Ví dụ:']),
            el('ul', {}, s.examples.map((ex) => el('li', {}, [ex]))),
          ])
        : null,
    ]),
  );
  return el('div', { class: 'theory' }, [
    el('div', { class: 'card intro' }, paragraphs(theory.intro)),
    ...sections,
    el('section', { class: 'card memorize' }, [
      el('h3', {}, ['⭐ Những ý cần học thuộc']),
      el('ol', {}, theory.memorize.map((m) => el('li', {}, [m]))),
    ]),
  ]);
}
