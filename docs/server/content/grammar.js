// Grammar lessons: explanation, examples, interactive exercises and a short assessment.
const m = (q, options, answer, explain) => ({ type: 'mcq', q, options, answer, explain });
const g = (q, answer, explain) => ({ type: 'gap', q, answer: Array.isArray(answer) ? answer : [answer], explain });

export const GRAMMAR = [
  { id: 'tenses', title: 'Verb tenses', category: 'tense', summary: 'Choose tenses that match time and meaning — especially present perfect vs past simple, and tense consistency in Task 1.',
    sections: [
      ['Past simple vs present perfect', 'Use the past simple for finished times ("in 2010", "last year"). Use the present perfect for a period continuing to now ("since 2010", "recently", "over the past decade").'],
      ['Task 1 tenses', 'Describe past data in the past simple. Use "will" or "is expected/projected to" for future projections. Do not switch tenses without a reason.'],
      ['Continuous forms', 'Use continuous forms for actions in progress or temporary situations: "More people are working from home these days."']
    ],
    examples: ['Car ownership rose sharply between 1990 and 2000.', 'Since 2015, the number of cyclists has doubled.', 'Solar power is projected to overtake gas by 2030.'],
    exercises: [
      m('In 2010, the figure ____ to 40%.', ['has risen', 'rose', 'rises'], 'B', 'A finished past time (2010) → past simple.'),
      m('Since 2018, sales ____ steadily.', ['increased', 'have increased', 'increase'], 'B', '"Since" + period to now → present perfect.'),
      g('By 2030, wind power is expected ____ (overtake) coal.', ['to overtake'], '"expected" + to-infinitive.'),
      m('I ____ English for five years now.', ['study', 'have been studying', 'studied'], 'B', 'Duration up to now → present perfect continuous.'),
      g('Yesterday I ____ (meet) an old friend.', ['met'], 'Irregular past: meet → met.'),
      m('These days, more people ____ online.', ['shop', 'are shopping', 'shopped'], 'B', 'A current changing trend → present continuous (present simple also possible but less precise).')
    ],
    assessment: [
      m('The population ____ dramatically over the last fifty years.', ['grew', 'has grown', 'grows'], 'B', 'Period up to now.'),
      m('In 1995, only 5% of homes ____ a computer.', ['had', 'have had', 'have'], 'A', 'Finished time.'),
      g('Prices ____ (fall) in 2009 and then recovered.', ['fell'], 'Past simple.'),
      m('Next year the company ____ open three new branches.', ['will', 'has', 'is open'], 'A', 'Future plan/prediction.')
    ] },
  { id: 'articles', title: 'Articles (a, an, the)', category: 'articles', summary: 'Article errors are among the most common in IELTS writing.',
    sections: [
      ['a / an', 'Use a/an with singular countable nouns mentioned for the first time or meaning "one of many": "a problem", "an important issue". The choice depends on sound: "an hour", "a university".'],
      ['the', 'Use "the" when the reader knows which one: something mentioned before, unique things (the internet, the environment), superlatives (the highest) and with "of" phrases (the number of students).'],
      ['No article', 'Use no article with plural or uncountable nouns used generally: "Children need exercise." "Pollution harms health."']
    ],
    examples: ['The number of tourists rose.', 'Technology has changed education.', 'It is a useful skill.'],
    exercises: [
      m('____ proportion of students who walk to school fell.', ['A', 'The', '—'], 'B', '"The proportion of…" — specified by "of".'),
      m('____ education is important for everyone.', ['The', 'An', '—'], 'C', 'Uncountable noun used generally.'),
      g('It took ____ hour to finish.', ['an'], '"hour" starts with a vowel sound.'),
      m('She studies at ____ university in Leeds.', ['a', 'an', 'the'], 'A', '"university" starts with a /j/ consonant sound.'),
      m('____ internet has transformed communication.', ['The', 'An', '—'], 'A', 'Unique thing → the internet.'),
      m('Coal was ____ most important source of energy.', ['a', 'the', '—'], 'B', 'Superlative → the.')
    ],
    assessment: [
      m('Many people believe ____ money cannot buy happiness.', ['the', 'a', '—'], 'C', 'Uncountable, general.'),
      g('This is ____ honest mistake.', ['an'], 'Silent h → vowel sound.'),
      m('____ highest figure was in July.', ['A', 'The', '—'], 'B', 'Superlative.'),
      m('Governments should protect ____ environment.', ['an', 'the', '—'], 'B', 'Fixed: the environment.')
    ] },
  { id: 'prepositions', title: 'Prepositions', category: 'prepositions', summary: 'Prepositions of time, data description and common dependent prepositions.',
    sections: [
      ['Time', 'in + months/years/periods (in 2010, in May); on + days/dates (on Monday, on 3 May); at + clock times (at 6 pm).'],
      ['Data', 'rise TO 40% (the end point); rise BY 10% (the amount of change); a rise OF 10% (noun); stand AT 20%; between 2000 AND 2010; from 2000 TO 2010.'],
      ['Dependent prepositions', 'depend on, interested in, responsible for, focus on, result in (cause), result from (be caused by), lack of (noun) but lack (verb, no preposition).']
    ],
    examples: ['Sales rose by 15% to 3 million.', 'Pollution results in health problems.', 'Students lack motivation.'],
    exercises: [
      m('Unemployment fell ____ 8% to 5%.', ['from', 'at', 'by'], 'A', 'from X to Y.'),
      m('There was an increase ____ 20% in sales.', ['by', 'of', 'to'], 'B', 'Noun "increase" + of.'),
      g('The meeting is ____ Monday.', ['on'], 'Days → on.'),
      m('Success depends ____ hard work.', ['of', 'from', 'on'], 'C', 'depend on.'),
      m('Many young people lack ____ confidence.', ['of', '—', 'in'], 'B', 'The verb "lack" takes no preposition.'),
      m('The figure stood ____ 45% in 2020.', ['at', 'on', 'in'], 'A', 'stand at.')
    ],
    assessment: [
      m('The price increased ____ £2, from £8 to £10.', ['by', 'to', 'of'], 'A', 'Amount of change → by.'),
      g('I was born ____ 1999.', ['in'], 'Years → in.'),
      m('Poor diet can result ____ obesity.', ['in', 'from', 'to'], 'A', 'result in = cause.'),
      m('She is responsible ____ training new staff.', ['of', 'for', 'to'], 'B', 'responsible for.')
    ] },
  { id: 'sva', title: 'Subject–verb agreement', category: 'agreement', summary: 'Make verbs agree with their real subject, not the nearest noun.',
    sections: [
      ['Find the real subject', '"The number of students IS rising" — the subject is "number" (singular). But "A number of students ARE…" means "several students" (plural).'],
      ['Tricky subjects', 'People, police, children → plural. Everyone, each, every + noun → singular. Uncountables (information, research, equipment) → singular.'],
      ['Long subjects', 'In "The use of mobile phones in schools has increased", the head noun is "use".']
    ],
    examples: ['Everyone has the right to education.', 'The information was useful.', 'People are living longer.'],
    exercises: [
      m('The number of cars ____ increased.', ['have', 'has'], 'B', 'Head noun "number".'),
      m('People ____ more aware of health issues today.', ['is', 'are'], 'B', 'People is plural.'),
      m('Each student ____ a laptop.', ['receive', 'receives'], 'B', 'Each → singular.'),
      g('The research ____ (show) clear results. (present simple)', ['shows'], 'Research is uncountable → singular.'),
      m('The benefits of exercise ____ well known.', ['is', 'are'], 'B', 'Head noun "benefits".'),
      m('Neither of the options ____ ideal.', ['is', 'are'], 'A', '"Neither of" normally takes a singular verb in formal English.')
    ],
    assessment: [
      m('A number of problems ____ been identified.', ['has', 'have'], 'B', '"A number of" = several → plural.'),
      m('The equipment ____ expensive.', ['was', 'were'], 'A', 'Uncountable.'),
      g('Everybody ____ (want) to be happy.', ['wants'], 'Singular.'),
      m('The children in the class ____ noisy.', ['was', 'were'], 'B', 'Head noun "children".')
    ] },
  { id: 'sentence-structure', title: 'Sentence structure', category: 'sentence-structure', summary: 'Avoid fragments and run-on sentences; every sentence needs a subject and a finite verb.',
    sections: [
      ['Fragments', '"Because it is expensive." is not a sentence. Join it: "Many people do not travel because it is expensive."'],
      ['Run-ons and comma splices', '"Prices rose, people bought less." Two sentences joined only by a comma. Fix with a full stop, a semicolon, or a linking word: "Prices rose, so people bought less."'],
      ['Word order', 'Standard order is Subject–Verb–Object–Manner–Place–Time: "She studied English intensively in London last year."']
    ],
    examples: ['Although the plan is costly, it is necessary.', 'Prices rose; consequently, demand fell.'],
    exercises: [
      m('Which is a complete sentence?', ['Which is why many people move.', 'This is why many people move to cities.', 'Because cities offer jobs.'], 'B', 'A and C are fragments.'),
      m('Correct the comma splice: "It was late, we went home."', ['It was late, and we went home.', 'It was late, we, went home.', 'It was late we went home.'], 'A', 'Add a conjunction.'),
      m('Which word order is correct?', ['I every day study English.', 'I study English every day.', 'I study every day English.'], 'B', 'Time phrase at the end.'),
      m('Which is correct?', ['The reason is because it is cheap.', 'The reason is that it is cheap.'], 'B', '"The reason is that…" — "reason…because" is redundant.'),
      m('Choose the best joining word: "Cars are convenient. ____ they cause pollution."', ['However,', 'Because', 'So'], 'A', 'Contrast.'),
      m('Which is a fragment?', ['Students who work part-time.', 'Students who work part-time often sleep less.'], 'A', 'No main verb.')
    ],
    assessment: [
      m('Which is correct?', ['Despite it was raining, we went out.', 'Despite the rain, we went out.'], 'B', '"Despite" + noun.'),
      m('Which is a run-on?', ['I like tea, my brother prefers coffee.', 'I like tea, but my brother prefers coffee.'], 'A', 'Comma splice.'),
      m('Which is complete?', ['Such as buses and trains.', 'Public transport, such as buses and trains, is cheap.'], 'B', 'Has subject + verb.'),
      m('Which order is natural?', ['She speaks very well English.', 'She speaks English very well.'], 'B', 'Object before manner.')
    ] },
  { id: 'complex', title: 'Complex & compound sentences', category: 'complex', summary: 'A range of sentence types is needed for Grammatical Range band 6+.',
    sections: [
      ['Compound', 'Join two main clauses with and, but, or, so, yet: "Cities are crowded, but they offer opportunities."'],
      ['Complex', 'Use subordinate clauses with although, because, if, when, while, whereas, unless: "Although cities are crowded, many people prefer them."'],
      ['Variety, not complexity for its own sake', 'Mix short and long sentences. Accuracy matters more than length.']
    ],
    examples: ['If governments invested more, public transport would improve.', 'While some argue that…, others believe…'],
    exercises: [
      m('Choose the best connector: "____ it was expensive, the project succeeded."', ['Although', 'Because', 'So'], 'A', 'Concession.'),
      m('"Cities offer jobs, ____ housing is costly."', ['so', 'but', 'because'], 'B', 'Contrast.'),
      g('____ you study regularly, you will improve. (condition)', ['if'], 'Condition → if.'),
      m('"Some prefer cities, ____ others prefer villages."', ['whereas', 'because', 'unless'], 'A', 'Contrast between two groups.'),
      m('Which sentence is complex?', ['I went home.', 'I went home because I was tired.', 'I was tired and I went home.'], 'B', 'Contains a subordinate clause.'),
      m('"You will not pass ____ you practise."', ['if', 'unless', 'although'], 'B', 'unless = if not.')
    ],
    assessment: [
      m('"____ technology helps, it can be distracting."', ['While', 'Because', 'So'], 'A', 'Concession.'),
      m('"Prices rose, ____ demand fell."', ['so', 'although', 'unless'], 'A', 'Result.'),
      g('I stayed home ____ I was ill. (reason)', ['because', 'as', 'since'], 'Reason.'),
      m('Which is compound?', ['She studied, and she passed.', 'Because she studied, she passed.'], 'A', 'Two main clauses.')
    ] },
  { id: 'punctuation', title: 'Punctuation', category: 'punctuation', summary: 'Commas, full stops and apostrophes make your writing readable.',
    sections: [
      ['Commas', 'Use a comma after an introductory phrase ("In conclusion, …"), before but/so joining clauses, and around non-defining relative clauses.'],
      ['Apostrophes', "Possession: the company's profits (one company), the companies' profits (several). it's = it is; its = belonging to it."],
      ['Capitals', 'Sentences, names, nationalities and languages (English, Japanese) start with capitals.']
    ],
    examples: ['However, this is not always true.', "The government's policy failed.", 'Its main advantage is cost.'],
    exercises: [
      m('Which is correct?', ['Its clear that cities are growing.', "It's clear that cities are growing."], 'B', "It's = it is."),
      m('Which is correct?', ['The company lost its biggest client.', "The company lost it's biggest client."], 'A', 'Possessive its has no apostrophe.'),
      m('Which is punctuated correctly?', ['In conclusion I agree.', 'In conclusion, I agree.'], 'B', 'Comma after introductory phrase.'),
      m('Which is correct?', ['I speak english.', 'I speak English.'], 'B', 'Languages take capitals.'),
      m('Several students\' bags were lost. The apostrophe shows:', ['one student', 'more than one student'], 'B', "students' = plural possessive."),
      m('Which is correct?', ['My brother, who lives in Paris, is a chef.', 'My brother who lives in Paris, is a chef.'], 'A', 'Commas on both sides of a non-defining clause.')
    ],
    assessment: [
      m('Which is correct?', ["The childrens' toys", "The children's toys"], 'B', 'children is already plural.'),
      m('Which is correct?', ['However the plan failed.', 'However, the plan failed.'], 'B', 'Comma after "However".'),
      m('Which is correct?', ['we went to spain.', 'We went to Spain.'], 'B', 'Capitals.'),
      m('Which is correct?', ['Its raining.', "It's raining."], 'B', 'It is.')
    ] },
  { id: 'conditionals', title: 'Conditionals', category: 'conditionals', summary: 'Use conditionals to discuss results, hypotheses and solutions in Task 2.',
    sections: [
      ['Zero & first', 'Zero (facts): If you heat ice, it melts. First (real future): If the government raises taxes, people will spend less.'],
      ['Second', 'Unreal/hypothetical: If university were free, more people would attend.'],
      ['Third & mixed', 'Past unreal: If cities had planned better, congestion would not have become so serious.']
    ],
    examples: ['If governments invested in buses, fewer people would drive.', 'Unless action is taken, the problem will worsen.'],
    exercises: [
      m('If it rains, we ____ stay inside.', ['will', 'would', 'would have'], 'A', 'First conditional.'),
      m('If I ____ rich, I would travel the world.', ['am', 'were', 'will be'], 'B', 'Second conditional.'),
      g('If she had studied, she ____ (pass).', ['would have passed'], 'Third conditional.'),
      m('Unless we act now, the problem ____ worse.', ['will get', 'would get', 'gets'], 'A', 'Unless = if not (first conditional).'),
      m('If you mix blue and yellow, you ____ green.', ['get', 'will got', 'would get'], 'A', 'Zero conditional.'),
      m('Which is correct?', ['If people would recycle more, there would be less waste.', 'If people recycled more, there would be less waste.'], 'B', 'No "would" in the if-clause.')
    ],
    assessment: [
      m('If fuel were cheaper, more people ____ drive.', ['will', 'would', 'had'], 'B', 'Second conditional.'),
      m('If I had known, I ____ helped.', ['would', 'would have', 'will have'], 'B', 'Third conditional.'),
      g('If the price rises, demand ____ (fall).', ['will fall'], 'First conditional.'),
      m('Which is correct?', ['If I will see him, I will tell him.', 'If I see him, I will tell him.'], 'B', 'Present in if-clause.')
    ] },
  { id: 'passive', title: 'Passive voice', category: 'passive', summary: 'Essential for process diagrams and formal writing.',
    sections: [
      ['Form', 'be + past participle: "Bottles are collected." "The bridge was built in 1990." "It has been estimated that…"'],
      ['When to use it', 'When the action matters more than the person: processes (Task 1 diagrams), scientific facts, formal statements.'],
      ['Process diagrams', 'First, the bottles are collected. They are then transported to a plant, where they are sorted by colour.']
    ],
    examples: ['The glass is melted at 1,500°C.', 'It is widely believed that…', 'Three new parks have been built.'],
    exercises: [
      g('The bottles ____ (wash) to remove labels. (present simple passive)', ['are washed'], 'are + past participle.'),
      m('The library ____ in 1890.', ['built', 'was built', 'has built'], 'B', 'Past passive.'),
      g('It ____ (estimate) that 10% will be recycled. (present simple passive)', ['is estimated'], 'Impersonal passive.'),
      m('Three new schools ____ since 2015.', ['were built', 'have been built', 'built'], 'B', 'Present perfect passive.'),
      m('Which is passive?', ['Workers sort the glass.', 'The glass is sorted.'], 'B', 'be + past participle.'),
      g('The cars will ____ (deliver) next week.', ['be delivered'], 'Future passive.')
    ],
    assessment: [
      m('The beans ____ roasted and then ground.', ['are', 'is', 'were be'], 'A', 'Plural.'),
      g('The factory ____ (close) in 2005.', ['was closed'], 'Past passive.'),
      m('English ____ in many countries.', ['speaks', 'is spoken'], 'B', 'Passive.'),
      m('The results ____ next month.', ['will publish', 'will be published'], 'B', 'Future passive.')
    ] },
  { id: 'relative', title: 'Relative clauses', category: 'relative', summary: 'Combine ideas efficiently with who, which, that, where, whose.',
    sections: [
      ['Defining', 'Identify which one: "Students who work part-time sleep less." No commas. "that" can replace who/which.'],
      ['Non-defining', 'Add extra information with commas: "My city, which is very old, attracts tourists." Never use "that" here.'],
      ['where / whose', '"The town where I grew up…" "A country whose economy depends on tourism…"']
    ],
    examples: ['People who exercise regularly live longer.', 'The park, which opened in 2020, is popular.'],
    exercises: [
      m('The woman ____ lives next door is a doctor.', ['which', 'who', 'where'], 'B', 'People → who.'),
      m('This is the house ____ I was born.', ['which', 'where', 'who'], 'B', 'Place → where.'),
      m('Paris, ____ is the capital of France, is beautiful.', ['that', 'which'], 'B', 'Non-defining → which, not that.'),
      g('A man ____ car was stolen called the police.', ['whose'], 'Possession → whose.'),
      m('Which is correct?', ['The book that I read was good.', 'The book, that I read, was good.'], 'A', 'Defining: no commas.'),
      m('Countries ____ invest in education grow faster.', ['who', 'that', 'where'], 'B', 'Things → that/which.')
    ],
    assessment: [
      m('The students ____ passed were happy.', ['who', 'which'], 'A', 'People.'),
      m('London, ____ has 9 million people, is huge.', ['which', 'that'], 'A', 'Non-defining.'),
      g('The city ____ I live is expensive.', ['where'], 'Place.'),
      m('A company ____ profits fell closed.', ['whose', 'who'], 'A', 'Possession.')
    ] },
  { id: 'common-errors', title: 'Common IELTS grammar errors', category: 'grammar', summary: 'Fix the errors examiners see most often.',
    sections: [
      ['Uncountable nouns', 'information, advice, research, equipment, knowledge, furniture, evidence — no plural -s, use "much/a lot of", not "many".'],
      ['Verb patterns', 'can/should/must + base verb (no "to"). "I agree" (not "I am agree"). "discuss the issue" (not "discuss about").'],
      ['Comparatives', '"better" (not "more better"), "more important than", "the most important".']
    ],
    examples: ['I would like some advice.', 'We should invest more.', 'This is more important than cost.'],
    exercises: [
      m('Which is correct?', ['I need some informations.', 'I need some information.'], 'B', 'Uncountable.'),
      m('Which is correct?', ['I am agree with this view.', 'I agree with this view.'], 'B', '"agree" is a verb.'),
      m('Which is correct?', ['We must to act now.', 'We must act now.'], 'B', 'Modal + base verb.'),
      m('Which is correct?', ['This essay will discuss about both views.', 'This essay will discuss both views.'], 'B', 'discuss + object.'),
      m('Which is correct?', ['Public transport is more better.', 'Public transport is better.'], 'B', 'No double comparative.'),
      m('Which is correct?', ['Most of people agree.', 'Most people agree.'], 'B', '"Most people".')
    ],
    assessment: [
      m('Which is correct?', ['She gave me many advices.', 'She gave me a lot of advice.'], 'B', 'Uncountable.'),
      m('Which is correct?', ['People should to recycle.', 'People should recycle.'], 'B', 'Modal.'),
      m('Which is correct?', ['It is more cheaper.', 'It is cheaper.'], 'B', 'Comparative.'),
      m('Which is correct?', ['According to the chart…', 'According with the chart…'], 'A', 'according to.')
    ] }
];
// Map rule-based error categories to lessons for personalised recommendations.
export const ERROR_TO_LESSON = { grammar: 'common-errors', spelling: 'common-errors', punctuation: 'punctuation', 'sentence-structure': 'sentence-structure', vocabulary: 'common-errors', agreement: 'sva', articles: 'articles' };
