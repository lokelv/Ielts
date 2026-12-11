// ORIGINAL speaking questions in the style of the three-part test.
export const PART1 = [
  { topic: 'Home', questions: ['Do you live in a house or an apartment?', 'What do you like most about your home?', 'Is there anything you would like to change about it?', 'Do you think you will live there for a long time?'] },
  { topic: 'Work or studies', questions: ['Do you work or are you a student?', 'Why did you choose that job or subject?', 'What do you find most difficult about it?', 'What would you like to do in the future?'] },
  { topic: 'Hometown', questions: ['Where is your hometown?', 'What is it known for?', 'How has it changed in recent years?', 'Would you recommend it to visitors?'] },
  { topic: 'Weather', questions: ['What kind of weather do you like best?', 'Does the weather affect your mood?', 'What do you usually do on rainy days?', 'Has the weather in your country changed recently?'] },
  { topic: 'Reading', questions: ['Do you enjoy reading?', 'What kinds of things do you read?', 'Do you prefer paper books or e-books?', 'Did you read a lot as a child?'] },
  { topic: 'Food', questions: ['What is your favourite food?', 'Do you often cook at home?', 'Is there any food you did not like as a child but enjoy now?', 'How important is it for families to eat together?'] },
  { topic: 'Technology', questions: ['How often do you use your phone?', 'What apps do you use most?', 'Is there any technology you could not live without?', 'Do you think people spend too much time online?'] },
  { topic: 'Music', questions: ['What kind of music do you like?', 'When do you usually listen to music?', 'Have you ever learned to play an instrument?', 'Is music important in your culture?'] },
  { topic: 'Sport', questions: ['Do you play any sports?', 'What sports are popular in your country?', 'Did you do much sport at school?', 'Do you prefer watching or playing sport?'] },
  { topic: 'Friends', questions: ['How often do you see your friends?', 'What do you usually do together?', 'Is it easy to make new friends where you live?', 'Do you prefer having a few close friends or many friends?'] }
];

export const CUE_CARDS = [
  { id: 'S2-1', topic: 'A skill you learned', card: 'Describe a skill you learned that you are proud of.', points: ['what the skill is', 'when and how you learned it', 'how difficult it was', 'and explain why you are proud of it'],
    part3: ['What skills do young people need to succeed in today\'s world?', 'Is it better to learn a skill from a teacher or by yourself?', 'Why do some adults stop learning new skills?', 'How might the skills people need change in the future?'] },
  { id: 'S2-2', topic: 'A memorable journey', card: 'Describe a journey you remember well.', points: ['where you went', 'how you travelled', 'who you were with', 'and explain why you remember it'],
    part3: ['Why do people enjoy travelling?', 'How has travel changed in the last fifty years?', 'Do you think tourism has a negative effect on some places?', 'Should governments encourage people to holiday in their own country?'] },
  { id: 'S2-3', topic: 'A helpful person', card: 'Describe a person who has helped you in an important way.', points: ['who this person is', 'how you know them', 'what they did to help you', 'and explain how you felt about it'],
    part3: ['Why do some people enjoy helping others?', 'Should schools teach children to help their community?', 'Are people less helpful in big cities than in small towns?', 'What role should volunteers play in society?'] },
  { id: 'S2-4', topic: 'A place to relax', card: 'Describe a place where you like to relax.', points: ['where it is', 'how often you go there', 'what you do there', 'and explain why it helps you relax'],
    part3: ['Why do people find it hard to relax nowadays?', 'Should employers do more to reduce stress at work?', 'Do people in cities need more green spaces?', 'Is it important for children to have free time without activities?'] },
  { id: 'S2-5', topic: 'A useful object', card: 'Describe an object you use every day that is important to you.', points: ['what it is', 'when you got it', 'how you use it', 'and explain why it is important to you'],
    part3: ['Why do people buy things they do not need?', 'Are products made to last as long as they used to?', 'How does advertising influence what people buy?', 'Should people repair things rather than replace them?'] },
  { id: 'S2-6', topic: 'A difficult decision', card: 'Describe a difficult decision you had to make.', points: ['what the decision was', 'when you made it', 'what options you had', 'and explain why it was difficult'],
    part3: ['Do young people today have more choices than their parents did?', 'Should parents make important decisions for their children?', 'Why do some people find it hard to make decisions?', 'Is it better to make decisions quickly or slowly?'] },
  { id: 'S2-7', topic: 'A book or film', card: 'Describe a book or film that made you think.', points: ['what it was', 'when you read or watched it', 'what it was about', 'and explain why it made you think'],
    part3: ['Do films influence how people behave?', 'Why do some people prefer books to films?', 'Should the government fund the arts?', 'How has the way people watch films changed?'] },
  { id: 'S2-8', topic: 'An event you enjoyed', card: 'Describe a celebration or event you enjoyed.', points: ['what the event was', 'where and when it took place', 'who was there', 'and explain why you enjoyed it'],
    part3: ['Why are traditional celebrations important?', 'Are celebrations becoming too commercial?', 'How do celebrations differ between generations?', 'Should public holidays be based on religious or national events?'] },
  { id: 'S2-9', topic: 'A goal for the future', card: 'Describe a goal you would like to achieve in the future.', points: ['what the goal is', 'when you hope to achieve it', 'what you need to do to achieve it', 'and explain why it is important to you'],
    part3: ['Is it important to set goals in life?', 'Why do some people fail to achieve their goals?', 'Should schools help students plan their careers?', 'Do people today have more pressure to succeed?'] },
  { id: 'S2-10', topic: 'A change in your area', card: 'Describe a change that has happened in your local area.', points: ['what the change was', 'when it happened', 'how it affected people', 'and explain whether you think it was positive'],
    part3: ['Who should decide how towns and cities develop?', 'Why do some people resist change?', 'How can cities balance development and protecting history?', 'What will cities be like in fifty years?'] }
];

export const EXAMINER = {
  intro: "Good morning. My name is Alex and I'll be your examiner today. This is a practice speaking test. Can you tell me your full name, please?",
  part1Intro: "Thank you. In this first part, I'd like to ask you some questions about yourself.",
  part2Intro: "Now I'm going to give you a topic, and I'd like you to talk about it for one to two minutes. Before you talk, you'll have one minute to think about what you're going to say. You can make some notes if you wish.",
  part2Start: 'All right? Remember, you have one to two minutes for this. Please start speaking now.',
  part2End: 'Thank you.',
  part3Intro: "We've been talking about a topic, and I'd like to discuss with you one or two more general questions related to this.",
  close: 'Thank you. That is the end of the speaking test.'
};
