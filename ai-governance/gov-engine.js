/* SymVaya AI Governance Gap Assessment: questions, scoring and the law-by-country rules.
   One file, used by the assessment page (in the browser) and by the server function, so the
   on-screen report, the emailed copy and the stored record always agree.
   Laws and dates were checked in December 2026. Update LAWS when a rule changes, then bump V. */

export const V = 1;

export const LEVELS = ['Ad hoc', 'Defined', 'Managed', 'Automated'];

export const AREAS = [
  { id: 'INV', name: 'AI inventory and discovery', short: 'Inventory',
    why: 'Every other control depends on knowing what AI you run, including AI built into vendor software and AI staff use without approval.',
    capability: 'An AI registry with shadow-AI discovery and an agent registry', service: 'Build the inventory, assign owners and retire unapproved tools' },
  { id: 'CLS', name: 'Risk classification and applicable laws', short: 'Classification',
    why: 'Obligations depend on each system’s risk level and on the countries where it is used. Without this, you cannot tell which rules you must meet.',
    capability: 'A regulatory library mapped to each system, with a risk-tiering workflow', service: 'Risk-tier method and a law-by-country map for every system' },
  { id: 'POL', name: 'Policy and accountability', short: 'Policy',
    why: 'Regulators expect a leadership-approved AI policy, named owners, approval gates and trained staff.',
    capability: 'Governance workflows with approval gates and policy attestation', service: 'Board AI policy, owner roles and approval gates by risk tier' },
  { id: 'IMP', name: 'Impact and risk assessment', short: 'Impact',
    why: 'High-risk AI needs a documented assessment of its effect on people before launch, and again when it changes.',
    capability: 'Impact-assessment templates aligned to ISO/IEC 42005, with a risk and control library', service: 'Assessment templates, reviewer training and a first set of completed assessments' },
  { id: 'TST', name: 'Testing and validation', short: 'Testing',
    why: 'Bias, accuracy and misuse testing is how you show an AI system is fit for purpose, and several laws require it for hiring and other decisions about people.',
    capability: 'Testing and evaluation tools, with results linked to each system', service: 'A testing programme using specialist tools, scaled to risk' },
  { id: 'RUN', name: 'Agents and runtime controls', short: 'Runtime',
    why: 'Once AI is live, you must see what it does, limit what agents can do, let people intervene and tell users when they deal with AI.',
    capability: 'Runtime monitoring and guardrails for agents', service: 'Agent risk tiers, permission limits and monitoring set-up' },
  { id: 'VEN', name: 'Vendor and third-party AI', short: 'Vendors',
    why: 'Most enterprise AI arrives through suppliers. You remain accountable for it, so it needs the same checks as AI you build.',
    capability: 'A vendor portal that collects supplier evidence against your AI policies', service: 'Supplier due diligence and standard AI contract clauses' },
  { id: 'EVD', name: 'Incidents, evidence and reporting', short: 'Evidence',
    why: 'Regulators and auditors ask for proof, often at short notice, and several laws set deadlines for reporting AI incidents.',
    capability: 'An audit trail, evidence packs and board reporting', service: 'Incident procedure, evidence packs and quarterly board reporting' }
];

/* 32 questions, four per area. Options run from level 1 (ad hoc) to level 4 (automated). */
export const QUESTIONS = [
  { id: 'INV1', a: 'INV', q: 'Do you keep a register of the AI systems in use?', o: ['No register', 'Partial lists, kept by some teams', 'A central register of most AI, with named owners', 'A complete register, updated automatically from discovery tools'] },
  { id: 'INV2', a: 'INV', q: 'Does it include AI bought from suppliers or built into software you use, such as copilots?', o: ['No', 'Major purchases only', 'Most supplier and built-in AI', 'All of it, found through procurement and software checks'] },
  { id: 'INV3', a: 'INV', q: 'How do you find AI that staff use without approval?', o: ['We don’t', 'Occasional surveys', 'Scheduled network or procurement checks', 'Continuous discovery, with alerts'] },
  { id: 'INV4', a: 'INV', q: 'Are AI agents recorded, with the tools and data they can reach?', o: ['Not recorded', 'Some, informally', 'Recorded for each agent', 'Recorded with permissions and dependencies, kept current'] },

  { id: 'CLS1', a: 'CLS', q: 'Is every AI system given a risk level?', o: ['No', 'Some, case by case', 'Yes, using a defined method', 'Yes, and reviewed when the system or the law changes'] },
  { id: 'CLS2', a: 'CLS', q: 'Do you know which AI laws apply to each system in each country where it is used?', o: ['No', 'Legal is asked for some systems', 'A mapping for major systems', 'A maintained mapping for all systems, updated as laws change'] },
  { id: 'CLS3', a: 'CLS', q: 'Are prohibited uses, such as social scoring or emotion recognition at work, screened out?', o: ['No', 'Informally', 'A checklist before approval', 'Checked at intake for every system, with records'] },
  { id: 'CLS4', a: 'CLS', q: 'For each system, do you know whether you are its provider or its deployer under laws such as the EU AI Act?', o: ['Not considered', 'For some systems', 'Recorded for major systems', 'Recorded for all, and rechecked when a system is changed'] },

  { id: 'POL1', a: 'POL', q: 'Is there an AI policy approved by the board or leadership?', o: ['No', 'Draft or informal guidelines only', 'An approved policy', 'Approved, reviewed yearly and reported to the board'] },
  { id: 'POL2', a: 'POL', q: 'Does each AI system have a named business owner who is accountable for it?', o: ['No', 'Some systems', 'Most systems', 'All systems, with duties written down'] },
  { id: 'POL3', a: 'POL', q: 'Who approves higher-risk AI before it goes live?', o: ['No one in particular', 'Ad hoc reviews', 'A standing committee', 'A committee with risk-based gates and recorded decisions'] },
  { id: 'POL4', a: 'POL', q: 'Are staff trained in safe and responsible use of AI?', o: ['No', 'Optional material', 'Required for teams that build or buy AI', 'Required for all staff, tracked and refreshed'] },

  { id: 'IMP1', a: 'IMP', q: 'Are impact assessments done before an AI system goes live?', o: ['No', 'For some, informally', 'Required for high-risk systems', 'Required for all, scaled to risk, with sign-off'] },
  { id: 'IMP2', a: 'IMP', q: 'Do assessments follow a recognised standard, such as ISO/IEC 42005 or the NIST AI RMF?', o: ['No standard', 'Our own template', 'Aligned to a recognised standard', 'Aligned to a standard and independently checked'] },
  { id: 'IMP3', a: 'IMP', q: 'Do assessments consider the people affected: fairness, their rights and how they can challenge a decision?', o: ['No', 'Sometimes', 'Yes, for high-risk systems', 'Yes, and affected groups are consulted where needed'] },
  { id: 'IMP4', a: 'IMP', q: 'Are assessments repeated when a system changes?', o: ['Never', 'When problems arise', 'On major changes', 'On a schedule and on every material change'] },

  { id: 'TST1', a: 'TST', q: 'Is AI tested for bias before launch?', o: ['No', 'Rarely', 'For high-risk systems', 'For all systems, scaled to risk'] },
  { id: 'TST2', a: 'TST', q: 'Is accuracy tested against an agreed standard?', o: ['A convincing demo is enough', 'Some testing, with no agreed standard', 'Tested on new data against an agreed standard', 'Automated tests on every change'] },
  { id: 'TST3', a: 'TST', q: 'Is generative AI tested for harmful output, data leaks and prompt attacks?', o: ['No', 'Ad hoc', 'Before launch, for tools used outside the company', 'Routine red-teaming, with records'] },
  { id: 'TST4', a: 'TST', q: 'Are test results kept as evidence?', o: ['No', 'Some', 'Yes, in project files', 'Yes, in a central record linked to each system'] },

  { id: 'RUN1', a: 'RUN', q: 'Are AI systems monitored after launch?', o: ['No', 'Only when users complain', 'Dashboards for major systems', 'Alerts with named owners for every system'] },
  { id: 'RUN2', a: 'RUN', q: 'Are AI agents limited in what they can spend, access or change?', o: ['No limits, or no agents yet', 'Informal limits', 'Defined limits for each agent', 'Limits enforced in the systems and logged'] },
  { id: 'RUN3', a: 'RUN', q: 'Can a person review or stop AI decisions that affect people?', o: ['No', 'In some cases', 'Yes, for high-risk systems', 'Yes, designed in and tested'] },
  { id: 'RUN4', a: 'RUN', q: 'Are people told when they deal with AI or see AI-generated content?', o: ['No', 'Sometimes', 'Yes, for customer-facing AI', 'Yes, everywhere, with labels where the law requires them'] },

  { id: 'VEN1', a: 'VEN', q: 'Are AI suppliers assessed before purchase?', o: ['No', 'Standard IT checks only', 'AI-specific questions for major suppliers', 'AI-specific checks for all suppliers, scaled to risk'] },
  { id: 'VEN2', a: 'VEN', q: 'Do contracts cover AI: data use, model changes, audit rights and liability?', o: ['No', 'Some clauses, case by case', 'Standard AI clauses', 'Standard clauses, enforced and reviewed'] },
  { id: 'VEN3', a: 'VEN', q: 'Do you find out when a supplier adds AI to a product you already use?', o: ['No', 'By chance', 'Suppliers must tell us', 'Suppliers must tell us, and we check periodically'] },
  { id: 'VEN4', a: 'VEN', q: 'Is supplier AI monitored after it goes live?', o: ['No', 'Only when issues arise', 'Periodic reviews for key suppliers', 'Ongoing, with evidence from suppliers'] },

  { id: 'EVD1', a: 'EVD', q: 'Is there a process for reporting and handling AI incidents?', o: ['No', 'Only the general IT incident process', 'An AI-specific process', 'An AI-specific process, tested, with regulator deadlines built in'] },
  { id: 'EVD2', a: 'EVD', q: 'Could you give a regulator full documentation on a high-risk AI system within two weeks?', o: ['No', 'Only with major effort', 'Yes, for most systems', 'Yes, on demand'] },
  { id: 'EVD3', a: 'EVD', q: 'Are AI decisions, approvals and changes logged in an audit trail?', o: ['No', 'Partly', 'Yes, for high-risk systems', 'Yes, for all systems, tamper-evident'] },
  { id: 'EVD4', a: 'EVD', q: 'Is AI governance reported to the board or risk committee?', o: ['No', 'Occasionally', 'Once a year', 'Every quarter, with metrics'] }
];

/* ---------- context: where AI is used and what it does ---------- */
export const COUNTRIES = [
  { id: 'IN', name: 'India' }, { id: 'EU', name: 'European Union' }, { id: 'US', name: 'United States' },
  { id: 'AE', name: 'United Arab Emirates' }, { id: 'SA', name: 'Saudi Arabia' }, { id: 'SG', name: 'Singapore' },
  { id: 'KR', name: 'South Korea' }, { id: 'VN', name: 'Vietnam' }, { id: 'CN', name: 'China' }
];
export const US_STATES = [
  { id: 'NYC', name: 'New York City' }, { id: 'IL', name: 'Illinois' }, { id: 'CO', name: 'Colorado' },
  { id: 'CA', name: 'California' }, { id: 'TX', name: 'Texas' }, { id: 'OTHER', name: 'Other states' }
];
export const INDUSTRIES = [
  { id: 'bfsi', name: 'Banking, financial services and insurance' }, { id: 'health', name: 'Healthcare and life sciences' },
  { id: 'public', name: 'Public sector' }, { id: 'tech', name: 'Technology, IT services and telecom' },
  { id: 'retail', name: 'Retail and consumer' }, { id: 'mfg', name: 'Manufacturing' }, { id: 'energy', name: 'Energy and utilities' },
  { id: 'edu', name: 'Education' }, { id: 'prof', name: 'Professional services' }, { id: 'travel', name: 'Travel, logistics and hospitality' },
  { id: 'other', name: 'Other' }
];
export const DECISIONS = [
  { id: 'hiring', name: 'Hiring, promotion or other employment decisions' }, { id: 'credit', name: 'Lending or credit' },
  { id: 'insurance', name: 'Insurance pricing or claims' }, { id: 'health', name: 'Healthcare or medical decisions' },
  { id: 'education', name: 'Education, admissions or exams' }, { id: 'services', name: 'Access to essential services or benefits' }
];
export const USES = [
  { id: 'chat', name: 'Chatbots or assistants that talk to customers or the public' },
  { id: 'content', name: 'AI-generated text, images, audio or video used outside the company' },
  { id: 'agents', name: 'AI agents that take actions on their own, such as sending, paying or updating records' },
  { id: 'vendor', name: 'AI bought from suppliers, or built into software you use' },
  { id: 'personal', name: 'AI that uses personal data about customers or staff' }
];
export const COUNTS = ['1–5', '6–20', '21–50', 'More than 50', 'Don’t know'];
export const ROLES = ['Board member', 'CEO or managing director', 'CIO, CTO or CDO', 'Chief risk or compliance officer', 'General counsel or legal', 'CISO or security', 'Data protection or privacy', 'Head of AI or data science', 'Internal audit', 'Business leader', 'Other'];
export const SIZES = ['Under 200 employees', '200–1,000 employees', '1,001–5,000 employees', '5,001–20,000 employees', 'More than 20,000 employees'];

/* ---------- laws: when each applies, what it needs, and which areas it draws on ----------
   binding: true for law in force or with a fixed start date; false for guidance, frameworks and drafts. */
const has = (arr, v) => Array.isArray(arr) && arr.includes(v);
const anyDecision = (c) => Array.isArray(c.decisions) && c.decisions.length > 0;
const anyOf = (arr, list) => Array.isArray(arr) && list.some(x => arr.includes(x));
export const LAWS = [
  { id: 'in_dpdp', c: 'IN', name: 'Digital Personal Data Protection Act and Rules', status: 'Phased in; full compliance by May 2027', binding: true, when: c => has(c.uses, 'personal'),
    needs: 'A lawful basis, notice and consent records for personal data that AI uses',
    refs: [['INV1', 'Knowing where personal data is used by AI'], ['CLS2', 'Lawful basis and purpose for each use'], ['VEN1', 'Checks on processors'], ['VEN2', 'Contracts with processors'], ['EVD1', 'Personal data breach reporting'], ['EVD3', 'Records of processing decisions']] },
  { id: 'in_meity', c: 'IN', name: 'India AI Governance Guidelines (MeitY)', status: 'Issued Nov 2025; principle-based', binding: false, when: c => true,
    needs: 'Accountability, transparency and a way for people to raise grievances about AI you deploy',
    refs: [['POL1', 'Accountability through an organisational AI policy'], ['POL2', 'Clear ownership of each system'], ['RUN3', 'Grievance redress and human review'], ['RUN4', 'Transparency to people affected'], ['EVD1', 'Reporting AI incidents']] },
  { id: 'in_rbi', c: 'IN', name: 'RBI FREE-AI framework', status: 'Released Aug 2025; advisory for regulated entities', binding: false, when: c => c.industry === 'bfsi',
    needs: 'A board-approved AI policy, AI in model-risk management, audits and incident reporting',
    refs: [['POL1', 'Board-approved AI policy'], ['POL3', 'Governance structure for AI approvals'], ['INV1', 'AI inventory'], ['IMP1', 'AI in model risk management'], ['TST1', 'Fairness and bias testing'], ['TST2', 'Model validation'], ['RUN1', 'Ongoing monitoring'], ['RUN4', 'Disclosure to customers'], ['VEN1', 'Third-party and outsourcing risk'], ['EVD1', 'AI incident reporting'], ['EVD3', 'Audit of AI systems']] },

  { id: 'eu_base', c: 'EU', name: 'EU AI Act: prohibited practices and AI literacy', status: 'In force since Feb 2025', binding: true, when: c => true,
    needs: 'Screen out prohibited uses and train staff who use AI',
    refs: [['CLS3', 'Art. 5 prohibited practices'], ['POL4', 'Art. 4 AI literacy'], ['INV1', 'Knowing which systems are in scope']] },
  { id: 'eu_transp', c: 'EU', name: 'EU AI Act: transparency duties', status: 'From 2 Aug 2026; some labelling duties later', binding: true, due: '2026-08-02', when: c => anyOf(c.uses, ['chat', 'content']),
    needs: 'Tell people when they deal with AI and label AI-generated content',
    refs: [['RUN4', 'Art. 50 disclosure and labelling'], ['INV1', 'Knowing which systems interact with people']] },
  { id: 'eu_high', c: 'EU', name: 'EU AI Act: high-risk systems', status: 'From 2 Dec 2027', binding: true, due: '2027-12-02', when: c => anyOf(c.decisions, ['hiring', 'credit', 'insurance', 'education', 'services']),
    needs: 'Risk management, documentation, human oversight, logging, incident reporting and, for many deployers, a fundamental-rights impact assessment',
    refs: [['CLS1', 'Art. 6 classification as high-risk'], ['CLS4', 'Art. 25 provider or deployer role'], ['IMP1', 'Art. 9 risk management'], ['IMP3', 'Art. 27 fundamental-rights impact assessment'], ['TST1', 'Art. 10 data governance and bias'], ['TST2', 'Art. 15 accuracy and robustness'], ['TST4', 'Art. 11 technical documentation'], ['POL3', 'Art. 17 quality management'], ['RUN1', 'Art. 26 deployer monitoring'], ['RUN3', 'Art. 14 human oversight'], ['RUN4', 'Art. 26 informing people affected'], ['EVD1', 'Art. 73 serious incident reporting'], ['EVD2', 'Art. 21 cooperation with authorities'], ['EVD3', 'Art. 12 record-keeping']] },
  { id: 'eu_prod', c: 'EU', name: 'EU AI Act: AI in regulated products such as medical devices', status: 'From 2 Aug 2028', binding: true, due: '2028-08-02', when: c => has(c.decisions, 'health'),
    needs: 'Conformity assessment and technical documentation as part of product rules',
    refs: [['IMP1', 'Art. 9 risk management'], ['TST2', 'Art. 15 accuracy and robustness'], ['TST4', 'Art. 11 technical documentation'], ['EVD1', 'Art. 73 serious incident reporting']] },

  { id: 'us_nyc', c: 'US', name: 'New York City Local Law 144', status: 'In force since July 2023', binding: true, when: c => has(c.states, 'NYC') && has(c.decisions, 'hiring'),
    needs: 'An annual independent bias audit of hiring tools, a published summary and notice to candidates',
    refs: [['TST1', 'Annual independent bias audit'], ['TST4', 'Published summary of audit results'], ['RUN4', 'Notice to candidates'], ['VEN1', 'Supplier data needed for the audit']] },
  { id: 'us_il', c: 'US', name: 'Illinois HB 3773', status: 'In force since 1 Jan 2026', binding: true, when: c => has(c.states, 'IL') && has(c.decisions, 'hiring'),
    needs: 'Notice when AI is used in employment decisions, and no discriminatory effect',
    refs: [['INV1', 'Knowing where AI is used in HR decisions'], ['RUN4', 'Notice to applicants and employees'], ['TST1', 'Checking for discriminatory effect']] },
  { id: 'us_co', c: 'US', name: 'Colorado ADMT Act (SB 26-189)', status: 'From 1 Jan 2027', binding: true, due: '2027-01-01', when: c => has(c.states, 'CO') && anyDecision(c),
    needs: 'Disclosures and records for automated decisions about people in covered areas',
    refs: [['INV1', 'Knowing which automated decisions are covered'], ['CLS1', 'Identifying consequential decisions'], ['RUN4', 'Disclosure to consumers'], ['EVD3', 'Records of automated decisions']] },
  { id: 'us_ca', c: 'US', name: 'California CCPA rules on automated decision-making', status: 'From 1 Jan 2027', binding: true, due: '2027-01-01', when: c => has(c.states, 'CA') && anyDecision(c),
    needs: 'Risk assessments, notice before use and opt-out handling for significant automated decisions',
    refs: [['IMP1', 'Risk assessment before use'], ['IMP3', 'Assessing impact on consumers'], ['RUN4', 'Notice before use'], ['RUN3', 'Opt-out and human review handling']] },
  { id: 'us_tx', c: 'US', name: 'Texas Responsible AI Governance Act', status: 'In force since 1 Jan 2026', binding: true, when: c => has(c.states, 'TX'),
    needs: 'Screen out prohibited uses and disclose AI use where the act requires it',
    refs: [['CLS3', 'Prohibited uses'], ['RUN4', 'Disclosure where required'], ['IMP2', 'Following a recognised framework such as the NIST AI RMF']] },

  { id: 'ae_auth', c: 'AE', name: 'Federal Artificial Intelligence and Data Authority', status: 'Created June 2026', binding: false, when: c => true,
    needs: 'A single federal regulator for AI and data; prepare for its first rules',
    refs: [['POL1', 'An approved AI policy ready for new rules'], ['POL2', 'Named owners for each system']] },
  { id: 'ae_cbuae', c: 'AE', name: 'CBUAE guidance on AI and machine learning', status: 'Issued Feb 2026; supervisory expectations', binding: false, when: c => c.industry === 'bfsi',
    needs: 'Governance, testing and oversight of AI in licensed financial institutions',
    refs: [['POL1', 'Governance and accountability'], ['TST2', 'Model validation'], ['RUN1', 'Ongoing monitoring'], ['RUN3', 'Human oversight'], ['VEN1', 'Third-party AI']] },

  { id: 'sa_rmf', c: 'SA', name: 'SDAIA National AI Risk Management Framework', status: 'Issued July 2026', binding: false, when: c => true,
    needs: 'Identify, treat and monitor AI risk using the national method',
    refs: [['CLS1', 'Risk identification'], ['IMP1', 'Risk assessment'], ['IMP4', 'Reassessment over time'], ['RUN1', 'Risk monitoring']] },
  { id: 'sa_policy', c: 'SA', name: 'SDAIA Responsible AI Policy', status: 'Draft; consulted Apr–May 2026', binding: false, when: c => true,
    needs: 'Proposed registration of certain AI systems and organisational duties',
    refs: [['INV1', 'An inventory to support registration'], ['CLS1', 'Risk classification'], ['POL2', 'Organisational responsibilities']] },

  { id: 'sg_agentic', c: 'SG', name: 'Model AI Governance Framework for Agentic AI', status: 'Voluntary; version 1.5, May 2026', binding: false, when: c => has(c.uses, 'agents'),
    needs: 'Bound agent risks up front, keep people accountable and put technical controls on agents',
    refs: [['INV4', 'Knowing each agent and what it can reach'], ['RUN2', 'Bounding what agents can do'], ['RUN3', 'Meaningful human accountability'], ['TST3', 'Testing before deployment'], ['RUN1', 'Monitoring agents in use']] },

  { id: 'kr_transp', c: 'KR', name: 'AI Basic Act: generative AI transparency', status: 'In force since 22 Jan 2026', binding: true, when: c => anyOf(c.uses, ['chat', 'content']),
    needs: 'Notify users of generative AI and label AI-generated content',
    refs: [['INV1', 'Knowing which services use generative AI'], ['RUN4', 'Notice and labelling']] },
  { id: 'kr_high', c: 'KR', name: 'AI Basic Act: high-impact AI', status: 'In force since 22 Jan 2026', binding: true, when: c => anyDecision(c),
    needs: 'Decide whether AI is high-impact before launch, then manage its risk and keep human oversight',
    refs: [['CLS1', 'High-impact determination before launch'], ['IMP1', 'Risk management'], ['RUN3', 'Human oversight'], ['EVD3', 'Documentation of measures taken']] },

  { id: 'vn_law', c: 'VN', name: 'Law on Artificial Intelligence', status: 'In force since 1 Mar 2026', binding: true, when: c => true,
    needs: 'Classify AI by risk and report incidents within the set deadlines',
    refs: [['INV1', 'Knowing which systems are in scope'], ['CLS1', 'Risk classification'], ['EVD1', 'Incident reporting']] },

  { id: 'cn_label', c: 'CN', name: 'Measures for labelling AI-generated content', status: 'In force since Sept 2025', binding: true, when: c => anyOf(c.uses, ['chat', 'content']),
    needs: 'Label AI-generated content',
    refs: [['INV1', 'Knowing which services generate content'], ['RUN4', 'Labelling AI-generated content']] },
  { id: 'cn_csl', c: 'CN', name: 'Cybersecurity Law amendments on AI', status: 'In force since Jan 2026', binding: true, when: c => true,
    needs: 'AI risk assessment and security governance',
    refs: [['IMP1', 'AI risk assessment'], ['POL3', 'Security governance of AI'], ['EVD1', 'Security incident handling']] }
];
LAWS.forEach(l => { l.areas = [...new Set(l.refs.map(([q]) => QUESTIONS.find(x => x.id === q).a))]; });

/* ---------- frameworks: every question maps to one NIST AI RMF function and one ISO/IEC 42001 group ---------- */
export const FRAMEWORKS = [
  { id: 'nist', name: 'NIST AI Risk Management Framework', short: 'NIST AI RMF', groups: [
    { id: 'govern', name: 'Govern', desc: 'Policy, roles, accountability and culture', qs: ['POL1', 'POL2', 'POL3', 'POL4', 'INV1', 'CLS4', 'VEN2', 'EVD4'] },
    { id: 'map', name: 'Map', desc: 'Context, inventory and risk classification', qs: ['CLS1', 'CLS2', 'CLS3', 'INV2', 'INV3', 'INV4', 'IMP3', 'VEN1', 'VEN3'] },
    { id: 'measure', name: 'Measure', desc: 'Assessment, testing and monitoring', qs: ['TST1', 'TST2', 'TST3', 'TST4', 'IMP1', 'IMP2', 'RUN1'] },
    { id: 'manage', name: 'Manage', desc: 'Controls, response and recovery', qs: ['RUN2', 'RUN3', 'RUN4', 'EVD1', 'EVD2', 'EVD3', 'IMP4', 'VEN4'] } ] },
  { id: 'iso', name: 'ISO/IEC 42001 AI management system', short: 'ISO/IEC 42001', groups: [
    { id: 'leadership', name: 'Leadership and policy', desc: 'Clause 5; Annex A.2', qs: ['POL1', 'POL3', 'EVD4'] },
    { id: 'roles', name: 'Roles and responsibilities', desc: 'Clause 5.3; Annex A.3', qs: ['POL2', 'CLS4'] },
    { id: 'resources', name: 'Resources and inventory', desc: 'Annex A.4', qs: ['INV1', 'INV2', 'INV3', 'INV4'] },
    { id: 'competence', name: 'Competence and awareness', desc: 'Clauses 7.2 and 7.3', qs: ['POL4'] },
    { id: 'risk', name: 'AI risk assessment and treatment', desc: 'Clauses 6.1, 8.2 and 8.3', qs: ['CLS1', 'CLS2', 'CLS3'] },
    { id: 'impact', name: 'AI system impact assessment', desc: 'Clause 8.4; Annex A.5', qs: ['IMP1', 'IMP2', 'IMP3', 'IMP4'] },
    { id: 'lifecycle', name: 'AI system life cycle', desc: 'Annex A.6', qs: ['TST1', 'TST2', 'TST3', 'TST4', 'RUN2'] },
    { id: 'info', name: 'Information for interested parties', desc: 'Annex A.8', qs: ['RUN3', 'RUN4'] },
    { id: 'thirdparty', name: 'Third-party relationships', desc: 'Annex A.10', qs: ['VEN1', 'VEN2', 'VEN3', 'VEN4'] },
    { id: 'evaluation', name: 'Monitoring, audit and review', desc: 'Clause 9', qs: ['RUN1', 'EVD2', 'EVD3'] },
    { id: 'improvement', name: 'Incidents and improvement', desc: 'Clause 10', qs: ['EVD1'] } ] }
];
export const INDICATIVE = 'Indicative only. These views map one person’s self-assessment answers to the main provisions of each rule and framework. They are not a legal opinion, an audit or a certification readiness review, and do not show compliance. Rules were checked in December 2026; confirm with your counsel.';

export const US_NOTE = 'A US executive order of December 2025 seeks to challenge state AI laws, but they remain enforceable until courts rule.';
export const STANDARDS = 'ISO/IEC 42001 (AI management system), ISO/IEC 42005 (AI impact assessment) and the NIST AI RMF are widely accepted ways to show good practice under all of these.';

/* gaps are listed in this order when they are equally large: the areas regulators ask about first */
const AREA_ORDER = ['CLS', 'INV', 'EVD', 'POL', 'IMP', 'RUN', 'VEN', 'TST'];

export const levelName = (x) => x == null ? 'Not known' : LEVELS[x < 2 ? 0 : x < 3 ? 1 : x < 4 ? 2 : 3];
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;

/* Is every question answered (a level or "don't know")? Returns the ids still open. */
export function missing(answers) {
  return QUESTIONS.filter(q => { const a = answers && answers[q.id]; return !a || (!a.dk && !(Number.isInteger(a.l) && a.l >= 1 && a.l <= 4)); }).map(q => q.id);
}

/* ---------- the result: one function, used everywhere ---------- */
export function assess(answers, ctx, now) {
  const c = ctx || {}, today = now ? new Date(now) : new Date();
  const countries = COUNTRIES.filter(x => has(c.countries, x.id)).map(x => x.id);
  const laws = LAWS.filter(l => countries.includes(l.c) && l.when(c));
  const binding = laws.filter(l => l.binding);
  const decisions = Array.isArray(c.decisions) ? c.decisions : [];
  const uses = Array.isArray(c.uses) ? c.uses : [];

  /* exposure: how much the law expects of you, from where and how AI is used */
  const drivers = [];
  if (decisions.length) drivers.push('AI that decides or influences decisions about people');
  if (binding.length) drivers.push(`${plural(binding.length, 'binding AI rule')} in the countries you selected`);
  if (c.industry === 'bfsi' || c.industry === 'health' || c.industry === 'public') drivers.push('a regulated sector');
  if (uses.includes('agents')) drivers.push('AI agents that act on their own');
  const exposure = (decisions.length && binding.length) || binding.length >= 3 || (c.industry === 'bfsi' && decisions.length) ? 'High'
    : (binding.length || decisions.length || uses.includes('agents')) ? 'Medium' : 'Low';

  /* the level each area should reach for this exposure */
  const target = {};
  AREAS.forEach(a => { target[a.id] = exposure === 'High' ? 3 : 2; });
  if (exposure === 'Medium') ['INV', 'CLS', 'POL', 'EVD'].forEach(id => { target[id] = 3; });
  if (decisions.length && exposure !== 'Low') { target.IMP = 3; target.TST = 3; }
  if (uses.includes('agents')) target.RUN = 3;
  if (uses.includes('vendor') && exposure !== 'Low') target.VEN = 3;

  /* area scores: the average of the levels given; "don't know" is counted, not scored */
  const areas = AREAS.map(a => {
    const qs = QUESTIONS.filter(q => q.a === a.id);
    const lv = qs.map(q => answers[q.id]).filter(x => x && !x.dk && Number.isInteger(x.l)).map(x => x.l);
    const dk = qs.filter(q => answers[q.id] && answers[q.id].dk).length;
    const score = lv.length ? lv.reduce((s, x) => s + x, 0) / lv.length : null;
    const short = score == null ? null : target[a.id] - score;
    const status = score == null ? 'unknown' : short >= 1 ? 'priority' : short > 0.001 ? 'gap' : 'meets';
    const lawNames = [...new Set(laws.filter(l => l.areas.includes(a.id)).map(l => l.name))];
    return { id: a.id, name: a.name, short: a.short, score, level: levelName(score), dk, target: target[a.id], targetName: LEVELS[target[a.id] - 1], status, laws: lawNames };
  });
  const scored = areas.filter(a => a.score != null);
  const overall = scored.length ? scored.reduce((s, a) => s + a.score, 0) / scored.length : null;
  const short = areas.filter(a => a.status !== 'meets');
  const priority = areas.filter(a => a.status === 'priority' || a.status === 'unknown');
  const dkTotal = areas.reduce((s, a) => s + a.dk, 0);

  /* question-level gaps; "don't know" counts as the lowest level until checked */
  const allGaps = QUESTIONS.map((q, i) => {
    const a = answers[q.id] || {}, eff = a.dk ? 1 : a.l, t = target[q.a];
    return { q, i, dk: !!a.dk, level: a.dk ? null : a.l, size: eff ? t - eff : 0, t };
  }).filter(g => g.size > 0)
    .sort((x, y) => y.size - x.size || AREA_ORDER.indexOf(x.q.a) - AREA_ORDER.indexOf(y.q.a) || x.i - y.i);
  const gaps = allGaps.slice(0, 5).map(g => { const area = AREAS.find(a => a.id === g.q.a); const ar = areas.find(a => a.id === g.q.a);
      return { id: g.q.id, area: area.name, question: g.q.q, answer: g.dk ? 'Don’t know' : g.q.o[g.level - 1], good: g.q.o[g.t - 1],
        why: area.why, laws: ar.laws, capability: area.capability, service: area.service, steps: g.size }; });

  const org = (c.org || '').trim() || 'Your organisation', exp = exposure.toLowerCase();
  const below = areas.filter(a => a.status === 'priority' || a.status === 'gap'), far = areas.filter(a => a.status === 'priority').length;
  const unrated = areas.filter(a => a.status === 'unknown').length;
  let headline;
  if (overall == null) headline = `${org} could not rate any of the 32 practices, so its AI governance cannot be scored yet. With ${exp} regulatory exposure, treat every area as a gap until it has been checked.`;
  else {
    headline = `${org}’s AI governance is ${levelName(overall).toLowerCase()} overall (${overall.toFixed(1)} out of 4), against ${exp} regulatory exposure.`;
    if (below.length) {
      headline += ` ${below.length === 8 ? 'All 8 areas fall' : below.length + ' of the 8 areas ' + (below.length === 1 ? 'falls' : 'fall')} short of the level we would expect`;
      headline += far ? (far === below.length ? (below.length === 1 ? ', by a full step or more.' : ', all by a full step or more.') : `, ${far} by a full step or more.`) : '.';
    } else if (!unrated) {
      headline += allGaps.length ? ` All 8 areas meet the level we would expect on average, but ${plural(allGaps.length, 'practice')} ${allGaps.length === 1 ? 'sits' : 'sit'} below it.` : ' All 8 areas meet the level we would expect. The task now is to keep evidence current as new rules start.';
    } else headline += ' The areas it could rate meet the level we would expect.';
    if (unrated) headline += ` ${unrated === 1 ? 'One area' : unrated + ' areas'} could not be rated because every answer was “Don’t know”; treat ${unrated === 1 ? 'it' : 'them'} as a gap until checked.`;
  }

  const byCountry = countries.map(id => ({ id, name: COUNTRIES.find(x => x.id === id).name,
    laws: laws.filter(l => l.c === id).map(l => ({ id: l.id, name: l.name, status: l.status, needs: l.needs, binding: l.binding })),
    note: id === 'US' ? US_NOTE : '' }));
  byCountry.forEach(x => { if (!x.laws.length) x.note = (x.note ? x.note + ' ' : '') + 'No AI-specific rule in this version applies to the uses you selected. Data protection and sector rules still apply.'; });

  /* readiness by regulation and framework: the share of mapped practices at or above the expected level.
     "Don't know" is not in place. Indicative only (see INDICATIVE). */
  const inPlace = (id) => { const a = answers[id], q = QUESTIONS.find(x => x.id === id); return !!(a && !a.dk && Number.isInteger(a.l) && a.l >= target[q.a]); };
  const fix = (id, ref) => { const q = QUESTIONS.find(x => x.id === id), a = answers[id] || {};
    return { id, ref: ref || '', question: q.q, answer: a.dk ? 'Don’t know' : a.l ? q.o[a.l - 1] : 'Not answered', good: q.o[target[q.a] - 1] }; };
  const day0 = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const daysTo = (iso) => { if (!iso) return null; const [y, m, d] = iso.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - day0) / 864e5); };
  const regs = laws.map(l => { const ids = l.refs.map(([q]) => q), ok = ids.filter(inPlace).length, pct = Math.round(ok / ids.length * 100);
    const days = daysTo(l.due);
    return { id: l.id, c: l.c, country: COUNTRIES.find(x => x.id === l.c).name, name: l.name, status: l.status, binding: l.binding, due: l.due || null,
      daysLeft: days != null && days > 0 ? days : null, pct, inPlace: ok, total: ids.length,
      band: pct === 100 ? 'All mapped practices in place' : pct >= 80 ? 'Largely in place' : pct >= 50 ? 'Partly in place' : 'Largely missing',
      toFix: l.refs.filter(([q]) => !inPlace(q)).map(([q, ref]) => fix(q, ref)) }; })
    .sort((x, y) => (y.binding - x.binding) || ((x.daysLeft == null ? 1e9 : x.daysLeft) - (y.daysLeft == null ? 1e9 : y.daysLeft)) || (x.pct - y.pct));
  const frameworks = FRAMEWORKS.map(f => { const groups = f.groups.map(g => { const ok = g.qs.filter(inPlace).length;
      return { id: g.id, name: g.name, desc: g.desc, total: g.qs.length, inPlace: ok, pct: Math.round(ok / g.qs.length * 100), toFix: g.qs.filter(q => !inPlace(q)).map(q => fix(q)) }; });
    const all = f.groups.flatMap(g => g.qs), ok = all.filter(inPlace).length;
    const most = groups.filter(g => g.toFix.length).sort((x, y) => y.toFix.length - x.toFix.length || x.pct - y.pct)[0] || null;
    return { id: f.id, name: f.name, short: f.short, pct: Math.round(ok / all.length * 100), inPlace: ok, total: all.length, groups, most: most ? most.name : null }; });
  const nist = frameworks.find(f => f.id === 'nist');
  const bindingRegs = regs.filter(x => x.binding), weakest = (bindingRegs.length ? bindingRegs : regs).slice().sort((x, y) => x.pct - y.pct)[0];
  const soonest = regs.filter(x => x.daysLeft != null && x.pct < 100).sort((x, y) => x.daysLeft - y.daysLeft)[0];
  let insight = '';
  if (weakest && weakest.pct < 100) insight += `Indicatively, the rule with the fewest practices in place is ${weakest.name}, at ${weakest.pct}%${soonest && soonest.id === weakest.id && soonest.daysLeft <= 400 ? `, and it starts in ${soonest.daysLeft} day${soonest.daysLeft === 1 ? '' : 's'}` : ''}. `;
  if (soonest && soonest.daysLeft <= 400 && (!weakest || soonest.id !== weakest.id)) insight += `The nearest deadline is ${soonest.name}, in ${soonest.daysLeft} day${soonest.daysLeft === 1 ? '' : 's'}, with ${soonest.pct}% of practices in place. `;
  if (nist.most) insight += `Under the NIST AI RMF, the most work is in ${nist.most}.`;
  insight = insight.trim();

  return { v: V, exposure, drivers, overall, overallName: levelName(overall), areas, gaps, headline, insight, byCountry, regs, frameworks,
    counts: { areasShort: short.length, areasPriority: priority.length, practicesBelow: allGaps.length, dontKnow: dkTotal, laws: laws.length, binding: binding.length } };
}

/* ---------- never trust a response: keep only known fields, in range (server side) ---------- */
export function clean(r) {
  if (!r || typeof r !== 'object' || !r.respondent || typeof r.respondent !== 'object' || !r.answers || typeof r.answers !== 'object' || !r.ctx || typeof r.ctx !== 'object') return null;
  const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200);
  const pick = (v, arr) => { const i = Number(v); return v !== '' && v != null && Number.isInteger(i) && i >= 0 && i < arr.length ? i : null; };
  const ids = (v, list, max) => Array.isArray(v) ? [...new Set(v.filter(x => list.some(o => o.id === x)))].slice(0, max || 20) : [];
  const answers = {};
  QUESTIONS.forEach(q => { const a = r.answers[q.id]; const l = a ? Number(a.l) : NaN;
    answers[q.id] = a && a.dk === true ? { l: null, dk: true } : a && Number.isInteger(l) && l >= 1 && l <= 4 ? { l, dk: false } : null; });
  const C = r.ctx, R = r.respondent, role = pick(R.role, ROLES), size = pick(R.size, SIZES), count = pick(C.count, COUNTS);
  const countries = ids(C.countries, COUNTRIES);
  const ctx = { org: s(R.org, 160), countries, states: countries.includes('US') ? ids(C.states, US_STATES) : [],
    industry: INDUSTRIES.some(x => x.id === C.industry) ? C.industry : null, decisions: ids(C.decisions, DECISIONS), uses: ids(C.uses, USES), count };
  return {
    type: 'symvaya/ai-governance-gap-response', v: V, id: s(r.id, 40).replace(/[^a-z0-9]/gi, '') || 'gv' + Date.now().toString(36), submittedAt: new Date().toISOString(),
    durationSec: Number.isFinite(Number(r.durationSec)) ? Math.max(0, Math.round(Number(r.durationSec))) : null, source: s(r.source, 80),
    respondent: { name: s(R.name, 120), email: s(R.email, 160).toLowerCase(), org: ctx.org, role, roleName: role != null ? ROLES[role] : '', size, sizeName: size != null ? SIZES[size] : '' },
    consent: { contact: r.consent && r.consent.contact === true },
    ctx, answers
  };
}
