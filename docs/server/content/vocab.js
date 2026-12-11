// Vocabulary bank: word|part of speech|topic|level(ac=Academic,gen=General,both)|definition|example|synonyms|antonyms|collocations
// Chosen for natural, accurate use — not obscure words for their own sake.
const RAW = `
curriculum|noun|Education|both|the subjects included in a course of study|The school added coding to its curriculum last year.|syllabus;programme||national curriculum;broad curriculum
tuition|noun|Education|both|teaching, or the money paid for it|Tuition fees have risen sharply in recent years.|teaching;fees||tuition fees;private tuition
literacy|noun|Education|both|the ability to read and write|Adult literacy rates have improved across the region.|reading ability|illiteracy|literacy rate;digital literacy
assess|verb|Education|both|to judge the quality or level of something|Teachers assess students' progress every term.|evaluate;judge||assess progress;carefully assess
acquire|verb|Education|ac|to gain knowledge or a skill|Children acquire language remarkably quickly.|gain;obtain|lose|acquire skills;acquire knowledge
compulsory|adjective|Education|both|required by law or a rule|Education is compulsory until the age of sixteen.|mandatory;obligatory|optional;voluntary|compulsory education;compulsory subject
vocational|adjective|Education|ac|relating to skills needed for a particular job|Vocational courses prepare students for work in trades.|practical;job-related|academic|vocational training;vocational qualification
discipline|noun|Education|both|the practice of making people obey rules; also a subject area|Some argue that discipline in schools has declined.|control;order||strict discipline;self-discipline
pollution|noun|Environment|both|damage to air, water or land by harmful substances|Air pollution is a serious problem in many cities.|contamination||air pollution;reduce pollution
emission|noun|Environment|ac|gas or other substance sent into the air|Carbon emissions must fall to limit global warming.|discharge;release||carbon emissions;cut emissions
renewable|adjective|Environment|both|able to be replaced naturally|Renewable energy now supplies a third of our electricity.|sustainable|non-renewable|renewable energy;renewable resources
sustainable|adjective|Environment|ac|able to continue without harming the environment|We need more sustainable ways of producing food.|eco-friendly;viable|unsustainable|sustainable development;environmentally sustainable
deplete|verb|Environment|ac|to reduce the amount of something|Overfishing has depleted fish stocks.|exhaust;use up|replenish|deplete resources;severely depleted
habitat|noun|Environment|both|the natural home of an animal or plant|Deforestation destroys the habitats of many species.|environment;home||natural habitat;habitat loss
conservation|noun|Environment|both|protection of plants, animals and natural areas|Conservation projects have saved several species.|preservation;protection|destruction|wildlife conservation;energy conservation
biodiversity|noun|Environment|ac|the variety of plants and animals in an area|Rainforests have extremely high biodiversity.|variety of life||loss of biodiversity;protect biodiversity
dispose of|phrasal verb|Environment|both|to get rid of something|Households must dispose of batteries safely.|get rid of;discard|keep|dispose of waste;safely dispose of
innovation|noun|Technology|both|a new idea, method or invention|Innovation is essential for economic growth.|invention;novelty||technological innovation;encourage innovation
automation|noun|Technology|ac|the use of machines to do work previously done by people|Automation has replaced many factory jobs.|mechanisation||increased automation;automation of tasks
obsolete|adjective|Technology|both|no longer used because something newer exists|Fax machines are now largely obsolete.|outdated;out of date|modern;current|become obsolete;rapidly obsolete
access|noun|Technology|both|the opportunity or right to use something|Many rural areas still lack internet access.|availability;entry||gain access;internet access
device|noun|Technology|both|a piece of equipment made for a purpose|Most teenagers own at least one mobile device.|gadget;appliance||mobile device;electronic device
privacy|noun|Technology|both|the state of being free from public attention|Social media raises concerns about privacy.|confidentiality||invasion of privacy;protect privacy
reliance|noun|Technology|ac|the state of depending on something|Our reliance on smartphones is increasing.|dependence|independence|heavy reliance;reliance on technology
breakthrough|noun|Science|both|an important discovery or development|Scientists made a breakthrough in cancer research.|advance;discovery|setback|major breakthrough;scientific breakthrough
hypothesis|noun|Science|ac|an idea that has not yet been proved|The experiment was designed to test the hypothesis.|theory;assumption||test a hypothesis;support a hypothesis
evidence|noun|Science|both|facts that show something is true|There is strong evidence that exercise improves mood.|proof;data||strong evidence;provide evidence
phenomenon|noun|Science|ac|something that happens or exists, often unusual|Social media is a relatively recent phenomenon.|occurrence;event||natural phenomenon;global phenomenon
sedentary|adjective|Health|ac|involving a lot of sitting and little exercise|A sedentary lifestyle increases the risk of heart disease.|inactive|active|sedentary lifestyle;sedentary job
obesity|noun|Health|both|the condition of being very overweight|Childhood obesity has become a public health concern.|||childhood obesity;rising obesity
nutrition|noun|Health|both|the process of getting the right food for health|Good nutrition is vital in early childhood.|nourishment;diet|malnutrition|poor nutrition;nutrition labels
well-being|noun|Health|both|the state of feeling healthy and happy|Employers are paying more attention to staff well-being.|welfare;health||mental well-being;improve well-being
prevention|noun|Health|both|action to stop something from happening|Prevention is better than cure.|avoidance||disease prevention;crime prevention
chronic|adjective|Health|ac|lasting a long time (of illness)|Chronic back pain affects millions of workers.|long-term;persistent|acute|chronic illness;chronic shortage
life expectancy|noun|Health|both|how long a person is likely to live|Life expectancy has risen steadily over the past century.|lifespan||average life expectancy;increase life expectancy
employee|noun|Work|both|a person who works for a company|The firm has over two hundred employees.|worker;member of staff|employer|full-time employee;employee benefits
colleague|noun|Work|both|a person you work with|I asked a colleague to cover my shift.|co-worker||close colleague;former colleague
flexible|adjective|Work|both|able to change easily|Flexible working hours help parents.|adaptable|rigid;inflexible|flexible hours;flexible approach
redundant|adjective|Work|gen|having lost a job because it is no longer needed|Fifty staff were made redundant when the factory closed.|laid off||made redundant;redundancy payment
promotion|noun|Work|both|a move to a more important job|She received a promotion after two years.|advancement|demotion|get a promotion;job promotion
workload|noun|Work|both|the amount of work a person has|Teachers complain about their increasing workload.|||heavy workload;reduce the workload
job satisfaction|noun|Work|both|the feeling of enjoying your work|Job satisfaction matters more to some people than salary.|fulfilment||high job satisfaction;improve job satisfaction
productivity|noun|Work|ac|the rate at which work is produced|Remote working may increase productivity.|efficiency;output||boost productivity;labour productivity
commute|verb/noun|Work|both|to travel regularly between home and work|Many people commute over an hour each way.|travel||daily commute;long commute
inequality|noun|Society|ac|an unfair difference between groups|Income inequality has widened in many countries.|disparity;imbalance|equality|social inequality;reduce inequality
community|noun|Society|both|people living in one area or sharing interests|Local libraries are important for the community.|neighbourhood;society||local community;sense of community
diverse|adjective|Society|both|including many different types|London has a very diverse population.|varied;mixed|uniform|culturally diverse;diverse range
elderly|adjective|Society|both|old (polite)|Many elderly people live alone.|older;aged|young|elderly people;elderly relatives
generation|noun|Society|both|people born around the same time|The younger generation communicates mainly online.|age group||younger generation;future generations
urbanisation|noun|Urban life|ac|the movement of people from rural areas to cities|Rapid urbanisation has put pressure on housing.|||rapid urbanisation;urbanisation rate
infrastructure|noun|Urban life|ac|basic systems such as roads, power and water|Investment in infrastructure creates jobs.|facilities||transport infrastructure;invest in infrastructure
congestion|noun|Urban life|both|too much traffic in one place|Congestion charges have reduced traffic in the centre.|traffic jams||traffic congestion;ease congestion
residential|adjective|Urban life|both|containing homes rather than offices or factories|The factory was replaced by a residential area.|housing|commercial;industrial|residential area;residential street
amenities|noun|Urban life|both|useful facilities such as shops, parks and pools|The new estate lacks basic amenities.|facilities;services||local amenities;public amenities
affordable|adjective|Urban life|both|cheap enough for people to pay for|There is a shortage of affordable housing.|reasonably priced|unaffordable;expensive|affordable housing;affordable price
tourism|noun|Travel|both|the business of providing services for tourists|Tourism is the island's main source of income.|travel industry||mass tourism;sustainable tourism
destination|noun|Travel|both|the place someone is travelling to|Paris remains a popular tourist destination.|location||holiday destination;popular destination
itinerary|noun|Travel|gen|a detailed plan for a journey|Our travel agent sent us the full itinerary.|schedule;route||detailed itinerary;plan an itinerary
accommodation|noun|Travel|both|a place to live or stay|Accommodation near the beach is expensive.|lodging;housing||student accommodation;find accommodation
cuisine|noun|Travel|both|a style of cooking|The city is famous for its local cuisine.|cooking;food||local cuisine;traditional cuisine
heritage|noun|Travel|both|features of history and culture passed down|The old town is a protected heritage site.|tradition;legacy||cultural heritage;heritage site
coverage|noun|Media|both|the reporting of news on a subject|The election received wide media coverage.|reporting||media coverage;news coverage
biased|adjective|Media|both|unfairly favouring one side|Some newspapers are clearly biased.|one-sided;partial|impartial;objective|politically biased;biased reporting
influence|verb/noun|Media|both|to have an effect on someone or something|Advertising influences what children want.|affect;shape||strong influence;negative influence
misleading|adjective|Media|both|giving a wrong idea|The advert's claims were misleading.|deceptive|accurate|misleading information;highly misleading
deterrent|noun|Crime & law|ac|something that discourages an action|Heavy fines act as a deterrent to speeding.|disincentive|incentive|effective deterrent;act as a deterrent
rehabilitation|noun|Crime & law|ac|helping someone return to normal life|Prisons should focus on rehabilitation, not just punishment.|reform||rehabilitation programmes;offender rehabilitation
offender|noun|Crime & law|both|a person who has committed a crime|Young offenders may be given community service.|criminal;lawbreaker||young offender;repeat offender
enforce|verb|Crime & law|ac|to make sure a law is obeyed|The police enforce speed limits strictly here.|impose;apply||enforce the law;strictly enforce
legislation|noun|Crime & law|ac|laws made by a government|New legislation bans smoking in cars with children.|laws||introduce legislation;environmental legislation
revenue|noun|Economy|ac|money earned by a company or government|Tourism generates significant revenue.|income;earnings|expenditure|tax revenue;generate revenue
subsidy|noun|Economy|ac|money paid by government to reduce costs|Farmers receive subsidies to grow certain crops.|grant;funding||government subsidy;provide subsidies
consumer|noun|Economy|both|a person who buys goods or services|Consumers are increasingly shopping online.|customer;buyer|producer|consumer demand;consumer goods
expenditure|noun|Economy|ac|the amount of money spent|Public expenditure on health has doubled.|spending;outlay|income|public expenditure;household expenditure
fluctuate|verb|Describing data|ac|to rise and fall irregularly|Prices fluctuated throughout the year.|vary;go up and down|stabilise|fluctuate wildly;fluctuate around
plateau|verb/noun|Describing data|ac|to stay at the same level after rising|Sales plateaued at around 500 units.|level off;stabilise||reach a plateau;plateau at
surge|noun/verb|Describing data|ac|a sudden large increase|There was a surge in demand during the summer.|rise sharply;soar|plunge|sudden surge;surge in demand
decline|verb/noun|Describing data|ac|to become smaller or fewer|The number of smokers declined steadily.|decrease;fall|increase;rise|steady decline;sharp decline
proportion|noun|Describing data|ac|a part of a whole, compared with the whole|A large proportion of students live at home.|percentage;share||high proportion;proportion of
respectively|adverb|Describing data|ac|in the order already mentioned|Sales in Spain and Italy were 20% and 15% respectively.|||
approximately|adverb|Describing data|ac|close to an exact number|Approximately 60% of households own a car.|roughly;around|exactly|approximately half
peak|verb/noun|Describing data|ac|to reach the highest point|Visitor numbers peaked in August.|top out;reach a high|trough|reach a peak;peak at
marginally|adverb|Describing data|ac|very slightly|Exports fell marginally in 2020.|slightly|significantly|marginally higher;rise marginally
overtake|verb|Describing data|ac|to become greater than something else|Wind power overtook coal in 2022.|surpass;exceed|fall behind|overtake rivals
consequently|adverb|Linking|ac|as a result|The roads were flooded; consequently, schools closed.|therefore;as a result||
nevertheless|adverb|Linking|ac|despite what has just been said|The plan is expensive. Nevertheless, it is necessary.|however;even so||
whereas|conjunction|Linking|ac|used to compare two different facts|Cities are noisy, whereas villages are peaceful.|while||
furthermore|adverb|Linking|ac|in addition|The scheme is cheap. Furthermore, it is popular.|moreover;in addition||
undeniable|adjective|Opinion|ac|certainly true|It is undeniable that technology has changed education.|indisputable|questionable|undeniable fact;undeniable benefits
justify|verb|Opinion|ac|to give a good reason for something|It is hard to justify spending so much on weapons.|defend;explain||justify a decision;difficult to justify
drawback|noun|Opinion|both|a disadvantage|The main drawback of city life is the cost.|disadvantage;downside|advantage;benefit|main drawback;serious drawback
beneficial|adjective|Opinion|both|having a good effect|Regular exercise is beneficial for mental health.|advantageous;helpful|harmful|mutually beneficial;highly beneficial
detrimental|adjective|Opinion|ac|causing harm|Lack of sleep is detrimental to learning.|harmful;damaging|beneficial|detrimental effect;detrimental to
crucial|adjective|Opinion|both|extremely important|Early diagnosis is crucial for treatment.|vital;essential|unimportant|crucial role;absolutely crucial
tackle|verb|Opinion|both|to deal with a difficult problem|The government must tackle unemployment.|address;deal with|ignore|tackle a problem;tackle climate change
enquire|verb|Letters|gen|to ask for information formally|I am writing to enquire about your evening courses.|ask;inquire||enquire about;enquire whether
refund|noun/verb|Letters|gen|money returned to a customer|I would like a full refund.|reimbursement||full refund;request a refund
inconvenience|noun|Letters|gen|trouble or difficulty|I apologise for any inconvenience caused.|trouble;bother|convenience|cause inconvenience;great inconvenience
appreciate|verb|Letters|gen|to be grateful for something|I would appreciate a reply at your earliest convenience.|be grateful for;value||greatly appreciate;really appreciate
arrange|verb|Letters|gen|to plan or organise|Could you arrange for the item to be collected?|organise;set up||arrange a meeting;arrange for
reference|noun|Letters|gen|a letter about someone's character or ability; also an order number|Please quote your reference number in all correspondence.|recommendation||reference number;job reference
complaint|noun|Letters|gen|a statement that something is wrong|I wish to make a complaint about the service.|grievance||make a complaint;formal complaint
neighbourhood|noun|Daily life|gen|the area around where you live|It's a quiet, friendly neighbourhood.|area;district||local neighbourhood;residential neighbourhood
household|noun|Daily life|both|the people living together in one home|The average household spends 15% on food.|family;home||household chores;household income
routine|noun|Daily life|both|the usual order in which you do things|Exercise is part of my daily routine.|habit;schedule||daily routine;morning routine
leisure|noun|Daily life|both|free time|People have more leisure time than in the past.|free time;recreation|work|leisure activities;leisure time
hectic|adjective|Daily life|both|very busy|I've had a hectic week at work.|busy;frantic|calm;quiet|hectic schedule;hectic lifestyle
budget|noun/verb|Daily life|both|a plan for spending money|We need to stick to a strict budget.|financial plan||tight budget;on a budget
`;

export const VOCAB = RAW.trim().split('\n').map(line => {
  const [word, pos, topic, level, definition, example, syn, ant, col] = line.split('|');
  const sp = s => (s || '').split(';').map(x => x.trim()).filter(Boolean);
  return { word, pos, topic, level, definition, example, synonyms: sp(syn), antonyms: sp(ant), collocations: sp(col) };
});
export const VOCAB_INDEX = Object.fromEntries(VOCAB.map(v => [v.word.toLowerCase(), v]));
