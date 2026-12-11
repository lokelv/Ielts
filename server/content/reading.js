// ORIGINAL sample reading passages written for this app (not taken from any IELTS paper).
const TFNG = ['TRUE', 'FALSE', 'NOT GIVEN'];
const YNNG = ['YES', 'NO', 'NOT GIVEN'];

export const READING = [
  {
    id: 'AC1', testType: 'academic', difficulty: 2, minutes: 20, title: 'The Lighthouse Through Time',
    paragraphs: [
      ['A', 'For most of human history, sailors approaching a coast at night relied on fires. The ancient lighthouse at Alexandria, completed around 280 BCE, is thought to have used a large fire at its summit, possibly with polished metal to reflect the light out to sea. For the next two thousand years, however, progress was slow. Coal and wood fires were smoky, consumed enormous quantities of fuel and were easily hidden by bad weather.'],
      ['B', 'The eighteenth century brought the first serious improvements. Oil lamps with circular wicks, developed by the Swiss physicist Aimé Argand in the 1780s, burned far more brightly and cleanly than candles. When combined with curved mirrors placed behind the flame, these lamps could project a beam that was visible from much further away. Yet mirrors absorbed a great deal of light, and they tarnished quickly in the salty air.'],
      ['C', "The breakthrough came in 1822, when the French engineer Augustin Fresnel presented a new kind of lens. Instead of one thick, heavy piece of glass, Fresnel's design used a series of concentric rings of glass prisms. These bent the light from a single lamp into a powerful horizontal beam. A Fresnel lens could capture over 80 per cent of a lamp's light, compared with about 50 per cent for the best mirrors, and its beam could be seen more than 30 kilometres away. Within decades, the lens had been installed in lighthouses across Europe and North America."],
      ['D', "Lighthouses also needed to be identifiable. A ship's navigator who saw a light needed to know which lighthouse it was. Engineers therefore gave each light its own 'character': a particular pattern of flashes, such as two flashes every ten seconds, produced by rotating the lens or by screens that covered and uncovered the lamp. Published lists allowed navigators to match each pattern to a location on their charts."],
      ['E', 'Keeping the lights burning was demanding work. Keepers had to trim wicks, clean the lenses daily and wind the clockwork that turned the apparatus, often through the night. In remote stations, families lived in isolation for months, and supply boats could be delayed for weeks by storms. Despite the romantic image of the profession, records show that many keepers found the work monotonous rather than dangerous.'],
      ['F', 'Electricity began to replace oil in the late nineteenth century, but the greatest change came with automation in the twentieth. Sensors could switch lights on at dusk, and backup systems could replace failed bulbs automatically. The last staffed lighthouse in the United Kingdom was automated in 1998. Today, most lighthouses use low-energy LED lamps, many powered by solar panels.'],
      ['G', 'Satellite navigation has led some to ask whether lighthouses are still needed. Maritime authorities argue that they are: electronic systems can fail or be disrupted, and a visible light remains a simple, reliable reference. Nevertheless, the number of active lights has been reduced in several countries, and some historic towers have been converted into museums or holiday accommodation.']
    ],
    groups: [
      { type: 'tfng', options: TFNG, instructions: 'Do the following statements agree with the information in the passage? Choose TRUE, FALSE or NOT GIVEN.', questions: [
        { id: 1, q: 'Early lighthouse fires could be hidden by poor weather.', answer: 'TRUE', explain: 'Paragraph A says fires "were easily hidden by bad weather".', evidence: 'were easily hidden by bad weather' },
        { id: 2, q: "Argand's lamps were first used in French lighthouses.", answer: 'NOT GIVEN', explain: 'The passage says where Argand was from, not where his lamps were first used.', evidence: 'developed by the Swiss physicist Aimé Argand' },
        { id: 3, q: 'Mirrors used with oil lamps stayed in good condition for many years.', answer: 'FALSE', explain: 'They "tarnished quickly" — the opposite.', evidence: 'they tarnished quickly in the salty air' },
        { id: 4, q: 'A Fresnel lens captured more light than the best mirrors.', answer: 'TRUE', explain: 'Over 80% compared with about 50%.', evidence: 'over 80 per cent of a lamp\'s light, compared with about 50 per cent' },
        { id: 5, q: "Fresnel's lens was at first rejected by lighthouse authorities.", answer: 'NOT GIVEN', explain: 'We only learn it spread "within decades"; nothing about rejection.', evidence: 'Within decades, the lens had been installed' },
        { id: 6, q: 'Most lighthouse keepers found their work dangerous.', answer: 'FALSE', explain: '"monotonous rather than dangerous".', evidence: 'monotonous rather than dangerous' }
      ] },
      { type: 'match', options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], instructions: 'Which paragraph, A–G, contains the following information?', questions: [
        { id: 7, q: 'a reason why lighthouses are still considered useful', answer: 'G', explain: 'Electronic systems can fail; a light is a reliable reference.', evidence: 'a visible light remains a simple, reliable reference' },
        { id: 8, q: 'an explanation of how each light could be recognised', answer: 'D', explain: "Each light's 'character' — a flash pattern.", evidence: "gave each light its own 'character'" },
        { id: 9, q: 'a reference to a renewable source of power', answer: 'F', explain: 'Solar panels.', evidence: 'powered by solar panels' },
        { id: 10, q: 'a description of the daily duties of keepers', answer: 'E', explain: 'Trimming wicks, cleaning lenses daily, winding clockwork.', evidence: 'clean the lenses daily' }
      ] },
      { type: 'gap', limit: 'NO MORE THAN TWO WORDS', instructions: 'Complete the sentences. Write NO MORE THAN TWO WORDS from the passage for each answer.', questions: [
        { id: 11, q: "Fresnel's lens used concentric rings of glass ______.", answer: ['prisms'], explain: 'Paragraph C.', evidence: 'concentric rings of glass prisms' },
        { id: 12, q: 'Navigators matched flash patterns to locations on their ______.', answer: ['charts'], explain: 'Paragraph D.', evidence: 'a location on their charts' },
        { id: 13, q: 'Some old towers are now museums or ______.', answer: ['holiday accommodation'], explain: 'Paragraph G.', evidence: 'museums or holiday accommodation' }
      ] }
    ]
  },
  {
    id: 'AC2', testType: 'academic', difficulty: 2, minutes: 20, title: 'Why Boredom Matters',
    paragraphs: [
      ['A', 'Boredom is usually treated as a trivial complaint, something children say on rainy afternoons. Yet psychologists increasingly regard it as a significant emotional state, one that can shape behaviour in surprising ways. Surveys suggest that adults in many countries report feeling bored for several hours each week, and the feeling is most common not among people with nothing to do but among those engaged in tasks they find meaningless.'],
      ['B', 'Defining boredom has proved difficult. Early researchers described it simply as a lack of stimulation, but this explanation fails to account for why people can feel bored in a busy, noisy environment. A more recent definition, proposed by a group of Canadian psychologists, describes boredom as the uncomfortable experience of wanting to engage in satisfying activity but being unable to do so. Attention is central to this account: when we struggle to focus, the world seems dull.'],
      ['C', 'Boredom is not merely unpleasant; it may also be useful. Some researchers argue that it functions like hunger or pain, signalling that our current situation is not meeting our needs and pushing us to change it. In one experiment, participants who had first completed a dull task — copying out telephone numbers — later produced more creative ideas in a problem-solving activity than those who had not. The researchers suggested that boredom had encouraged their minds to wander in productive directions.'],
      ['D', 'However, the consequences of boredom are not always positive. People who are frequently bored are more likely to eat when not hungry, to take risks and to spend impulsively. In a widely reported study, many participants left alone in a room for fifteen minutes chose to give themselves a mild electric shock rather than simply sit with their thoughts. The finding suggests that, for some people, any stimulation is preferable to none.'],
      ['E', 'Technology has changed how we respond to boredom. With a smartphone always within reach, moments of boredom can be ended instantly. Some psychologists worry that this constant escape prevents people from developing the ability to tolerate under-stimulation, and that the habit of checking devices may actually make boredom more frequent, since attention becomes increasingly fragmented.'],
      ['F', "What, then, should individuals do? Researchers generally advise against simply seeking more entertainment. Instead, they suggest looking for activities that match one's skills and values, so that tasks feel both challenging and meaningful. In workplaces and schools, giving people more control over how they complete tasks has been shown to reduce boredom significantly."]
    ],
    groups: [
      { type: 'heading', instructions: 'Choose the correct heading for each paragraph from the list of headings.', options: ['The search for an accurate definition', 'How boredom may encourage original thinking', 'A feeling more serious than it seems', 'Undesirable behaviour linked to boredom', 'The role of technology in reducing creativity', 'Recommended responses to boredom', 'How digital devices may make the problem worse', 'Why children experience more boredom than adults'], optionStyle: 'roman', questions: [
        { id: 14, q: 'Paragraph A', answer: 'C', explain: 'iii — boredom is "significant", not trivial.', evidence: 'regard it as a significant emotional state' },
        { id: 15, q: 'Paragraph B', answer: 'A', explain: 'i — early vs. recent definitions.', evidence: 'Defining boredom has proved difficult' },
        { id: 16, q: 'Paragraph C', answer: 'B', explain: 'ii — more creative ideas after a dull task.', evidence: 'produced more creative ideas' },
        { id: 17, q: 'Paragraph D', answer: 'D', explain: 'iv — eating, risks, impulsive spending.', evidence: 'more likely to eat when not hungry' },
        { id: 18, q: 'Paragraph E', answer: 'G', explain: 'vii — checking devices may make boredom more frequent. (v is a trap: creativity is not discussed in E.)', evidence: 'may actually make boredom more frequent' },
        { id: 19, q: 'Paragraph F', answer: 'F', explain: 'vi — advice for individuals and institutions.', evidence: 'What, then, should individuals do?' }
      ] },
      { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', questions: [
        { id: 20, q: 'According to paragraph A, boredom is most common among people who', options: ['have too much free time.', 'are doing tasks they consider pointless.', 'work very long hours.'], answer: 'B', explain: '"not among people with nothing to do" rules out A.', evidence: 'engaged in tasks they find meaningless' },
        { id: 21, q: 'The Canadian definition places particular importance on', options: ['attention.', 'noise.', 'stimulation.'], answer: 'A', explain: '"Attention is central to this account". Lack of stimulation was the EARLY explanation.', evidence: 'Attention is central to this account' },
        { id: 22, q: 'The electric shock study suggests that some people', options: ['dislike having no stimulation at all.', 'enjoy taking physical risks.', 'cannot recognise their emotions.'], answer: 'A', explain: '"any stimulation is preferable to none".', evidence: 'any stimulation is preferable to none' }
      ] },
      { type: 'gap', limit: 'ONE WORD ONLY', instructions: 'Complete the summary. Write ONE WORD ONLY from the passage for each answer.', questions: [
        { id: 23, q: 'Some researchers compare boredom to hunger or ______, because it signals a need for change.', answer: ['pain'], explain: 'Paragraph C.', evidence: 'functions like hunger or pain' },
        { id: 24, q: 'In one experiment, people first copied ______ numbers.', answer: ['telephone'], explain: 'Paragraph C.', evidence: 'copying out telephone numbers' },
        { id: 25, q: 'Psychologists worry that attention is becoming increasingly ______.', answer: ['fragmented'], explain: 'Paragraph E.', evidence: 'attention becomes increasingly fragmented' },
        { id: 26, q: 'Giving people more ______ over how they do tasks reduces boredom.', answer: ['control'], explain: 'Paragraph F.', evidence: 'giving people more control' }
      ] }
    ]
  },
  {
    id: 'AC3', testType: 'academic', alsoGeneral: true, difficulty: 3, minutes: 20, title: 'Farming Upwards',
    paragraphs: [
      ['A', 'In a converted warehouse on the edge of a city, lettuces grow in stacked trays that reach almost to the ceiling. There is no soil and no sunlight; the plants receive nutrients through water and light from rows of LEDs tuned to the wavelengths plants use most. Supporters of vertical farming claim that this is the future of food. I am less certain, although the technology clearly has a place.'],
      ['B', 'The advantages are real. Because conditions are controlled precisely, vertical farms can produce crops all year round, unaffected by drought, frost or pests. Most use far less water than conventional farms — often around 95 per cent less — because water is recycled rather than lost to evaporation and the ground. Since farms can be built inside cities, produce can reach shops within hours of harvest, reducing transport and waste. Pesticides are rarely necessary.'],
      ['C', "The difficulty is energy. Sunlight is free; electric light is not. Lighting, heating and cooling can make up more than half of a vertical farm's running costs, and if the electricity comes from fossil fuels, the environmental benefits largely disappear. Several well-funded companies have closed in recent years, in my view largely because rising energy prices made their business models unworkable. Supporters often blame inexperienced management; that may be part of the story, but it is not the main one."],
      ['D', "The range of crops is also limited. Leafy greens and herbs grow quickly, are light, and sell for relatively high prices, which is why they dominate vertical farms. Staple crops such as wheat, rice and potatoes are a different matter. One estimate suggests that growing a single loaf's worth of wheat indoors would require electricity costing many times the price of the loaf. It is therefore misleading to suggest that vertical farms could feed the world."],
      ['E', 'Where, then, does vertical farming make sense? In places with very little farmland or extreme climates — desert cities or remote northern communities that currently fly in fresh vegetables — the economics can be favourable. Research facilities also benefit: scientists can test how plants respond to different conditions far faster than in open fields. And as renewable electricity becomes cheaper, the calculation may change.'],
      ['F', 'Ultimately, vertical farming should be seen as a complement to conventional agriculture rather than a replacement. The most promising developments may come not from giant indoor farms but from combining the two approaches — for example, greenhouses that use natural light supplemented by LEDs only when necessary. Such hybrid systems are less glamorous, but they may prove more sustainable.']
    ],
    groups: [
      { type: 'ynng', options: YNNG, instructions: 'Do the following statements agree with the claims of the writer? Choose YES, NO or NOT GIVEN.', questions: [
        { id: 27, q: 'Vertical farming has some useful applications.', answer: 'YES', explain: '"the technology clearly has a place".', evidence: 'the technology clearly has a place' },
        { id: 28, q: 'Vertical farms always use more water than traditional farms.', answer: 'NO', explain: 'They use around 95% LESS water.', evidence: 'often around 95 per cent less' },
        { id: 29, q: 'Poor management was the main reason some vertical farming companies failed.', answer: 'NO', explain: 'The writer says energy prices were the main reason: "it is not the main one".', evidence: 'it is not the main one' },
        { id: 30, q: 'Consumers prefer vegetables from vertical farms.', answer: 'NOT GIVEN', explain: 'Consumer preferences are never discussed.', evidence: '' },
        { id: 31, q: 'It is wrong to claim vertical farms could feed the whole world.', answer: 'YES', explain: '"misleading to suggest…" = wrong to claim.', evidence: 'It is therefore misleading to suggest that vertical farms could feed the world' }
      ] },
      { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', questions: [
        { id: 32, q: 'Why do leafy greens dominate vertical farms?', options: ['They need very little light.', 'They grow quickly and are profitable.', 'They are easy to transport.'], answer: 'B', explain: 'Grow quickly + high prices.', evidence: 'grow quickly, are light, and sell for relatively high prices' },
        { id: 33, q: 'The writer mentions a loaf of bread to show that', options: ['staple crops are very expensive to grow indoors.', 'bread is popular in cities.', 'wheat grows slowly in warehouses.'], answer: 'A', explain: 'Electricity costs many times the loaf price.', evidence: 'electricity costing many times the price of the loaf' },
        { id: 34, q: 'Vertical farming is most suitable for', options: ['places with little farmland or harsh climates.', 'large cities where land is cheap.', 'regions with plenty of sunshine.'], answer: 'A', explain: 'Desert cities, remote northern communities.', evidence: 'very little farmland or extreme climates' },
        { id: 35, q: 'The writer thinks the most promising developments will be', options: ['larger indoor farms.', 'systems that combine natural light and LEDs.', 'farms used only for research.'], answer: 'B', explain: 'Hybrid greenhouses.', evidence: 'natural light supplemented by LEDs' }
      ] },
      { type: 'gap', limit: 'ONE WORD ONLY', instructions: 'Complete the sentences. Write ONE WORD ONLY from the passage.', questions: [
        { id: 36, q: 'In vertical farms, plants receive nutrients through ______.', answer: ['water'], explain: 'Paragraph A.', evidence: 'receive nutrients through water' },
        { id: 37, q: 'Water use is low because water is ______.', answer: ['recycled'], explain: 'Paragraph B.', evidence: 'water is recycled' },
        { id: 38, q: 'Produce can be in shops within ______ of being harvested.', answer: ['hours'], explain: 'Paragraph B.', evidence: 'within hours of harvest' },
        { id: 39, q: 'Running costs include lighting, heating and ______.', answer: ['cooling'], explain: 'Paragraph C.', evidence: 'Lighting, heating and cooling' },
        { id: 40, q: 'Hybrid systems may be more ______ than giant indoor farms.', answer: ['sustainable'], explain: 'Paragraph F.', evidence: 'they may prove more sustainable' }
      ] }
    ]
  },
  {
    id: 'AC4', testType: 'academic', difficulty: 2, minutes: 20, title: 'How Paper Travelled West',
    paragraphs: [
      ['A', "Paper is so ordinary today that it is easy to forget it was once a rare and precious invention. Chinese records traditionally credit its invention to Cai Lun, an official of the imperial court, in 105 CE. Archaeological finds, however, show that a rough form of paper existed in China at least two centuries earlier. Cai Lun's achievement was probably to improve and standardise the process, using bark, hemp and old fishing nets to produce a lighter, more consistent sheet."],
      ['B', 'For several hundred years, paper-making remained largely within East Asia. It reached Korea and then Japan by the seventh century, where local plants produced paper of exceptional quality. Westward movement was slower. Traders along the routes linking China to Central Asia carried paper as a product, but the knowledge of how to make it travelled much less readily.'],
      ['C', 'According to a popular story, Chinese paper-makers captured after a battle near the city of Samarkand in 751 taught their skills to their captors, and a paper industry soon developed there. Historians now treat this account with caution, since the earliest sources describing it were written long after the event. What is clear is that by the late eighth century Samarkand was famous for its paper.'],
      ['D', 'The technology spread quickly through the Islamic world. In Baghdad, a paper mill was operating by 795, and the city became a centre of book production. Paper was cheaper than parchment, made from animal skin, and more durable than papyrus, which was produced only in Egypt. Government offices adopted it for record keeping, partly because, unlike parchment, writing on paper could not easily be scraped off and altered without leaving marks.'],
      ['E', "From the Middle East, paper-making moved across North Africa and into Spain, where a mill at Xàtiva was producing paper by the twelfth century — the earliest European production on record. Italy followed in the thirteenth century, and Italian paper-makers introduced important innovations: water-powered hammers to beat the fibres, wire moulds that produced thinner sheets, and watermarks that identified each mill's product. These improvements made Italian paper the most sought-after in Europe."],
      ['F', 'Even so, European scholars and officials were slow to trust the new material. In 1231 the Holy Roman Emperor Frederick II banned the use of paper for official documents, believing it would not last. It was the arrival of the printing press in the fifteenth century that finally made paper indispensable: printing on parchment was possible, but far too expensive for the large numbers of books that printers wished to sell.']
    ],
    groups: [
      { type: 'tfng', options: TFNG, instructions: 'Choose TRUE, FALSE or NOT GIVEN.', questions: [
        { id: 1, q: "A form of paper existed in China before Cai Lun's time.", answer: 'TRUE', explain: '"at least two centuries earlier".', evidence: 'existed in China at least two centuries earlier' },
        { id: 2, q: 'Japanese paper was considered better than Chinese paper.', answer: 'NOT GIVEN', explain: 'Japanese paper was "exceptional", but no comparison with China is made.', evidence: 'paper of exceptional quality' },
        { id: 3, q: 'Historians agree that prisoners introduced paper-making to Samarkand.', answer: 'FALSE', explain: 'Historians "treat this account with caution".', evidence: 'Historians now treat this account with caution' },
        { id: 4, q: 'Papyrus was produced in several countries.', answer: 'FALSE', explain: '"produced only in Egypt".', evidence: 'produced only in Egypt' },
        { id: 5, q: 'Frederick II thought paper was not durable enough for official documents.', answer: 'TRUE', explain: '"believing it would not last".', evidence: 'believing it would not last' }
      ] },
      { type: 'match', instructions: 'Match each statement with the correct place, A–E.', options: ['China', 'Samarkand', 'Baghdad', 'Spain', 'Italy'], questions: [
        { id: 6, q: 'became a centre for producing books', answer: 'C', explain: 'Paragraph D.', evidence: 'became a centre of book production' },
        { id: 7, q: 'developed a way to show which mill made the paper', answer: 'E', explain: 'Watermarks.', evidence: "watermarks that identified each mill's product" },
        { id: 8, q: 'made paper using old fishing nets', answer: 'A', explain: 'Cai Lun in China.', evidence: 'old fishing nets' },
        { id: 9, q: 'was the first place in Europe recorded as making paper', answer: 'D', explain: 'Xàtiva in Spain.', evidence: 'the earliest European production on record' }
      ] },
      { type: 'gap', limit: 'ONE WORD ONLY', instructions: 'Complete the summary. Write ONE WORD ONLY from the passage.', questions: [
        { id: 10, q: 'Governments liked paper because writing on it could not be ______ off without leaving marks.', answer: ['scraped'], explain: 'Paragraph D.', evidence: 'could not easily be scraped off' },
        { id: 11, q: 'Parchment was made from animal ______.', answer: ['skin'], explain: 'Paragraph D.', evidence: 'made from animal skin' },
        { id: 12, q: 'Italian mills used water-powered ______ to beat fibres.', answer: ['hammers'], explain: 'Paragraph E.', evidence: 'water-powered hammers' },
        { id: 13, q: 'Paper became essential after the arrival of the ______ press.', answer: ['printing'], explain: 'Paragraph F.', evidence: 'the arrival of the printing press' }
      ] }
    ]
  },
  {
    id: 'AC5', testType: 'academic', difficulty: 2, minutes: 20, title: 'Sleep, Memory and the Student',
    paragraphs: [
      ['A', 'University students are among the most sleep-deprived groups in society. Surveys in several countries have found that more than half of students regularly sleep less than seven hours a night, and many sleep far less during examination periods. Late-night socialising, part-time jobs and screen use all play a part, but the most frequently cited reason is study itself.'],
      ['B', 'The irony is that sleep is essential for learning. During deep sleep, the brain replays patterns of activity from the day, strengthening the connections that represent new memories. Experiments with students learning word pairs found that those who slept after learning recalled significantly more the next day than those who stayed awake for the same period, even when the total time was identical.'],
      ['C', 'Sleep before learning matters too. After a night of poor sleep, the hippocampus, a region of the brain that acts as a temporary store for new information, appears less able to take in new material. In one study, sleep-deprived participants showed around 40 per cent less activity in this area while studying, and their later recall was correspondingly poorer.'],
      ['D', 'Body clocks complicate matters. During adolescence and early adulthood, the internal clock shifts later, so that many young people naturally feel alert late at night and struggle to wake early. Early-morning lectures therefore catch many students at their least alert. Some universities have experimented with starting classes later; one reported modest improvements in attendance, though effects on grades were less clear.'],
      ['E', 'What can students do? Researchers recommend consistent sleep and wake times, even at weekends, and limiting bright screens in the hour before bed. Short naps of twenty minutes can restore alertness without causing grogginess. Above all, they advise against all-night study sessions before exams: the hours gained are usually outweighed by poorer recall and slower thinking the next day.']
    ],
    groups: [
      { type: 'heading', optionStyle: 'roman', instructions: 'Choose the correct heading for each paragraph.', options: ['A shift in natural sleep timing', 'Preparing the brain to receive information', 'Why students sleep so little', 'Practical advice for better rest', 'How sleep strengthens what we learn', 'The cost of student accommodation', 'Universities ban late-night studying'], questions: [
        { id: 14, q: 'Paragraph A', answer: 'C', explain: 'iii — reasons for little sleep.', evidence: 'the most frequently cited reason is study itself' },
        { id: 15, q: 'Paragraph B', answer: 'E', explain: 'v — sleep strengthens new memories.', evidence: 'strengthening the connections that represent new memories' },
        { id: 16, q: 'Paragraph C', answer: 'B', explain: 'ii — sleep BEFORE learning lets the hippocampus take in material.', evidence: 'Sleep before learning matters too' },
        { id: 17, q: 'Paragraph D', answer: 'A', explain: 'i — the internal clock shifts later.', evidence: 'the internal clock shifts later' },
        { id: 18, q: 'Paragraph E', answer: 'D', explain: 'iv — recommendations.', evidence: 'Researchers recommend consistent sleep' }
      ] },
      { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', questions: [
        { id: 19, q: 'The reason students most often give for sleeping little is', options: ['socialising.', 'part-time work.', 'studying.'], answer: 'C', explain: '"the most frequently cited reason is study itself".', evidence: 'the most frequently cited reason is study itself' },
        { id: 20, q: 'In the word-pair experiments, students who slept after learning', options: ['studied for longer.', 'remembered more.', 'learned faster.'], answer: 'B', explain: 'They "recalled significantly more"; total time was identical.', evidence: 'recalled significantly more the next day' },
        { id: 21, q: 'The hippocampus is described as', options: ['a temporary store for new information.', 'the part of the brain that controls the body clock.', 'an area damaged by naps.'], answer: 'A', explain: 'Paragraph C.', evidence: 'acts as a temporary store for new information' },
        { id: 22, q: 'One university that started classes later found', options: ['clearly better grades.', 'slightly better attendance.', 'that fewer students attended.'], answer: 'B', explain: '"modest improvements in attendance"; grades unclear.', evidence: 'modest improvements in attendance' }
      ] },
      { type: 'gap', limit: 'NO MORE THAN TWO WORDS AND/OR A NUMBER', instructions: 'Complete the sentences. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.', questions: [
        { id: 23, q: 'During ______ the brain replays patterns of activity from the day.', answer: ['deep sleep'], explain: 'Paragraph B.', evidence: 'During deep sleep' },
        { id: 24, q: 'Sleep-deprived participants showed about ______ less activity in the hippocampus.', answer: ['40 per cent', '40%', '40 percent'], explain: 'Paragraph C.', evidence: 'around 40 per cent less activity' },
        { id: 25, q: 'Researchers suggest limiting bright ______ before bed.', answer: ['screens'], explain: 'Paragraph E.', evidence: 'limiting bright screens' },
        { id: 26, q: 'Naps of ______ can restore alertness.', answer: ['twenty minutes', '20 minutes'], explain: 'Paragraph E.', evidence: 'Short naps of twenty minutes' }
      ] }
    ]
  },
  {
    id: 'AC6', testType: 'academic', alsoGeneral: true, difficulty: 3, minutes: 20, title: 'Listening to Reefs',
    paragraphs: [
      ['A', 'A healthy coral reef is a noisy place. Snapping shrimp crackle like frying fat, fish grunt, click and whistle, and waves wash over the structure of the reef itself. For marine biologists, this soundscape was long regarded as little more than background noise. That attitude has changed, and in my view the change is overdue.'],
      ['B', 'Research over the past two decades has shown that sound plays a crucial role in the life of a reef. Many reef fish spend the first weeks of life drifting in the open ocean as larvae. To survive, they must find a reef to settle on, and experiments have shown that they swim towards recordings of healthy reef sounds. In other words, the noise of a reef acts as a kind of advertisement, telling young fish that a suitable home is nearby.'],
      ['C', 'Degraded reefs, by contrast, are much quieter. When corals die, the shrimps and fish that depend on them disappear, and the reef falls silent. This creates a vicious circle: fewer young fish arrive, so the reef recovers more slowly. A team working on the Great Barrier Reef wondered whether this circle could be broken by playing recordings of healthy reefs through underwater loudspeakers placed on damaged sections.'],
      ['D', 'The results were striking. Over six weeks, patches with loudspeakers attracted twice as many young fish as silent patches, and the number of species was around 50 per cent higher. The fish did not simply visit; many stayed. Since fish clean the reef surface by grazing on algae, their presence may give corals a better chance to regrow.'],
      ['E', "It would be a mistake, however, to treat 'acoustic enrichment' as a solution to the crisis facing coral reefs. The main threat is rising sea temperature, which causes corals to expel the algae that live inside them and provide most of their food — a process known as bleaching. No amount of sound can prevent that. At best, loudspeakers can help reefs recover after damage, buying time while the underlying causes are addressed."],
      ['F', 'There are also practical questions. Loudspeakers are expensive to maintain underwater, and it is not yet known whether attracting fish to one area simply takes them away from another. Some researchers worry that artificial sound could confuse other species. These concerns do not mean the research should stop; rather, they suggest that it should continue carefully, alongside the much harder work of reducing global emissions.']
    ],
    groups: [
      { type: 'ynng', options: YNNG, instructions: 'Do the statements agree with the views of the writer? Choose YES, NO or NOT GIVEN.', questions: [
        { id: 27, q: 'Marine biologists were right to ignore reef sounds in the past.', answer: 'NO', explain: 'The writer says the change of attitude is "overdue".', evidence: 'the change is overdue' },
        { id: 28, q: 'Young fish use sound to find somewhere to live.', answer: 'YES', explain: 'Paragraph B.', evidence: 'telling young fish that a suitable home is nearby' },
        { id: 29, q: 'Acoustic enrichment is cheaper than other restoration methods.', answer: 'NOT GIVEN', explain: 'Loudspeakers are expensive, but no comparison is made.', evidence: '' },
        { id: 30, q: 'Sound alone could solve the problems facing coral reefs.', answer: 'NO', explain: '"It would be a mistake…".', evidence: 'It would be a mistake' },
        { id: 31, q: 'Research into acoustic enrichment should continue.', answer: 'YES', explain: 'Paragraph F.', evidence: 'it should continue carefully' }
      ] },
      { type: 'mcq', instructions: 'Choose the correct letter, A, B or C.', questions: [
        { id: 32, q: 'Why do degraded reefs recover slowly?', options: ['Fewer young fish arrive.', 'They are too noisy.', 'Algae cover the coral.'], answer: 'A', explain: 'The "vicious circle".', evidence: 'fewer young fish arrive, so the reef recovers more slowly' },
        { id: 33, q: 'In the experiment, patches with loudspeakers had', options: ['twice as many young fish.', 'twice as many species.', 'less algae within a week.'], answer: 'A', explain: 'Species were ~50% higher (not double).', evidence: 'twice as many young fish' },
        { id: 34, q: 'According to the writer, the main threat to reefs is', options: ['noise pollution.', 'rising sea temperatures.', 'overfishing.'], answer: 'B', explain: 'Paragraph E.', evidence: 'The main threat is rising sea temperature' }
      ] },
      { type: 'gap', limit: 'ONE WORD ONLY', instructions: 'Complete the summary. Write ONE WORD ONLY from the passage.', questions: [
        { id: 35, q: 'Healthy reefs are noisy, with sounds from snapping ______, fish and waves.', answer: ['shrimp'], explain: 'Paragraph A.', evidence: 'Snapping shrimp' },
        { id: 36, q: 'Fish larvae drift in the open ______ before settling.', answer: ['ocean'], explain: 'Paragraph B.', evidence: 'drifting in the open ocean' },
        { id: 37, q: 'When corals die, the reef falls ______.', answer: ['silent'], explain: 'Paragraph C.', evidence: 'the reef falls silent' },
        { id: 38, q: 'Fish help reefs by grazing on ______.', answer: ['algae'], explain: 'Paragraph D.', evidence: 'grazing on algae' },
        { id: 39, q: 'Bleaching happens when corals expel algae that provide most of their ______.', answer: ['food'], explain: 'Paragraph E.', evidence: 'provide most of their food' },
        { id: 40, q: 'Some researchers worry that artificial sound could ______ other species.', answer: ['confuse'], explain: 'Paragraph F.', evidence: 'could confuse other species' }
      ] }
    ]
  },
  // ---------------- General Training
  {
    id: 'GTA1', testType: 'general', section: 1, difficulty: 1, minutes: 20, title: 'Library news and evening courses',
    paragraphs: [
      ['', "GREENFIELD COMMUNITY LIBRARY — WHAT'S NEW THIS AUTUMN"],
      ['', 'From 1 September, the library will open on Sundays from 11 am to 4 pm. Opening hours on other days remain the same.'],
      ['', 'Self-service machines have been installed near the main entrance, allowing members to borrow and return items without queuing. Staff will still be available at the information desk.'],
      ['', "Members can now borrow up to 12 items at a time, an increase from 8. The loan period remains three weeks. Late fees for children's books have been abolished; adults will still pay 20p per item per day."],
      ['', "The library's meeting room can be booked by community groups free of charge on weekday mornings. Bookings for evenings and weekends cost £15 per hour. Please book at least seven days in advance."],
      ['', 'Free Wi-Fi is available throughout the building. Members can also use the six public computers for up to two hours per day; non-members may use them for 30 minutes.'],
      ['', "Our popular Homework Club for children aged 8–12 returns on Tuesday and Thursday afternoons, run by volunteer teachers. Places are limited, so parents should register their child at the information desk."],
      ['', 'EVENING COURSES AT HILLSIDE COLLEGE'],
      ['A', 'Digital Photography — Mondays 7–9 pm, 8 weeks, £120. Bring your own camera; smartphones are accepted. The course ends with an exhibition of students\' work in the college foyer.'],
      ['B', 'Conversational Spanish for Beginners — Tuesdays 6.30–8 pm, 10 weeks, £95. No previous knowledge needed. The course book is included in the price.'],
      ['C', 'Car Maintenance Basics — Wednesdays 7–9 pm, 6 weeks, £80. Learn to change a tyre and check your oil. Overalls are provided; wear old shoes.'],
      ['D', 'Creative Writing — Thursdays 7–8.30 pm, 12 weeks, £110. Suitable for people who have already written some fiction. Students may submit work for the college magazine.'],
      ['E', 'Cooking on a Budget — Saturday mornings 10 am–12 pm, 5 weeks, £70 plus £5 per week for ingredients. Take home what you cook.']
    ],
    groups: [
      { type: 'tfng', options: TFNG, instructions: 'Look at the library notice. Choose TRUE, FALSE or NOT GIVEN.', questions: [
        { id: 1, q: 'The library will be open every day of the week from September.', answer: 'NOT GIVEN', explain: 'Sunday opening is new, but we are not told it opens on all other days.', evidence: 'Opening hours on other days remain the same' },
        { id: 2, q: 'There will no longer be staff at the information desk.', answer: 'FALSE', explain: 'Staff "will still be available".', evidence: 'Staff will still be available' },
        { id: 3, q: 'Members can borrow more items than before.', answer: 'TRUE', explain: '12, up from 8.', evidence: 'up to 12 items at a time, an increase from 8' },
        { id: 4, q: 'Adults no longer pay late fees.', answer: 'FALSE', explain: 'Only children\'s fees were abolished.', evidence: 'adults will still pay 20p' },
        { id: 5, q: 'A community group would pay to use the meeting room on a Saturday.', answer: 'TRUE', explain: 'Weekends cost £15 per hour.', evidence: 'Bookings for evenings and weekends cost £15 per hour' },
        { id: 6, q: 'Non-members cannot use the public computers.', answer: 'FALSE', explain: 'They get 30 minutes.', evidence: 'non-members may use them for 30 minutes' },
        { id: 7, q: 'The Homework Club is run by paid library staff.', answer: 'FALSE', explain: 'Volunteer teachers.', evidence: 'run by volunteer teachers' }
      ] },
      { type: 'match', options: ['A', 'B', 'C', 'D', 'E'], instructions: 'Look at the evening courses A–E. Which course… You may use a letter more than once.', questions: [
        { id: 8, q: 'takes place at the weekend?', answer: 'E', explain: 'Saturday mornings.', evidence: 'Saturday mornings' },
        { id: 9, q: 'includes learning materials in the fee?', answer: 'B', explain: 'Course book included.', evidence: 'The course book is included in the price' },
        { id: 10, q: 'is not intended for complete beginners?', answer: 'D', explain: 'For people who have already written fiction.', evidence: 'already written some fiction' },
        { id: 11, q: 'provides protective clothing?', answer: 'C', explain: 'Overalls provided.', evidence: 'Overalls are provided' },
        { id: 12, q: 'involves an extra weekly cost?', answer: 'E', explain: '£5 per week for ingredients.', evidence: '£5 per week for ingredients' },
        { id: 13, q: 'ends with a display of students\' work?', answer: 'A', explain: 'An exhibition in the foyer.', evidence: 'ends with an exhibition' },
        { id: 14, q: 'runs for the greatest number of weeks?', answer: 'D', explain: '12 weeks.', evidence: '12 weeks' }
      ] }
    ]
  },
  {
    id: 'GTA2', testType: 'general', section: 2, difficulty: 2, minutes: 20, title: 'Annual leave and first aid at work',
    paragraphs: [
      ['', 'ANNUAL LEAVE: A GUIDE FOR NEW STAFF'],
      ['', 'All full-time employees are entitled to 25 days of paid annual leave per year, plus public holidays. Part-time staff receive leave in proportion to the hours they work. The leave year runs from 1 April to 31 March.'],
      ['', 'Requests for leave should be submitted through the staff portal at least four weeks in advance for periods of more than five days, and one week in advance for shorter periods. Your line manager will normally respond within three working days.'],
      ['', 'During the busy months of November and December, no more than two members of each team may be on leave at the same time. Requests are approved in the order in which they are received.'],
      ['', 'Up to five unused days may be carried over to the following year; any additional days will be lost. In exceptional circumstances, such as long-term illness, the HR department may allow more days to be carried over.'],
      ['', "If you are ill during your annual leave, contact your manager as soon as possible. With a doctor's note, the days of illness can be recorded as sick leave and your annual leave returned to you."],
      ['', 'FIRST AID AT WORK'],
      ['', 'The company aims to have at least one trained first aider on every floor. Training is free, takes place during working hours over three days, and the qualification is valid for three years. Staff who complete the course receive an additional payment of £200 per year.'],
      ['', 'First aid kits are located next to the lifts on each floor and are checked monthly. If you use anything from a kit, inform reception so that it can be replaced. All accidents, however minor, must be recorded in the accident book kept at reception.'],
      ['', 'In an emergency, call the first aider for your floor, whose name is displayed on the noticeboard by the kitchen. If the situation is serious, call an ambulance first.']
    ],
    groups: [
      { type: 'gap', limit: 'NO MORE THAN TWO WORDS AND/OR A NUMBER', instructions: 'Complete the sentences. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.', questions: [
        { id: 15, q: 'Full-time staff receive ______ of paid leave a year, plus public holidays.', answer: ['25 days', 'twenty-five days'], explain: 'First paragraph.', evidence: '25 days of paid annual leave' },
        { id: 16, q: 'Leave requests are submitted through the ______.', answer: ['staff portal'], explain: 'Second paragraph.', evidence: 'through the staff portal' },
        { id: 17, q: 'Requests for more than five days must be made ______ in advance.', answer: ['four weeks', '4 weeks'], explain: 'Second paragraph.', evidence: 'at least four weeks in advance' },
        { id: 18, q: 'Managers normally reply within three ______.', answer: ['working days'], explain: 'Second paragraph.', evidence: 'within three working days' },
        { id: 19, q: 'In November and December, at most ______ people from a team can be on leave at once.', answer: ['two', '2'], explain: 'Third paragraph.', evidence: 'no more than two members' },
        { id: 20, q: 'Normally a maximum of ______ unused days can be carried over.', answer: ['five', '5'], explain: 'Fourth paragraph.', evidence: 'Up to five unused days' },
        { id: 21, q: "Illness during leave can become sick leave if you have a ______.", answer: ["doctor's note", 'doctors note'], explain: 'Fifth paragraph.', evidence: "With a doctor's note" }
      ] },
      { type: 'gap', limit: 'NO MORE THAN THREE WORDS AND/OR A NUMBER', instructions: 'Answer the questions. Write NO MORE THAN THREE WORDS AND/OR A NUMBER.', questions: [
        { id: 22, q: 'How long does first aid training last?', answer: ['three days', '3 days'], explain: '"over three days".', evidence: 'over three days' },
        { id: 23, q: 'How many years is the qualification valid for?', answer: ['three', '3', 'three years', '3 years'], explain: 'Valid for three years.', evidence: 'valid for three years' },
        { id: 24, q: 'How much extra are first aiders paid each year?', answer: ['£200', '200', '200 pounds'], explain: 'Additional payment.', evidence: 'an additional payment of £200 per year' },
        { id: 25, q: 'Where are the first aid kits kept?', answer: ['next to the lifts', 'by the lifts', 'the lifts', 'lifts'], explain: 'Next to the lifts.', evidence: 'located next to the lifts' },
        { id: 26, q: 'Who should you tell if you use something from a kit?', answer: ['reception'], explain: 'So it can be replaced.', evidence: 'inform reception' },
        { id: 27, q: "Where is the name of each floor's first aider displayed?", answer: ['the noticeboard', 'noticeboard', 'on the noticeboard', 'noticeboard by the kitchen'], explain: 'Noticeboard by the kitchen.', evidence: 'displayed on the noticeboard by the kitchen' }
      ] }
    ]
  },
  {
    id: 'GTB1', testType: 'general', section: 1, difficulty: 1, minutes: 20, title: 'Hotel information and local gyms',
    paragraphs: [
      ['', 'WELCOME TO THE SEAVIEW HOTEL'],
      ['', 'Breakfast is served in the Harbour Restaurant from 7 to 10 am on weekdays and until 11 am at weekends. A continental breakfast can be delivered to your room for an additional charge of £8.'],
      ['', 'Check-out time is 11 am. Guests wishing to leave later may request a late check-out at reception; this is free until 1 pm, subject to availability.'],
      ['', 'The swimming pool and sauna are open from 6.30 am to 9 pm. Children under 14 must be accompanied by an adult. Towels are provided at the pool.'],
      ['', 'Free parking is available in the hotel car park for one car per room. Electric vehicle charging points can be used for a fee; please ask at reception for a key card.'],
      ['', 'Our reception desk is staffed 24 hours a day. Guests can store luggage there free of charge on the day of departure.'],
      ['', 'Please note that the hotel is non-smoking throughout, including balconies. A cleaning charge of £150 will be added to the bill of any guest found smoking in their room.'],
      ['', 'GYMS NEAR THE HOTEL'],
      ['A', 'FitZone — open 24 hours. Monthly fee £35. No classes, but personal trainers are available for an extra fee.'],
      ['B', 'Riverside Health Club — indoor pool and spa. £60 per month; a one-year contract is required. Free parking.'],
      ['C', 'Community Sports Hall — pay as you go, £4 per visit, no membership needed. Badminton courts and a basic gym. Open 8 am–10 pm.'],
      ['D', 'Iron & Oak — specialises in weightlifting. Women-only sessions on Tuesday mornings. Free trial week. £30 per month.'],
      ['E', 'Studio Flow — yoga and pilates only. Small classes (maximum 10). First class free; 20% discount for students.']
    ],
    groups: [
      { type: 'tfng', options: TFNG, instructions: 'Look at the hotel information. Choose TRUE, FALSE or NOT GIVEN.', questions: [
        { id: 1, q: 'Breakfast finishes later on Saturdays than on Mondays.', answer: 'TRUE', explain: '11 am at weekends vs 10 am on weekdays.', evidence: 'until 11 am at weekends' },
        { id: 2, q: 'Breakfast in your room is included in the room price.', answer: 'FALSE', explain: 'Extra £8.', evidence: 'additional charge of £8' },
        { id: 3, q: 'Late check-out until 1 pm is always available.', answer: 'FALSE', explain: '"subject to availability".', evidence: 'subject to availability' },
        { id: 4, q: 'Guests need to bring their own towels to the pool.', answer: 'FALSE', explain: 'Towels are provided.', evidence: 'Towels are provided at the pool' },
        { id: 5, q: 'Guests can charge electric cars free of charge.', answer: 'FALSE', explain: 'Charging is "for a fee".', evidence: 'can be used for a fee' },
        { id: 6, q: 'Luggage can be left at reception after checking out.', answer: 'TRUE', explain: 'On the day of departure, free.', evidence: 'store luggage there free of charge on the day of departure' },
        { id: 7, q: 'Smoking is allowed in the hotel garden.', answer: 'NOT GIVEN', explain: 'The garden is never mentioned.', evidence: '' }
      ] },
      { type: 'match', options: ['A', 'B', 'C', 'D', 'E'], instructions: 'Look at the gyms A–E. Which gym… You may use a letter more than once.', questions: [
        { id: 8, q: 'does not require membership?', answer: 'C', explain: 'Pay as you go.', evidence: 'no membership needed' },
        { id: 9, q: 'requires a long-term commitment?', answer: 'B', explain: 'One-year contract.', evidence: 'a one-year contract is required' },
        { id: 10, q: 'offers a student discount?', answer: 'E', explain: '20% for students.', evidence: '20% discount for students' },
        { id: 11, q: 'can be used at any time of day or night?', answer: 'A', explain: 'Open 24 hours.', evidence: 'open 24 hours' },
        { id: 12, q: 'has sessions for women only?', answer: 'D', explain: 'Tuesday mornings.', evidence: 'Women-only sessions' },
        { id: 13, q: 'has a swimming facility?', answer: 'B', explain: 'Indoor pool.', evidence: 'indoor pool and spa' },
        { id: 14, q: 'lets you try it for a week without paying?', answer: 'D', explain: 'Free trial week. E only offers one free class.', evidence: 'Free trial week' }
      ] }
    ]
  },
  {
    id: 'GTB2', testType: 'general', section: 2, difficulty: 2, minutes: 20, title: 'Starting work at a warehouse',
    paragraphs: [
      ['', 'YOUR FIRST WEEK AT BRIGHTLINE DISTRIBUTION'],
      ['', 'Day 1: Collect your ID badge from the security office at the main gate. Your badge opens doors in the areas you are authorised to enter; it must be worn visibly at all times on site. Your supervisor will give you a tour of the site and introduce you to your "buddy" — an experienced colleague who will answer your questions during your first month.'],
      ['', 'Day 2: Complete the online health and safety module. This takes about 90 minutes and must be finished before you begin work on the warehouse floor.'],
      ['', 'Day 3: Attend a fire safety talk. Fire assembly points are marked with green signs in the car park.'],
      ['', 'By the end of your first week, check your bank details in the payroll system. Staff are paid monthly, on the last Friday of each month. Two sets of trousers and shirts are provided free of charge. Safety boots are also provided, but you must return them if you leave within six months.'],
      ['', 'MANUAL HANDLING: LIFTING SAFELY'],
      ['', 'Back injuries are the most common cause of absence among warehouse staff. Before lifting, assess the load: if it is heavier than 25 kg, use a trolley or ask a colleague for help. Keep the load close to your waist and bend your knees rather than your back. Avoid twisting your body while carrying; move your feet instead.'],
      ['', 'Report any pain to your supervisor immediately, even if it seems minor. The company offers free physiotherapy appointments for work-related injuries.']
    ],
    groups: [
      { type: 'gap', limit: 'NO MORE THAN TWO WORDS AND/OR A NUMBER', instructions: 'Complete the notes. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.', questions: [
        { id: 15, q: 'Collect your ID badge from the ______ at the main gate.', answer: ['security office'], explain: 'Day 1.', evidence: 'from the security office' },
        { id: 16, q: 'An experienced colleague, called a ______, helps new staff.', answer: ['buddy'], explain: 'Day 1.', evidence: 'your "buddy"' },
        { id: 17, q: 'The online module must be done before working on the ______.', answer: ['warehouse floor'], explain: 'Day 2.', evidence: 'before you begin work on the warehouse floor' },
        { id: 18, q: 'Fire assembly points are marked with ______.', answer: ['green signs'], explain: 'Day 3.', evidence: 'marked with green signs' },
        { id: 19, q: 'Pay day is the last ______ of each month.', answer: ['Friday'], explain: 'Paid monthly.', evidence: 'on the last Friday of each month' },
        { id: 20, q: 'Safety boots must be returned if you leave within ______.', answer: ['six months', '6 months'], explain: 'Uniform section.', evidence: 'if you leave within six months' }
      ] },
      { type: 'tfng', options: TFNG, instructions: 'Choose TRUE, FALSE or NOT GIVEN.', questions: [
        { id: 21, q: 'The ID badge only needs to be shown when entering the warehouse.', answer: 'FALSE', explain: 'Worn visibly at all times.', evidence: 'must be worn visibly at all times on site' },
        { id: 22, q: 'The buddy supports new staff for their first month.', answer: 'TRUE', explain: 'Day 1.', evidence: 'during your first month' },
        { id: 23, q: 'The health and safety module takes about an hour and a half.', answer: 'TRUE', explain: '90 minutes.', evidence: 'takes about 90 minutes' },
        { id: 24, q: 'Staff have to buy their own work clothes.', answer: 'FALSE', explain: 'Provided free of charge.', evidence: 'provided free of charge' },
        { id: 25, q: 'Back injuries cause more absences than any other problem.', answer: 'TRUE', explain: '"the most common cause of absence".', evidence: 'the most common cause of absence' },
        { id: 26, q: 'Loads over 25 kg must never be moved.', answer: 'FALSE', explain: 'Use a trolley or get help.', evidence: 'use a trolley or ask a colleague for help' },
        { id: 27, q: 'Staff should report pain only if it is serious.', answer: 'FALSE', explain: '"even if it seems minor".', evidence: 'even if it seems minor' }
      ] }
    ]
  }
];

// Test forms: which sets make a full test.
export const FORMS = {
  academic: { A: { listening: ['L1', 'L2', 'L3', 'L4'], reading: ['AC1', 'AC2', 'AC3'] }, B: { listening: ['L5', 'L6', 'L7', 'L8'], reading: ['AC4', 'AC5', 'AC6'] } },
  general: { A: { listening: ['L1', 'L2', 'L3', 'L4'], reading: ['GTA1', 'GTA2', 'AC3'] }, B: { listening: ['L5', 'L6', 'L7', 'L8'], reading: ['GTB1', 'GTB2', 'AC6'] } }
};

export const READING_LESSON_MAP = { tfng: 'rd-tfng', ynng: 'rd-tfng', heading: 'rd-headings', match: 'rd-matching', mcq: 'rd-mcq', gap: 'rd-completion' };
