// ORIGINAL sample listening material written for this app (not taken from any IELTS paper).
// Audio is produced on the device with the browser's text-to-speech voices; the accent label
// tells the player which English voice to prefer (falls back to any available English voice).

const MAP_SVG = `<svg viewBox="0 0 420 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Map of Westbrook Wetland Reserve with locations A to H">
<rect x="5" y="5" width="410" height="290" rx="14" fill="#e8f3e8" stroke="#5a8a5a" stroke-width="2"/>
<ellipse cx="210" cy="145" rx="120" ry="70" fill="#b9dcef" stroke="#5a8fb0"/>
<text x="210" y="130" text-anchor="middle" font-size="13" fill="#2c5a75">Lake</text>
<path d="M60 255 L60 40 L360 40 L360 255 Z" fill="none" stroke="#a07c4a" stroke-width="3" stroke-dasharray="7 5"/>
<rect x="175" y="262" width="70" height="28" rx="4" fill="#fff" stroke="#333"/><text x="210" y="281" text-anchor="middle" font-size="11">Visitor Centre</text>
<text x="210" y="298" text-anchor="middle" font-size="9">▲ Main entrance (south)</text>
<g font-size="15" font-weight="bold" fill="#fff">
<circle cx="45" cy="30" r="13" fill="#3b5"/><text x="45" y="35" text-anchor="middle">A</text>
<circle cx="210" cy="62" r="13" fill="#3b5"/><text x="210" y="67" text-anchor="middle">B</text>
<circle cx="375" cy="30" r="13" fill="#3b5"/><text x="375" y="35" text-anchor="middle">C</text>
<circle cx="45" cy="148" r="13" fill="#3b5"/><text x="45" y="153" text-anchor="middle">D</text>
<circle cx="375" cy="148" r="13" fill="#3b5"/><text x="375" y="153" text-anchor="middle">E</text>
<circle cx="45" cy="268" r="13" fill="#3b5"/><text x="45" y="273" text-anchor="middle">F</text>
<circle cx="375" cy="268" r="13" fill="#3b5"/><text x="375" y="273" text-anchor="middle">G</text>
<circle cx="210" cy="160" r="13" fill="#3b5"/><text x="210" y="165" text-anchor="middle">H</text>
</g><text x="395" y="20" font-size="11">N↑</text></svg>`;

const ABC = (...o) => o;

export const LISTENING = [
  {
    id: 'L1', part: 1, form: 'A', difficulty: 1, title: 'Joining a leisure centre',
    context: 'A man phones a leisure centre to ask about membership.',
    speakers: { Receptionist: { accent: 'en-GB', gender: 'f' }, Daniel: { accent: 'en-AU', gender: 'm' } },
    script: [
      ['Receptionist', 'Good morning, Riverside Leisure Centre, Hannah speaking. How can I help?'],
      ['Daniel', "Hi there. I'm thinking about joining the centre, and I wanted to ask a few questions. Maybe sign up today if it all sounds good."],
      ['Receptionist', "Of course. Can I take your name first?"],
      ['Daniel', "Sure, it's Daniel Kowalski. That's K, O, W, A, L, S, K, I."],
      ['Receptionist', "Thank you, Daniel. Now, we have three types of membership. The Standard membership is thirty-two pounds a month, and that gives you the gym and the swimming pool. Premium is forty-five pounds a month and also includes all of our fitness classes. And then there's Off-Peak, which is twenty-four pounds, but you can only use the centre before four o'clock on weekdays."],
      ['Daniel', "Right. Well, I don't finish work until five, so Off-Peak won't work for me. I'd mostly use the pool, but I'm quite keen on the yoga classes too."],
      ['Receptionist', "On the Standard membership each class costs six pounds. How many would you go to?"],
      ['Daniel', "Probably two a week. So that would actually make Premium cheaper overall. Yes, I'll go for Premium."],
      ['Receptionist', "Good choice. And when would you like to start?"],
      ['Daniel', "Could I start on the fourteenth?"],
      ['Receptionist', "Of March? Yes, that's fine. There's normally a joining fee of twenty-five pounds, but this month it's been reduced to ten pounds, so you're lucky."],
      ['Daniel', "Great."],
      ['Receptionist', "Before you use the gym you'll need an induction — that's a session with a trainer who shows you how to use the equipment safely. We run them on Tuesday and Thursday evenings."],
      ['Daniel', "Tuesdays I play football, so Thursday, please."],
      ['Receptionist', "Thursday it is. Remember to bring a passport-sized photo for your membership card. Oh, and parking: the car park at the front is pay and display, but members can park for free in the car park behind the library."],
      ['Daniel', "Behind the library. Good to know. Is the pool open all day?"],
      ['Receptionist', "Mostly. It used to close on Monday evenings, but that's changed. Now it's closed for cleaning on Wednesday mornings until eleven."],
      ['Daniel', "OK. And how do I pay?"],
      ['Receptionist', "You can pay by direct debit, or by card."],
      ['Daniel', "I'd rather not set up a direct debit, to be honest. Can I just pay by card each month?"],
      ['Receptionist', "I'm afraid card payments are only for the annual membership, paid in one go."],
      ['Daniel', "Ah. In that case, direct debit, I suppose."]
    ],
    groups: [
      {
        type: 'gap', limit: 'ONE WORD AND/OR A NUMBER', instructions: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.',
        questions: [
          { id: 1, q: 'Surname: ______', answer: ['Kowalski'], explain: 'He spells it: K-O-W-A-L-S-K-I. Spelling counts.', evidence: 'K, O, W, A, L, S, K, I' },
          { id: 2, q: 'Membership type: ______', answer: ['Premium'], explain: 'Two classes a week at £6 makes Premium cheaper, so he chooses it. Off-Peak is rejected.', evidence: "Yes, I'll go for Premium" },
          { id: 3, q: 'Monthly cost: £ ______', answer: ['45', 'forty-five'], explain: 'Premium is £45 a month. £32 is Standard, £24 is Off-Peak (distractors).', evidence: 'Premium is forty-five pounds a month' },
          { id: 4, q: 'Start date: ______ March', answer: ['14', '14th', 'fourteenth'], explain: 'He asks to start on the fourteenth and the receptionist confirms March.', evidence: 'Could I start on the fourteenth?' },
          { id: 5, q: 'Joining fee this month: £ ______', answer: ['10', 'ten'], explain: '£25 is the normal fee; this month it is reduced to £10.', evidence: 'reduced to ten pounds' },
          { id: 6, q: 'Induction day: ______', answer: ['Thursday'], explain: 'He plays football on Tuesdays, so he chooses Thursday.', evidence: 'so Thursday, please' },
          { id: 7, q: 'Free parking: car park behind the ______', answer: ['library'], explain: 'The front car park is pay and display (distractor).', evidence: 'park for free in the car park behind the library' }
        ]
      },
      {
        type: 'mcq', instructions: 'Choose the correct letter, A, B or C.',
        questions: [
          { id: 8, q: 'Why does Daniel reject the Off-Peak membership?', options: ABC('He finishes work at five.', 'It does not include the pool.', 'He wants to attend classes.'), answer: 'A', explain: 'Off-Peak is only before 4pm on weekdays and he works until five. Classes affect the Standard/Premium choice, not Off-Peak.', evidence: "I don't finish work until five" },
          { id: 9, q: 'When is the pool closed?', options: ABC('Monday evenings', 'Wednesday mornings', 'Weekend afternoons'), answer: 'B', explain: 'Monday evenings was the OLD closing time — a classic distractor. Now it closes on Wednesday mornings.', evidence: "closed for cleaning on Wednesday mornings" },
          { id: 10, q: 'How will Daniel pay?', options: ABC('by card every month', 'by direct debit', 'annually in one payment'), answer: 'B', explain: 'Monthly card payment is not possible, so he reluctantly agrees to direct debit.', evidence: 'In that case, direct debit' }
        ]
      }
    ]
  },
  {
    id: 'L2', part: 2, form: 'A', difficulty: 2, title: 'Welcome talk at a wetland reserve',
    context: 'A guide gives a welcome talk to visitors at a nature reserve.',
    speakers: { Guide: { accent: 'en-GB', gender: 'm' } },
    script: [
      ['Guide', "Good morning everyone, and welcome to Westbrook Wetland Reserve. I'm Marcus, one of the rangers here. Before you head off, let me explain where everything is. If you look at the map, we're standing at the Visitor Centre, by the main entrance at the bottom — that's the south side of the reserve."],
      ['Guide', "If you turn left out of the Visitor Centre and follow the path west, the first building you'll come to, right in the bottom-left corner, is the café. It does excellent soup. Carry on north along the western edge and, about halfway up, you'll reach the picnic area. It has lovely views across the lake."],
      ['Guide', "Now, in the top-left corner there's a wooden hut — that's our education hut, which is only used by school groups, so it won't be open today. The bird hide is the one place everyone wants to visit. You'll find it at the top of the map, right in the middle, on the northern shore of the lake. The old boathouse in the top-right corner is closed to the public, I'm afraid — it isn't safe."],
      ['Guide', "For families, the pond-dipping area is on the eastern side of the reserve, halfway up. And if you need the toilets, they're in the bottom-right corner, next to the overflow car park. The small island in the middle of the lake is a protected nesting area, so please don't try to reach it."],
      ['Guide', "A few other things. People often ask when they'll see our otters. Most visitors assume early morning is best, but here they're actually most active in the late afternoon, around four o'clock, when the reserve is quieter. At midday you're very unlikely to see them."],
      ['Guide', "You may notice the eastern path is closed. You might think that's because of flooding — we did have heavy rain last week — but in fact it's closed until July because a pair of swans are nesting right next to it, and we don't want them disturbed."],
      ['Guide', "Dogs are very welcome, but they must be kept on a short lead at all times. They're not allowed inside the café, though there's a water bowl outside."],
      ['Guide', "Finally, equipment. At the Visitor Centre desk you can borrow binoculars free of charge — we just ask you to leave some form of ID — and audio guides, which are available in four languages. People often ask us for pond-dipping nets; those are handed out at the pond itself by our volunteers. We used to lend wellington boots too, but sadly too many went missing, so we've stopped doing that. And umbrellas are for sale in the shop if the weather turns. Enjoy your visit!"]
    ],
    groups: [
      {
        type: 'map', image: MAP_SVG, options: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], instructions: 'Label the map. Write the correct letter, A–H, next to each place.',
        questions: [
          { id: 11, q: 'Café', answer: 'F', explain: 'Turn left (west) from the Visitor Centre: first building, bottom-left corner.', evidence: 'right in the bottom-left corner, is the café' },
          { id: 12, q: 'Picnic area', answer: 'D', explain: 'North along the western edge, halfway up.', evidence: 'about halfway up, you\'ll reach the picnic area' },
          { id: 13, q: 'Bird hide', answer: 'B', explain: 'Top middle, on the northern shore. A (top-left) is the education hut.', evidence: 'at the top of the map, right in the middle' },
          { id: 14, q: 'Pond-dipping area', answer: 'E', explain: 'Eastern side, halfway up.', evidence: 'the pond-dipping area is on the eastern side' },
          { id: 15, q: 'Toilets', answer: 'G', explain: 'Bottom-right corner next to the overflow car park.', evidence: "they're in the bottom-right corner" }
        ]
      },
      {
        type: 'mcq', instructions: 'Choose the correct letter, A, B or C.',
        questions: [
          { id: 16, q: 'When are visitors most likely to see otters?', options: ABC('early in the morning', 'at midday', 'in the late afternoon'), answer: 'C', explain: '"Most visitors assume early morning" is what people think, not the fact.', evidence: 'most active in the late afternoon' },
          { id: 17, q: 'Why is the eastern path closed?', options: ABC('It has flooded.', 'Birds are nesting nearby.', 'The boardwalk is being repaired.'), answer: 'B', explain: 'Flooding is mentioned but rejected ("in fact…").', evidence: 'a pair of swans are nesting right next to it' },
          { id: 18, q: 'What does the guide say about dogs?', options: ABC('They must stay on a lead.', 'They are allowed in the café.', 'They must stay in the picnic area.'), answer: 'A', explain: 'Dogs are not allowed in the café.', evidence: 'must be kept on a short lead at all times' }
        ]
      },
      {
        type: 'multi', count: 2, instructions: 'Choose TWO letters, A–E.',
        options: ['binoculars', 'pond-dipping nets', 'wellington boots', 'audio guides', 'umbrellas'],
        questions: [
          { id: '19-20', q: 'Which TWO things can visitors borrow from the Visitor Centre?', answer: ['A', 'D'], marks: 2, explain: 'Nets come from the pond volunteers, boots are no longer lent, umbrellas are sold.', evidence: 'borrow binoculars free of charge' }
        ]
      }
    ]
  },
  {
    id: 'L3', part: 3, form: 'A', difficulty: 2, title: 'Research project on food waste',
    context: 'Two students, Maya and Tom, discuss their research project with their tutor, Dr Ellis.',
    speakers: { 'Dr Ellis': { accent: 'en-GB', gender: 'f' }, Maya: { accent: 'en-US', gender: 'f' }, Tom: { accent: 'en-IE', gender: 'm' } },
    script: [
      ['Dr Ellis', "So, Maya, Tom — tell me how the food waste project is going. Remind me first why you chose the university canteen."],
      ['Maya', "Well, there was that article in the student newspaper about waste, but honestly that came later. We chose it because we were both working shifts in the canteen and kept seeing full plates going straight into the bin."],
      ['Tom', "Yes, the article just confirmed what we'd already noticed."],
      ['Dr Ellis', "And your first survey?"],
      ['Tom', "We actually got over two hundred replies, which was more than we expected, and it only took people about three minutes. The trouble was the question about portion size. About half the people thought we meant the size of the plate, not the amount of food."],
      ['Dr Ellis', "That's very common. Now, your literature review. The length is fine, and I like that you've included studies from other countries — keep those. But most of your sources are over fifteen years old. There's been a lot published since 2020, so you need to update it."],
      ['Maya', "OK. We also ran a small pilot, weighing what was left on plates for one week. I assumed vegetables would top the list — everyone leaves their peas! — but in fact it was rice and pasta, by a long way."],
      ['Tom', "And lunch and dinner were almost exactly the same, which surprised me less."],
      ['Dr Ellis', "Interesting. Before you redo the survey, I'd strongly recommend talking to the canteen manager. She's free next Tuesday."],
      ['Maya', "Right, we'll do that first, then fix the survey afterwards."],
      ['Dr Ellis', "Let's go through your data sources. Sales records from the canteen?"],
      ['Tom', "The manager said we'd need written permission from the catering director before we can see those, so we've asked."],
      ['Dr Ellis', "Good. And the student questionnaire?"],
      ['Maya', "Once it's revised, that will be our main source of data."],
      ['Dr Ellis', "You also mentioned taking photos of plates."],
      ['Maya', "We thought we could crop out people's faces."],
      ['Dr Ellis', "It's still a privacy risk, and the ethics committee can take months to approve anything like that."],
      ['Tom', "Then let's just drop the photos altogether."],
      ['Dr Ellis', "What about interviews with the kitchen staff?"],
      ['Maya', "There are only five staff, so it can't be our main data, but it'll be useful background to explain how the kitchen works."],
      ['Dr Ellis', "And the government report on food waste?"],
      ['Tom', "It gives national figures, so we'll use it in the introduction, just to set the scene."]
    ],
    groups: [
      {
        type: 'mcq', instructions: 'Choose the correct letter, A, B or C.',
        questions: [
          { id: 21, q: 'Why did the students choose the canteen as their topic?', options: ABC('Their tutor suggested it.', 'They had seen a lot of uneaten food.', 'They read a newspaper article.'), answer: 'B', explain: 'The article "came later" — it is a distractor.', evidence: 'kept seeing full plates going straight into the bin' },
          { id: 22, q: 'What was the problem with their first survey?', options: ABC('Too few people replied.', 'One question was misunderstood.', 'It took too long to complete.'), answer: 'B', explain: 'They got 200+ replies (A wrong) and it took 3 minutes (C wrong).', evidence: 'half the people thought we meant the size of the plate' },
          { id: 23, q: 'The tutor says the literature review should', options: ABC('include more recent studies.', 'be made shorter.', 'focus only on the UK.'), answer: 'A', explain: 'Length is fine and international studies should stay.', evidence: 'There\'s been a lot published since 2020' },
          { id: 24, q: 'What surprised Maya in the pilot study?', options: ABC('Vegetables were the most wasted food.', 'More food was wasted at lunch.', 'Rice and pasta were wasted most.'), answer: 'C', explain: 'She ASSUMED vegetables; lunch and dinner were the same.', evidence: 'in fact it was rice and pasta' },
          { id: 25, q: 'What will the students do first?', options: ABC('meet the canteen manager', 'redesign the survey', 'present their findings'), answer: 'A', explain: 'They will fix the survey AFTER meeting the manager.', evidence: "we'll do that first, then fix the survey afterwards" }
        ]
      },
      {
        type: 'match', instructions: 'What do the students decide about each data source? Choose A–D. You may use any letter more than once.',
        options: ['use it as the main source', 'use it only for background', 'not use it', 'need permission first'],
        questions: [
          { id: 26, q: 'canteen sales records', answer: 'D', explain: 'Written permission from the catering director is needed.', evidence: 'need written permission from the catering director' },
          { id: 27, q: 'student questionnaire', answer: 'A', explain: 'The revised questionnaire is the main source.', evidence: 'that will be our main source of data' },
          { id: 28, q: 'photos of plates', answer: 'C', explain: 'Privacy and delays mean they drop it.', evidence: "let's just drop the photos altogether" },
          { id: 29, q: 'interviews with kitchen staff', answer: 'B', explain: 'Too few staff for main data; useful background.', evidence: "it'll be useful background" },
          { id: 30, q: 'government report', answer: 'B', explain: '"Set the scene" in the introduction = background.', evidence: 'just to set the scene' }
        ]
      }
    ]
  },
  {
    id: 'L4', part: 4, form: 'A', difficulty: 3, title: 'Lecture: mangrove forests',
    context: 'A lecturer gives a talk about mangrove forests.',
    speakers: { Lecturer: { accent: 'en-AU', gender: 'm' } },
    script: [
      ['Lecturer', "Today I want to look at one of the most remarkable ecosystems on the planet: mangrove forests. Mangroves are trees that grow in the zone between land and sea, in tropical and subtropical regions, where the ground is flooded by salt water twice a day."],
      ['Lecturer', "That creates two big problems for a tree: a lack of oxygen in the waterlogged mud, and a lot of salt. Let's start with oxygen. Many mangroves grow special roots that stick up out of the mud like pencils. They're called pneumatophores, and they take in oxygen directly from the air at low tide."],
      ['Lecturer', "As for salt, some species filter it out at the roots, while others actually excrete salt through their leaves. If you lick a mangrove leaf — which I don't recommend — it tastes salty."],
      ['Lecturer', "Reproduction is unusual too. Mangrove seeds germinate while they're still attached to the parent tree. When they drop, they can float, and some can survive in seawater for up to a year before they find somewhere to settle."],
      ['Lecturer', "Why do mangroves matter? Firstly, they protect coastlines. Their dense roots slow down waves and reduce the damage caused by storms. Secondly, they act as nurseries for fish: young fish shelter among the roots until they're big enough to move out to sea. Thirdly — and this is what has attracted attention recently — they store huge amounts of carbon, mostly in the soil. Some estimates suggest up to four times more per hectare than tropical rainforests."],
      ['Lecturer', "Unfortunately, mangroves have been disappearing. The biggest single cause in recent decades has been clearing land for shrimp farms. Coastal development is another factor, and pollution, particularly from plastic and agricultural run-off, damages the forests that remain."],
      ['Lecturer', "There have been many restoration projects, but a surprising number have failed. Simply planting seedlings isn't enough. Researchers now agree that the key is to restore the natural water flow, so that the tides reach the area in the right way. Where that's done, mangroves often return by themselves."]
    ],
    groups: [
      {
        type: 'gap', limit: 'ONE WORD ONLY', instructions: 'Complete the notes. Write ONE WORD ONLY for each answer.',
        questions: [
          { id: 31, q: 'Special roots (pneumatophores) take in ______ from the air.', answer: ['oxygen'], explain: 'The roots solve the oxygen problem.', evidence: 'take in oxygen directly from the air' },
          { id: 32, q: 'Some species excrete ______ through their leaves.', answer: ['salt'], explain: 'Leaves taste salty.', evidence: 'excrete salt through their leaves' },
          { id: 33, q: 'Seeds germinate while still on the parent ______.', answer: ['tree'], explain: 'They germinate before dropping.', evidence: 'still attached to the parent tree' },
          { id: 34, q: 'Seeds can survive in seawater for up to a ______.', answer: ['year'], explain: '"up to a year".', evidence: 'for up to a year' },
          { id: 35, q: 'Roots reduce damage caused by ______.', answer: ['storms', 'waves'], explain: 'Roots slow waves and reduce storm damage.', evidence: 'reduce the damage caused by storms' },
          { id: 36, q: 'Mangroves are nurseries for young ______.', answer: ['fish'], explain: 'Young fish shelter among roots.', evidence: 'they act as nurseries for fish' },
          { id: 37, q: 'They store large amounts of ______, mainly in the soil.', answer: ['carbon'], explain: 'Up to four times more than rainforests.', evidence: 'store huge amounts of carbon' },
          { id: 38, q: 'Main cause of loss: clearing land for ______ farms.', answer: ['shrimp'], explain: 'The biggest single cause.', evidence: 'clearing land for shrimp farms' },
          { id: 39, q: '______ from plastic and agriculture damages remaining forests.', answer: ['pollution'], explain: 'Pollution from plastic and run-off.', evidence: 'pollution, particularly from plastic' },
          { id: 40, q: 'Successful restoration requires restoring natural water ______.', answer: ['flow'], explain: 'Planting alone is not enough.', evidence: 'restore the natural water flow' }
        ]
      }
    ]
  },
  {
    id: 'L5', part: 1, form: 'B', difficulty: 1, title: 'Looking for a flat',
    context: 'A woman phones a letting agency about renting a flat.',
    speakers: { Agent: { accent: 'en-CA', gender: 'm' }, Priya: { accent: 'en-US', gender: 'f' } },
    script: [
      ['Agent', "Northgate Lettings, this is Ryan. How can I help you?"],
      ['Priya', "Hello, I'm looking for a one-bedroom flat to rent. A friend of mine rented through you last year and recommended you."],
      ['Agent', "That's great to hear. Do you have an area in mind?"],
      ['Priya', "I've just started a job at the hospital, so ideally somewhere near there. I don't have a car."],
      ['Agent', "Sure. And what's your budget per month?"],
      ['Priya', "No more than fourteen hundred dollars. Thirteen hundred would be better, but fourteen hundred is my absolute limit."],
      ['Agent', "OK. Anything else that's essential?"],
      ['Priya', "Yes — I have a cat, so the landlord must accept pets. That's non-negotiable."],
      ['Agent', "Understood. I have two that might suit you. The first is at 18 Birch Street. That's B-I-R-C-H. It's a ten-minute walk to the hospital and it's thirteen hundred and fifty a month. The only drawback is there's no parking, but you said you don't have a car."],
      ['Priya', "That doesn't matter at all. What's the second one?"],
      ['Agent', "The second is a little further out, on Lake Avenue, at fourteen hundred. It's bigger, and the rent includes heating, which can save you quite a bit in winter."],
      ['Priya', "Could I see both?"],
      ['Agent', "Of course. How about Saturday? I could do ten-thirty."],
      ['Priya', "Ten-thirty on Saturday is perfect. Do I need to bring anything?"],
      ['Agent', "Just some photo ID, please. We don't need references or a deposit at the viewing stage."],
      ['Priya', "OK. And if I like one, when could I move in?"],
      ['Agent', "Birch Street is free from the first of next month, but Lake Avenue isn't available until the fifteenth."],
      ['Priya', "My current lease ends mid-month, so actually the fifteenth would suit me better either way."]
    ],
    groups: [
      {
        type: 'gap', limit: 'ONE WORD AND/OR A NUMBER', instructions: 'Complete the notes. Write ONE WORD AND/OR A NUMBER for each answer.',
        questions: [
          { id: 1, q: 'Preferred area: near the ______', answer: ['hospital'], explain: 'She works at the hospital.', evidence: 'somewhere near there' },
          { id: 2, q: 'Maximum rent: $ ______ per month', answer: ['1400', '1,400', 'fourteen hundred'], explain: '$1,300 is her preference, $1,400 her limit.', evidence: 'fourteen hundred is my absolute limit' },
          { id: 3, q: 'Landlord must accept her ______', answer: ['cat', 'pet', 'pets'], explain: 'She has a cat.', evidence: 'I have a cat' },
          { id: 4, q: 'Flat 1 address: 18 ______ Street', answer: ['Birch'], explain: 'Spelled B-I-R-C-H.', evidence: 'B-I-R-C-H' },
          { id: 5, q: 'Flat 1 disadvantage: no ______', answer: ['parking'], explain: 'Not a problem for her.', evidence: "there's no parking" },
          { id: 6, q: 'Flat 2: rent includes ______', answer: ['heating'], explain: 'Lake Avenue includes heating.', evidence: 'the rent includes heating' },
          { id: 7, q: 'Viewing: Saturday at ______', answer: ['10.30', '10:30', 'ten-thirty', '10.30am', '10:30am'], explain: 'Agreed time.', evidence: 'Ten-thirty on Saturday is perfect' }
        ]
      },
      {
        type: 'mcq', instructions: 'Choose the correct letter, A, B or C.',
        questions: [
          { id: 8, q: 'How did Priya hear about the agency?', options: ABC('from a friend', 'from a website', 'from a newspaper'), answer: 'A', explain: 'A friend recommended it.', evidence: 'A friend of mine rented through you' },
          { id: 9, q: 'What must Priya bring to the viewing?', options: ABC('a reference letter', 'photo identification', 'a deposit'), answer: 'B', explain: 'References and deposit are NOT needed yet.', evidence: 'Just some photo ID' },
          { id: 10, q: 'When would Priya prefer to move in?', options: ABC('on the 1st of the month', 'on the 15th of the month', 'at the end of the month'), answer: 'B', explain: 'Her lease ends mid-month.', evidence: 'the fifteenth would suit me better' }
        ]
      }
    ]
  },
  {
    id: 'L6', part: 2, form: 'B', difficulty: 2, title: 'A new bike-sharing scheme',
    context: 'A transport officer talks on local radio about a city bike-sharing scheme.',
    speakers: { Officer: { accent: 'en-GB', gender: 'f' } },
    script: [
      ['Officer', "Thanks for having me. I'm delighted to tell listeners about CityCycle, our new bike-sharing scheme, which opens next month. We'd originally planned to launch with eight hundred bikes, but supply problems mean we're starting with five hundred. Another three hundred should arrive in the spring."],
      ['Officer', "Prices are simple. Each ride costs one pound for the first thirty minutes, then fifty pence for every extra fifteen minutes. To register, you'll need to download the CityCycle app — there are no cash or card machines at the stations, so you can't just turn up and pay."],
      ['Officer', "People have asked why we don't supply helmets. It's not about cost, and it's true the law doesn't require them, but the real reason is hygiene: shared helmets are hard to keep clean. We do strongly recommend you bring your own."],
      ['Officer', "Let me run through some of the stations. Central Station is the largest, with a hundred and twenty docking points. At the University, the bikes are kept under the library arcade, so they're sheltered from the rain — very popular with students. Riverside station is ready, but it's temporarily closed until May while flood defence work is completed nearby."],
      ['Officer', "At Market Square we're trying something new: cargo bikes, with large boxes on the front, for people doing their shopping. The Hospital station has a repair stand with tools and a pump, so you can fix a puncture yourself. And finally Old Harbour: because it's in a residential area, that station closes at midnight to reduce noise for local residents. All the other stations are open around the clock."]
    ],
    groups: [
      {
        type: 'mcq', instructions: 'Choose the correct letter, A, B or C.',
        questions: [
          { id: 11, q: 'How many bikes will the scheme start with?', options: ABC('300', '500', '800'), answer: 'B', explain: '800 was planned; 300 will arrive later.', evidence: "we're starting with five hundred" },
          { id: 12, q: 'How much does a 30-minute ride cost?', options: ABC('£1.00', '£1.50', '£0.50'), answer: 'A', explain: '50p is per extra 15 minutes.', evidence: 'one pound for the first thirty minutes' },
          { id: 13, q: 'What do users need in order to register?', options: ABC('the app', 'a bank card at the station', 'a library card'), answer: 'A', explain: 'There are no card machines at stations.', evidence: "you'll need to download the CityCycle app" },
          { id: 14, q: 'Why are helmets not provided?', options: ABC('for hygiene reasons', 'because of the cost', 'because they are not required by law'), answer: 'A', explain: 'Cost is denied; the law point is true but "the real reason is hygiene".', evidence: 'the real reason is hygiene' }
        ]
      },
      {
        type: 'match', instructions: 'Which feature does each station have? Choose SIX answers from A–G.',
        options: ['has a repair stand', 'is the largest', 'closes at midnight', 'offers cargo bikes', 'is temporarily closed', 'has sheltered parking', 'has a café'],
        questions: [
          { id: 15, q: 'Central Station', answer: 'B', explain: '120 docking points — the largest.', evidence: 'Central Station is the largest' },
          { id: 16, q: 'University', answer: 'F', explain: 'Under the library arcade = sheltered.', evidence: 'sheltered from the rain' },
          { id: 17, q: 'Riverside', answer: 'E', explain: 'Closed until May.', evidence: 'temporarily closed until May' },
          { id: 18, q: 'Market Square', answer: 'D', explain: 'Cargo bikes for shoppers.', evidence: 'cargo bikes' },
          { id: 19, q: 'Hospital', answer: 'A', explain: 'Repair stand with tools and a pump.', evidence: 'has a repair stand' },
          { id: 20, q: 'Old Harbour', answer: 'C', explain: 'Closes at midnight because of noise.', evidence: 'closes at midnight' }
        ]
      }
    ]
  },
  {
    id: 'L7', part: 3, form: 'B', difficulty: 2, title: 'Planning a presentation on island energy',
    context: 'Two students, Aisha and Liam, plan a presentation about renewable energy on small islands.',
    speakers: { Aisha: { accent: 'en-IN', gender: 'f' }, Liam: { accent: 'en-CA', gender: 'm' } },
    script: [
      ['Liam', "So, we need to pick our case study. I was tempted by the Pacific island we read about, but I couldn't find much reliable data."],
      ['Aisha', "Same with the Caribbean one. The Scottish island has years of published figures on its wind turbines and community ownership, so let's go with that."],
      ['Liam', "Agreed. Should we focus on wave power at all? It's really exciting."],
      ['Aisha', "It is, but it's still mostly experimental. Cost isn't really the issue — it's that there are hardly any working examples to talk about."],
      ['Liam', "Fair enough. How should we open the presentation? I thought maybe a short video."],
      ['Aisha', "Videos always seem to go wrong with the projector. And opening with statistics is a bit dry. Why don't we start by asking the audience a question — like, how many of them could power their home for a week?"],
      ['Liam', "I like that. And for the slides, last time ours were packed with text."],
      ['Aisha', "Yes, let's keep the words on each slide to a minimum this time. We can still use a few images, but not too many."],
      ['Liam', "My main concern is the time limit. Fifteen minutes isn't long, and we went over last time."],
      ['Aisha', "Our tutor's feedback last time was that we spoke too fast, so slowing down will make that even harder. We'll need to cut content."],
      ['Liam', "OK. Now, which benefits do we highlight? Lower bills?"],
      ['Aisha', "Actually, bills on the island haven't fallen much, because of the cost of the equipment. But the projects created new jobs — maintenance work, mainly — and the island no longer depends on fuel shipped from the mainland. That energy independence is the big story."],
      ['Liam', "What about tourism? Some articles said visitors come to see the turbines."],
      ['Aisha', "The evidence for that is weak. And we can't claim they're quiet — residents complain about the noise. So just jobs and independence."],
      ['Liam', "Right. Division of work. You're better at design, so you do the slides."],
      ['Aisha', "Fine. And I'll write the conclusion, since I wrote the introduction."],
      ['Liam', "Then I'll contact the island council to check the latest figures, and I'll go through all our references to make sure they're correct. We can both practise the timing together on Thursday."]
    ],
    groups: [
      {
        type: 'mcq', instructions: 'Choose the correct letter, A, B or C.',
        questions: [
          { id: 21, q: 'Why do they choose the Scottish island?', options: ABC('It is the most famous example.', 'More data is available.', 'Their tutor recommended it.'), answer: 'B', explain: 'The other islands lacked reliable data.', evidence: 'years of published figures' },
          { id: 22, q: 'Why don\'t they focus on wave power?', options: ABC('It is too expensive.', 'There are few working examples.', 'It produces little energy.'), answer: 'B', explain: '"Cost isn\'t really the issue".', evidence: 'hardly any working examples' },
          { id: 23, q: 'How will they open the presentation?', options: ABC('with a video', 'with statistics', 'with a question to the audience'), answer: 'C', explain: 'Video and statistics are both rejected.', evidence: 'start by asking the audience a question' },
          { id: 24, q: 'What do they agree about the slides?', options: ABC('They should contain less text.', 'They should have more images.', 'They should be designed by Liam.'), answer: 'A', explain: 'Images: "not too many"; Aisha does the slides.', evidence: 'keep the words on each slide to a minimum' },
          { id: 25, q: 'What is Liam most worried about?', options: ABC('the projector', 'the time limit', 'the questions from the audience'), answer: 'B', explain: 'They went over time last time.', evidence: 'My main concern is the time limit' },
          { id: 26, q: 'What did the tutor say about their last presentation?', options: ABC('They spoke too quickly.', 'They did not use enough data.', 'Their slides were too plain.'), answer: 'A', explain: 'Packed slides was their own observation, not the tutor\'s.', evidence: 'we spoke too fast' }
        ]
      },
      {
        type: 'multi', count: 2, instructions: 'Choose TWO letters, A–E.',
        options: ['lower electricity bills', 'new jobs', 'more tourism', 'energy independence', 'less noise'],
        questions: [{ id: '27-28', q: 'Which TWO benefits will they highlight?', answer: ['B', 'D'], marks: 2, explain: 'Bills haven\'t fallen; tourism evidence is weak; turbines are noisy.', evidence: 'So just jobs and independence' }]
      },
      {
        type: 'multi', count: 2, instructions: 'Choose TWO letters, A–E.',
        options: ['make the slides', 'contact the island council', 'write the conclusion', 'check the references', 'practise the timing alone'],
        questions: [{ id: '29-30', q: 'Which TWO tasks will Liam do?', answer: ['B', 'D'], marks: 2, explain: 'Aisha does slides and conclusion; timing practice is done together.', evidence: "I'll contact the island council" }]
      }
    ]
  },
  {
    id: 'L8', part: 4, form: 'B', difficulty: 3, title: 'Lecture: the spacing effect',
    context: 'A psychology lecturer talks about how spacing study sessions affects memory.',
    speakers: { Lecturer: { accent: 'en-US', gender: 'f' } },
    script: [
      ['Lecturer', "Good afternoon. Today's topic is one of the most reliable findings in the psychology of learning: the spacing effect. The story begins in the 1880s with Hermann Ebbinghaus, who tested his own memory by learning long lists of nonsense syllables — meaningless combinations of letters — so that previous knowledge couldn't help him."],
      ['Lecturer', "He discovered what we now call the forgetting curve. Forgetting is not steady; it's fastest at the start. Most of what we forget is lost within the first day after learning."],
      ['Lecturer', "He also found that if he reviewed the lists at increasing intervals — after one day, then three days, then a week — he remembered far more than if he spent the same total time studying in one block."],
      ['Lecturer', "This explains why cramming is so tempting. Studying intensively the night before can genuinely improve your score in a test the next morning. The problem is long-term retention: a month later, crammers remember much less than students who spaced their study."],
      ['Lecturer', "A large study with over a thousand participants learning vocabulary in a foreign language looked at the ideal gap between sessions. The answer depended on when the test would be. As a rule of thumb, the gap should be roughly ten to twenty per cent of the time remaining until the test."],
      ['Lecturer', "Spacing works even better when it's combined with self-testing — trying to recall information rather than simply rereading it. Another related technique is interleaving, which means mixing different topics in one study session rather than practising one topic at a time."],
      ['Lecturer', "Today, flashcard apps use algorithms to schedule each review just before you're likely to forget. And finally, don't forget sleep: during sleep the brain consolidates new memories, so a good night's rest is part of effective studying, not a break from it."]
    ],
    groups: [
      {
        type: 'gap', limit: 'ONE WORD ONLY', instructions: 'Complete the notes. Write ONE WORD ONLY for each answer.',
        questions: [
          { id: 31, q: 'Ebbinghaus memorised lists of nonsense ______.', answer: ['syllables'], explain: 'Meaningless letter combinations.', evidence: 'nonsense syllables' },
          { id: 32, q: 'Most forgetting happens within the first ______.', answer: ['day'], explain: '"within the first day after learning".', evidence: 'within the first day' },
          { id: 33, q: 'Reviewing at increasing ______ improved memory.', answer: ['intervals'], explain: '1 day, 3 days, a week.', evidence: 'at increasing intervals' },
          { id: 34, q: 'Cramming harms long-term ______.', answer: ['retention'], explain: 'It may help the next-day test only.', evidence: 'The problem is long-term retention' },
          { id: 35, q: 'A large study involved people learning foreign-language ______.', answer: ['vocabulary'], explain: 'Over a thousand participants.', evidence: 'learning vocabulary' },
          { id: 36, q: 'The ideal gap depends on when the ______ will be.', answer: ['test'], explain: '10–20% of the time until the test.', evidence: 'depended on when the test would be' },
          { id: 37, q: 'Spacing works best combined with self-______.', answer: ['testing'], explain: 'Recall rather than rereading.', evidence: 'combined with self-testing' },
          { id: 38, q: 'Interleaving means mixing different ______ in one session.', answer: ['topics'], explain: 'Rather than one topic at a time.', evidence: 'mixing different topics' },
          { id: 39, q: 'Flashcard apps use ______ to schedule reviews.', answer: ['algorithms'], explain: 'Reviews just before forgetting.', evidence: 'apps use algorithms' },
          { id: 40, q: 'During ______ the brain consolidates new memories.', answer: ['sleep'], explain: 'Rest is part of studying.', evidence: 'during sleep the brain consolidates' }
        ]
      }
    ]
  }
];

export const LISTENING_LESSON_MAP = { gap: 'ls-form', mcq: 'ls-mcq', map: 'ls-map', match: 'ls-match', multi: 'ls-mcq' };
