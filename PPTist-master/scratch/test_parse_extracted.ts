import fs from 'fs';
import path from 'path';
import { markdownToSlides } from '../src/utils/markdownToSlides';

const mdPath = path.resolve('src/aippt_extracted.md');
const md = fs.readFileSync(mdPath, 'utf-8');

console.log('--- TESTING PARSING OF aippt_extracted.md ---');
const slides = markdownToSlides(md);

slides.forEach((slide, idx) => {
  console.log(`\nSlide ${idx + 1}: [${slide.type}] Title: "${slide.title}" | Subtitle: "${slide.subtitle}"`);
  console.log(`Content (${slide.content?.length || 0} chars): ${slide.content?.substring(0, 100).replace(/\n/g, ' ')}...`);
});
