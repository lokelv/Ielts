// Strategy lessons used by the study plan. Each ends with a short comprehension check.
const c = (q, options, answer, explain) => ({ type: 'mcq', q, options, answer, explain });

export const LESSONS = [
  { id: 'intro-test', skill: 'general', minutes: 10, title: 'How the IELTS test works', sections: [
    ['Four skills', 'Listening (about 30 minutes, 4 parts, 40 questions), Reading (60 minutes, 3 sections, 40 questions), Writing (60 minutes, 2 tasks) and Speaking (11–14 minutes, 3 parts). Academic and General Training share Listening and Speaking; Reading and Writing Task 1 differ.'],
    ['Band scores', 'Each skill gets a band from 0 to 9 in half bands. The overall band is the average of the four, rounded: .25 rounds up to .5 and .75 rounds up to the next whole band. Example: 6.5 + 6.5 + 5.5 + 6.0 = 24.5 ÷ 4 = 6.125 → 6.0.'],
    ['How this app scores', 'Listening and Reading use raw-score conversion like the real test. Writing and Speaking are estimated against the official criteria by local AI (if running) or by transparent rules. All scores here are practice estimates, never official results.']
  ], check: [c('An average of 6.25 becomes an overall band of…', ['6.0', '6.5', '7.0'], 'B', '.25 rounds up to .5.'), c('How long is the Reading test?', ['40 minutes', '60 minutes', '90 minutes'], 'B', '60 minutes, no extra transfer time.')] },
  { id: 'ls-overview', skill: 'listening', minutes: 10, title: 'Listening: structure and core habits', sections: [
    ['The four parts', 'Part 1: everyday conversation (forms, notes). Part 2: monologue in a social context (maps, MCQ). Part 3: academic discussion between 2–4 people. Part 4: academic lecture (notes completion). Difficulty rises through the test.'],
    ['You hear it once', 'Use the time before each part to read the questions, underline keywords and predict the type of answer (number, name, noun, adjective).'],
    ['Paraphrase', 'The recording rarely uses the exact words of the question. "Not keen on" may become "dislike"; "the cheapest" may become "costs the least".']
  ], check: [c('Which part is usually an academic lecture?', ['Part 1', 'Part 3', 'Part 4'], 'C', 'Part 4 is a monologue on an academic subject.'), c('Before each part you should…', ['close your eyes', 'read and predict answers', 'write answers randomly'], 'B', 'Predicting helps you catch answers.')] },
  { id: 'ls-form', skill: 'listening', minutes: 10, title: 'Form and note completion', sections: [
    ['Word limits', '"ONE WORD AND/OR A NUMBER" means "Thursday", "45" or "14 March" are fine, but "on Thursday" is two words and is marked wrong.'],
    ['Spelling counts', 'Names are often spelled out letter by letter. Practise the alphabet: listeners often confuse A/E/I, G/J and B/P/V.'],
    ['Corrections and distractors', 'Speakers change their minds: "It used to be £25 — but this month it\'s £10." The final answer is what is confirmed, not the first number you hear.']
  ], check: [c('Limit: ONE WORD ONLY. Which answer is acceptable?', ['the library', 'library', 'at library'], 'B', 'One word.'), c('"Normally £25, but it\'s been reduced to £10." The fee is…', ['£25', '£10', '£35'], 'B', 'The corrected figure.')] },
  { id: 'ls-mcq', skill: 'listening', minutes: 10, title: 'Multiple choice without traps', sections: [
    ['All options are mentioned', 'In multiple-choice questions, the recording often mentions all three options. Listen for which one is confirmed, and for words like "actually", "in fact", "but", "the real reason".'],
    ['Opinions vs facts', 'In Part 3, check WHO says something. "Maya thinks…" questions need Maya\'s view, not Tom\'s.'],
    ['Choose TWO', 'Each correct letter scores one mark. Cross out options as they are rejected.']
  ], check: [c('"Most people think dawn is best, but actually it\'s late afternoon." The answer is…', ['dawn', 'late afternoon', 'both'], 'B', '"actually" signals the real answer.')] },
  { id: 'ls-map', skill: 'listening', minutes: 10, title: 'Map and plan labelling', sections: [
    ['Orient yourself first', 'Find where the speaker starts (often an entrance) and the compass direction. Note what is already labelled.'],
    ['Direction language', 'opposite, next to, between, at the far end, in the corner, turn left/right, north/south of, halfway along, alongside.'],
    ['Follow the route', 'Answers come in order. Move your finger along the route as the speaker talks.']
  ], check: [c('"Turn left out of the entrance; the first building in the bottom-left corner…" You should look…', ['top-right', 'bottom-left', 'centre'], 'B', 'Follow the description.')] },
  { id: 'ls-match', skill: 'listening', minutes: 10, title: 'Matching in Listening', sections: [
    ['Read the options carefully', 'Options are paraphrased in the recording. "Set the scene in the introduction" matches "use it only for background".'],
    ['Questions in order', 'The items you match (e.g. data sources) are discussed in order; the options are not.'],
    ['Letters can repeat', 'If the instructions say "you may use any letter more than once", do not assume each is used once.']
  ], check: [c('"We\'ll need written permission first" matches…', ['use as main source', 'need permission first', 'reject it'], 'B', 'Direct paraphrase.')] },
  { id: 'rd-overview', skill: 'reading', minutes: 10, title: 'Reading: time management and skimming', sections: [
    ['20 minutes per section', 'You have 60 minutes for 40 questions and no extra time to transfer answers. Aim for about 20 minutes per section and do not get stuck on one question.'],
    ['Skim first', 'Spend 2–3 minutes skimming: read the title, first sentence of each paragraph and any names or numbers. You need a map of the text, not full understanding.'],
    ['Scan for answers', 'For each question, pick a keyword (a name, date or unusual word) and scan for it. Then read that part carefully.']
  ], check: [c('How long should you usually spend skimming a passage?', ['2–3 minutes', '10 minutes', 'no time'], 'A', 'A quick overview only.')] },
  { id: 'rd-tfng', skill: 'reading', minutes: 15, title: 'TRUE / FALSE / NOT GIVEN (and YES / NO / NOT GIVEN)', sections: [
    ['The difference', 'TRUE = the passage says the same. FALSE = the passage says the opposite. NOT GIVEN = the passage does not tell us. YES/NO/NOT GIVEN is the same idea but about the WRITER\'s opinions.'],
    ['Watch qualifiers', '"always", "all", "only", "most", "some", "rarely" change meaning. "Mirrors tarnished quickly" contradicts "mirrors stayed in good condition" → FALSE.'],
    ['Do not use your own knowledge', 'If the passage does not mention it, the answer is NOT GIVEN even if it is true in real life.']
  ], check: [c('Passage: "Staff will still be available." Statement: "There will be no staff." →', ['TRUE', 'FALSE', 'NOT GIVEN'], 'B', 'Opposite meaning.'), c('Passage mentions Japanese paper was exceptional; says nothing about China. Statement: "Japanese paper was better than Chinese." →', ['TRUE', 'FALSE', 'NOT GIVEN'], 'C', 'No comparison.')] },
  { id: 'rd-headings', skill: 'reading', minutes: 15, title: 'Matching headings', sections: [
    ['Main idea, not details', 'A heading summarises the whole paragraph. A single matching word is often a trap.'],
    ['Method', 'Read the paragraph\'s first and last sentences, decide its main idea in your own words, then compare with the headings.'],
    ['Eliminate', 'There are more headings than paragraphs. Cross out headings as you use them and do the easiest paragraphs first.']
  ], check: [c('A heading should match…', ['one word in the paragraph', 'the main idea of the paragraph', 'the first word'], 'B', 'Main idea.')] },
  { id: 'rd-matching', skill: 'reading', minutes: 10, title: 'Matching information and features', sections: [
    ['Which paragraph contains…', 'These questions are NOT in passage order. Look for paraphrase: "a renewable source of power" = "solar panels".'],
    ['Matching features', 'Match statements to people, places or dates. Scan for each name first and underline it in the text.']
  ], check: [c('"Matching information" questions are…', ['always in order', 'not necessarily in order'], 'B', 'Any order.')] },
  { id: 'rd-mcq', skill: 'reading', minutes: 10, title: 'Multiple choice in Reading', sections: [
    ['Find the location first', 'Use a keyword from the question stem to locate the part of the text, then read it closely.'],
    ['Eliminate wrong options', 'Wrong options often use words from the text with the wrong meaning, or describe something the text says is not true.']
  ], check: [c('A wrong option often…', ['uses words from the text but changes the meaning', 'is never in the text'], 'A', 'Word-matching trap.')] },
  { id: 'rd-completion', skill: 'reading', minutes: 10, title: 'Sentence and summary completion', sections: [
    ['Grammar helps', 'Predict the type of word: noun, verb, adjective, number. The completed sentence must be grammatical.'],
    ['Copy exactly', 'Use words from the passage, spelled correctly, within the word limit.']
  ], check: [c('"Plants receive nutrients through ______." The answer is likely a…', ['noun', 'verb', 'adverb'], 'A', 'After a preposition → noun.')] },
  { id: 'wr-task1-ac', skill: 'writing', minutes: 15, title: 'Academic Task 1: reports with an overview', sections: [
    ['Structure', '1) Paraphrase the question. 2) Overview: the 2–3 main trends or biggest differences — essential for band 6+. 3–4) Two body paragraphs grouping data logically with key figures.'],
    ['No opinions', 'Describe; do not explain causes or give your opinion.'],
    ['Data language', 'rose sharply, fell slightly, remained stable, peaked at, accounted for, the highest proportion, respectively, roughly double.']
  ], check: [c('Which is essential for a good Task 1 score?', ['your opinion', 'an overview', 'a conclusion with recommendations'], 'B', 'Overview.')] },
  { id: 'wr-letter', skill: 'writing', minutes: 15, title: 'General Task 1: letters', sections: [
    ['Cover all three bullets', 'Each bullet point needs a clear, developed paragraph. Missing one lowers Task Achievement.'],
    ['Tone', 'Formal (company, council): "Dear Sir or Madam … Yours faithfully". Semi-formal (manager, neighbour you know): "Dear Mr Lee … Yours sincerely". Informal (friend): "Dear Sam … Best wishes".'],
    ['Purpose first', 'State why you are writing in the first sentence: "I am writing to complain about…".']
  ], check: [c('A letter starting "Dear Sir or Madam" ends with…', ['Yours faithfully', 'Love', 'Cheers'], 'A', 'Formal unknown recipient.')] },
  { id: 'wr-task2', skill: 'writing', minutes: 15, title: 'Task 2: essay structure', sections: [
    ['Four or five paragraphs', 'Introduction (paraphrase + position), two or three body paragraphs (one main idea each: point → explanation → example), conclusion (restate position).'],
    ['Answer every part', 'Discussion essays need BOTH views and your opinion. Two-part questions need both parts answered.'],
    ['Plan for 5 minutes', 'Spend about 40 minutes on Task 2: 5 planning, 30 writing, 5 checking. It is worth twice as much as Task 1.']
  ], check: [c('Task 2 is worth…', ['the same as Task 1', 'twice as much as Task 1'], 'B', 'Double weighting.')] },
  { id: 'wr-thesis', skill: 'writing', minutes: 10, title: 'Thesis statements and topic sentences', sections: [
    ['Thesis', 'Your position in one clear sentence: "Although free tuition widens access, I believe targeted grants are fairer."'],
    ['Topic sentences', 'The first sentence of each body paragraph states its main idea and links to the thesis.']
  ], check: [c('A thesis statement should be…', ['vague', 'a clear position', 'a question'], 'B', 'Clear position.')] },
  { id: 'wr-cohesion', skill: 'writing', minutes: 10, title: 'Coherence and cohesion', sections: [
    ['Linking words — naturally', 'Use a range (however, as a result, for instance, whereas) but not at the start of every sentence. Overuse is penalised.'],
    ['Referencing', 'Avoid repetition with this, these, such, they, the former/latter.'],
    ['Paragraphing', 'One central idea per paragraph.']
  ], check: [c('Starting every sentence with a linking word…', ['improves your score', 'can be mechanical and lower your score'], 'B', 'Overuse.')] },
  { id: 'sp-part1', skill: 'speaking', minutes: 10, title: 'Speaking Part 1: natural extended answers', sections: [
    ['Answer + reason + detail', 'Avoid one-word answers. "Yes, I do — mainly on weekends, because it helps me switch off after work."'],
    ['Be natural', 'Memorised answers are noticed by examiners. Speak as you would to a friendly stranger.']
  ], check: [c('A good Part 1 answer is…', ['one word', 'two or three sentences with a reason'], 'B', 'Extend naturally.')] },
  { id: 'sp-part2', skill: 'speaking', minutes: 10, title: 'Speaking Part 2: using the minute to plan', sections: [
    ['Plan with keywords', 'Write one or two keywords per bullet point — not full sentences.'],
    ['Keep going for two minutes', 'Tell it as a story: set the scene, describe, then explain feelings and why it matters. The final bullet ("explain why") is where you can develop most.']
  ], check: [c('In the preparation minute you should write…', ['full sentences', 'keywords'], 'B', 'Keywords.')] },
  { id: 'sp-part3', skill: 'speaking', minutes: 10, title: 'Speaking Part 3: discussing abstract ideas', sections: [
    ['Opinion → reason → example → contrast', '"I think it depends. On the one hand… For example… On the other hand…"'],
    ['Speculating', 'Use: it\'s likely that, I suppose, perhaps, in the future we might…']
  ], check: [c('Part 3 answers should…', ['be very short', 'develop ideas with reasons and examples'], 'B', 'Develop.')] },
  { id: 'exam-day', skill: 'general', minutes: 10, title: 'Exam strategy and the final days', sections: [
    ['Final week', 'Revise strategies and your mistake notebook; do one or two timed sections, not five full mocks. Sleep matters more than cramming.'],
    ['On the day', 'Arrive early with the ID you registered with. In Listening, write answers as you go. In Reading, keep moving. In Writing, start Task 2 if you prefer — but watch the time.'],
    ['Speaking nerves', 'It is fine to ask the examiner to repeat a question or to pause briefly to think: "That\'s an interesting question…"']
  ], check: [c('The day before the exam you should…', ['do three full mock tests', 'review lightly and rest'], 'B', 'Avoid overload.')] }
];
export const LESSON_INDEX = Object.fromEntries(LESSONS.map(l => [l.id, l]));
