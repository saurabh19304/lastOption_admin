import type { FeedbackItem, SubjectRecord } from '@/lib/schema'

const COMPILER_PHASES_SVG = `<svg viewBox="0 0 760 220" width="100%" height="auto" xmlns="http://www.w3.org/2000/svg" fill="none">
  <rect x="8" y="8" width="744" height="204" rx="12" stroke="var(--lo-border-strong)" stroke-dasharray="4 4"/>
  <g font-family="ui-monospace, monospace" font-size="11" fill="var(--lo-text)" text-anchor="middle">
    <rect x="24" y="42" width="104" height="58" rx="8" fill="var(--lo-elevated)" stroke="var(--lo-accent)" stroke-width="1.4"/>
    <text x="76" y="66" font-weight="600">1. Lexical</text>
    <text x="76" y="83" fill="var(--lo-muted)" font-size="9.5">Tokens</text>
    <rect x="148" y="42" width="104" height="58" rx="8" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/>
    <text x="200" y="66" font-weight="600">2. Syntax</text>
    <text x="200" y="83" fill="var(--lo-muted)" font-size="9.5">Parse Tree</text>
    <rect x="272" y="42" width="104" height="58" rx="8" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/>
    <text x="324" y="66" font-weight="600">3. Semantic</text>
    <text x="324" y="83" fill="var(--lo-muted)" font-size="9.5">Type Check</text>
    <rect x="396" y="42" width="104" height="58" rx="8" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/>
    <text x="448" y="66" font-weight="600">4. Interm. IR</text>
    <text x="448" y="83" fill="var(--lo-muted)" font-size="9.5">3-Addr Code</text>
    <rect x="520" y="42" width="104" height="58" rx="8" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/>
    <text x="572" y="66" font-weight="600">5. Optimize</text>
    <text x="572" y="83" fill="var(--lo-muted)" font-size="9.5">DAG / IR</text>
    <rect x="644" y="42" width="92" height="58" rx="8" fill="var(--lo-accent-soft)" stroke="var(--lo-accent)" stroke-width="1.4"/>
    <text x="690" y="66" font-weight="600" fill="var(--lo-accent)">6. CodeGen</text>
    <text x="690" y="83" fill="var(--lo-muted)" font-size="9.5">Target ASM</text>
    <line x1="128" y1="71" x2="148" y2="71" stroke="var(--lo-accent)" stroke-width="1.5"/>
    <line x1="252" y1="71" x2="272" y2="71" stroke="var(--lo-accent)" stroke-width="1.5"/>
    <line x1="376" y1="71" x2="396" y2="71" stroke="var(--lo-accent)" stroke-width="1.5"/>
    <line x1="500" y1="71" x2="520" y2="71" stroke="var(--lo-accent)" stroke-width="1.5"/>
    <line x1="624" y1="71" x2="644" y2="71" stroke="var(--lo-accent)" stroke-width="1.5"/>
    <rect x="44" y="138" width="310" height="48" rx="8" fill="var(--lo-surface)" stroke="var(--lo-accent-border)"/>
    <text x="199" y="160" font-weight="600" fill="var(--lo-accent)">Symbol Table Manager</text>
    <text x="199" y="176" font-size="9.5" fill="var(--lo-muted)">Identifiers, types, scopes &amp; offsets</text>
    <rect x="406" y="138" width="310" height="48" rx="8" fill="var(--lo-surface)" stroke="var(--lo-border-strong)"/>
    <text x="561" y="160" font-weight="600">Error Handler</text>
    <text x="561" y="176" font-size="9.5" fill="var(--lo-muted)">Detects, reports &amp; recovers per phase</text>
  </g>
</svg>`

const OSI_MODEL_SVG = `<svg viewBox="0 0 680 250" width="100%" height="auto" xmlns="http://www.w3.org/2000/svg" fill="none">
  <g font-family="ui-monospace, monospace" font-size="10.5" fill="var(--lo-text)">
    <g transform="translate(24,14)"><rect width="260" height="28" rx="6" fill="var(--lo-accent-soft)" stroke="var(--lo-accent)"/><text x="14" y="18" font-weight="600" fill="var(--lo-accent)">L7 · Application</text><text x="246" y="18" text-anchor="end" font-size="9.5" fill="var(--lo-muted)">HTTP, DNS</text></g>
    <g transform="translate(24,48)"><rect width="260" height="28" rx="6" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/><text x="14" y="18" font-weight="600">L6 · Presentation</text><text x="246" y="18" text-anchor="end" font-size="9.5" fill="var(--lo-muted)">SSL / TLS</text></g>
    <g transform="translate(24,82)"><rect width="260" height="28" rx="6" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/><text x="14" y="18" font-weight="600">L5 · Session</text><text x="246" y="18" text-anchor="end" font-size="9.5" fill="var(--lo-muted)">RPC</text></g>
    <g transform="translate(24,116)"><rect width="260" height="28" rx="6" fill="var(--lo-elevated)" stroke="var(--lo-accent-border)"/><text x="14" y="18" font-weight="600">L4 · Transport</text><text x="246" y="18" text-anchor="end" font-size="9.5" fill="var(--lo-muted)">TCP / UDP</text></g>
    <g transform="translate(24,150)"><rect width="260" height="28" rx="6" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/><text x="14" y="18" font-weight="600">L3 · Network</text><text x="246" y="18" text-anchor="end" font-size="9.5" fill="var(--lo-muted)">IP · Packet</text></g>
    <g transform="translate(24,184)"><rect width="260" height="28" rx="6" fill="var(--lo-elevated)" stroke="var(--lo-border-strong)"/><text x="14" y="18" font-weight="600">L2 · Data Link</text><text x="246" y="18" text-anchor="end" font-size="9.5" fill="var(--lo-muted)">MAC · Frame</text></g>
    <g transform="translate(24,218)"><rect width="260" height="24" rx="6" fill="var(--lo-surface)" stroke="var(--lo-border-strong)"/><text x="14" y="16" font-weight="600">L1 · Physical</text><text x="246" y="16" text-anchor="end" font-size="9.5" fill="var(--lo-muted)">Raw Bits</text></g>
    <g transform="translate(332,26)"><rect width="320" height="198" rx="10" fill="var(--lo-surface)" stroke="var(--lo-border-strong)" stroke-dasharray="4 4"/><text x="20" y="34" font-weight="700" fill="var(--lo-accent)">PDU Encapsulation</text><text x="20" y="68" font-size="10">L7–L5 → Message</text><text x="20" y="96" font-size="10">L4 → Segment / Datagram</text><text x="20" y="124" font-size="10">L3 → Packet (+ IP)</text><text x="20" y="152" font-size="10">L2 → Frame (+ MAC + CRC)</text><text x="20" y="180" font-size="10">L1 → Bit Stream</text></g>
  </g>
</svg>`

export const SEED_SUBJECTS: SubjectRecord[] = [
  {
    slug: 'cs-701',
    code: 'CS-701',
    title: 'Compiler Design',
    branch: 'cse',
    sem: 'sem-7',
    credits: 4,
    schemeTheoryMarks: 70,
    schemeMidSemMarks: 20,
    papersChecked: 10,
    repeatRatePercent: 90,
    lastVerified: '2026-12-22',
    entitySummary:
      'CS-701 Compiler Design is a core RGPV B.Tech CSE 7th-semester subject analyzed across 10 previous-year papers (90% repeat rate). Phases of a compiler, LL(1) parsing tables, LR parser comparisons, and peephole optimization dominate 7-mark and 14-mark questions.',
    unitWeightage: [
      { unit: 1, title: 'Introduction & Lexical Analysis', marksAsked: 28, weightPercent: 25, mstTag: 'MST-1' },
      { unit: 2, title: 'Syntax Analysis (Top-Down)', marksAsked: 24, weightPercent: 22, mstTag: 'MST-1' },
      { unit: 3, title: 'Bottom-Up Parsing', marksAsked: 22, weightPercent: 20, mstTag: 'MST-2' },
      { unit: 4, title: 'Syntax-Directed Translation', marksAsked: 18, weightPercent: 16, mstTag: 'MST-2' },
      { unit: 5, title: 'Code Generation & Optimization', marksAsked: 18, weightPercent: 17, mstTag: 'End-Sem' },
    ],
    questions: [
      {
        id: 'cs701-q1',
        unit: 1,
        marks: 14,
        askedCount: 9,
        estMinutes: 20,
        sessions: ['Dec 2024', 'Jun 2024', 'Dec 2023', 'Jun 2023', 'Dec 2022'],
        questionText: 'Explain the phases of a compiler with a neat diagram and trace position = initial + rate * 60.',
        answerPoints: [
          'Lexical Analysis converts characters into tokens (<id,1> <=> ...).',
          'Syntax Analysis builds the parse tree honoring operator precedence.',
          'Semantic Analysis checks types and inserts inttofloat(60).',
          'Intermediate Code Generation produces three-address code.',
          'Code Optimization folds constant conversion to id3 * 60.0.',
          'Code Generation emits target assembly instructions.',
        ],
        examFormulaOrKey: 't1 = id3 * 60.0 → id1 = id2 + t1',
        diagrams: [
          {
            id: 'cs701-phases-svg',
            title: 'Phases of a Compiler Pipeline',
            caption: 'All 6 sequential phases communicating with Symbol Table and Error Handler.',
            alt: 'Six sequential phases of a compiler diagram',
            svgMarkup: COMPILER_PHASES_SVG,
            renderMode: 'themed-svg',
            aspectRatio: '760/220',
          },
        ],
      },
      {
        id: 'cs701-q2',
        unit: 2,
        marks: 14,
        askedCount: 8,
        estMinutes: 22,
        sessions: ['Dec 2024', 'Dec 2023', 'Jun 2023'],
        questionText: 'Remove left recursion, compute FIRST & FOLLOW, and construct the LL(1) parsing table.',
        answerPoints: [
          'Replace A → Aα | β with A → βA′ and A′ → αA′ | ε.',
          'Compute FIRST sets bottom-up.',
          'Put $ in FOLLOW(S) and propagate from RHS rules.',
          'Fill M[A, a]; zero conflicts confirms LL(1).',
        ],
        examFormulaOrKey: 'LL(1) iff |M[A, t]| ≤ 1 for all terminals',
        diagrams: [],
      },
    ],
    pyqPapers: [
      {
        id: 'dec-2024',
        sessionLabel: 'Dec 2024',
        year: 2024,
        paperCode: 'CS-701 (GS)',
        pageImages: [
          { pageNumber: 1, alt: 'CS-701 Dec 2024 page 1', caption: 'Page 1 (Q1–Q4)' },
          { pageNumber: 2, alt: 'CS-701 Dec 2024 page 2', caption: 'Page 2 (Q5–Q8)' },
        ],
        solvedQuestions: [
          {
            id: 'cs701-dec24-q1a',
            qNo: 'Q1 (a)',
            unit: 1,
            marks: 7,
            questionText: 'Explain the phases of a compiler with a neat block diagram.',
            solutionSteps: [
              'Split compiler into Front End (Lexical, Syntax, Semantic, IR) and Back End (Optimization, CodeGen).',
              'Draw all 6 phases sequentially connected to Symbol Table & Error Handler.',
              'Summarize each phase input/output in one crisp sentence.',
            ],
            examTip: 'Label Front End vs Back End for full evaluator clarity.',
            diagrams: [
              {
                id: 'cs701-dec24-d1',
                title: 'Phases of a Compiler Pipeline',
                caption: 'Standard 6-phase block diagram for Q1(a).',
                alt: 'Compiler phases block diagram',
                svgMarkup: COMPILER_PHASES_SVG,
                renderMode: 'themed-svg',
              },
            ],
          },
        ],
      },
    ],
    syllabus: [
      { unit: 1, title: 'Introduction & Lexical Analysis', topics: ['Phases of compiler', 'Tokens & lexemes', 'Regular expressions', 'DFA minimization'], highRepeatTopics: ['Phases of compiler', 'DFA minimization'] },
      { unit: 2, title: 'Syntax Analysis (Top-Down)', topics: ['CFG', 'Left recursion removal', 'FIRST & FOLLOW', 'LL(1) parsing'], highRepeatTopics: ['LL(1) parsing', 'FIRST & FOLLOW'] },
      { unit: 3, title: 'Bottom-Up Parsing', topics: ['Shift-reduce', 'SLR(1)', 'CLR(1)', 'LALR(1)'], highRepeatTopics: ['SLR vs CLR vs LALR'] },
      { unit: 4, title: 'Syntax-Directed Translation', topics: ['S-attributed', 'L-attributed', 'Three-address code', 'Symbol table'], highRepeatTopics: ['Three-address code'] },
      { unit: 5, title: 'Code Generation & Optimization', topics: ['Basic blocks', 'DAG', 'Peephole optimization', 'Register allocation'], highRepeatTopics: ['Peephole optimization'] },
    ],
    revisionNotes: [
      {
        id: 'cs701-rev-1',
        unit: 2,
        heading: 'Left Recursion & Parser Hierarchy',
        bullets: [
          'A → Aα | β becomes A → βA′ and A′ → αA′ | ε.',
          'Always verify no cell in M[A, t] holds multiple rules.',
        ],
        formulas: ['LR(0) < SLR(1) < LALR(1) < CLR(1)'],
      },
    ],
  },
  {
    slug: 'cs-602',
    code: 'CS-602',
    title: 'Computer Networks',
    branch: 'cse',
    sem: 'sem-6',
    credits: 4,
    schemeTheoryMarks: 70,
    schemeMidSemMarks: 20,
    papersChecked: 10,
    repeatRatePercent: 85,
    lastVerified: '2026-12-22',
    entitySummary:
      'CS-602 Computer Networks is an RGPV B.Tech CSE 6th-semester subject analyzed across 10 papers (85% repeat rate). OSI 7-layer architecture, TCP/IP, subnetting, and ARQ protocols lead repeat frequency.',
    unitWeightage: [
      { unit: 1, title: 'OSI & TCP/IP Reference Models', marksAsked: 26, weightPercent: 24, mstTag: 'MST-1' },
      { unit: 2, title: 'Data Link Layer & ARQ', marksAsked: 24, weightPercent: 22, mstTag: 'MST-1' },
      { unit: 3, title: 'Network Layer & Routing', marksAsked: 22, weightPercent: 20, mstTag: 'MST-2' },
      { unit: 4, title: 'Transport Layer (TCP/UDP)', marksAsked: 20, weightPercent: 18, mstTag: 'MST-2' },
      { unit: 5, title: 'Application Layer Protocols', marksAsked: 18, weightPercent: 16, mstTag: 'End-Sem' },
    ],
    questions: [
      {
        id: 'cs602-q1',
        unit: 1,
        marks: 14,
        askedCount: 8,
        estMinutes: 18,
        sessions: ['Dec 2024', 'Jun 2024', 'Dec 2023'],
        questionText: 'Explain the OSI 7-layer reference model and trace PDU encapsulation.',
        answerPoints: [
          'List all 7 layers from Physical (L1) to Application (L7).',
          'Name the PDU at each boundary: Bits, Frame, Packet, Segment, Message.',
          'Give 2 representative protocols per layer.',
        ],
        diagrams: [
          {
            id: 'cs602-osi-svg',
            title: 'OSI 7-Layer Reference Model',
            caption: 'Layer stack with PDU encapsulation from Message down to Bits.',
            alt: 'OSI 7-layer networking model diagram',
            svgMarkup: OSI_MODEL_SVG,
            renderMode: 'themed-svg',
            aspectRatio: '680/250',
          },
        ],
      },
    ],
    pyqPapers: [],
    syllabus: [
      { unit: 1, title: 'OSI & TCP/IP Models', topics: ['OSI layers', 'TCP/IP suite', 'Transmission media'], highRepeatTopics: ['OSI layers'] },
      { unit: 2, title: 'Data Link Layer', topics: ['CRC', 'Stop-and-Wait', 'Go-Back-N', 'Selective Repeat'], highRepeatTopics: ['Go-Back-N vs Selective Repeat'] },
      { unit: 3, title: 'Network Layer', topics: ['IPv4 subnetting', 'Dijkstra', 'Bellman-Ford'], highRepeatTopics: ['IPv4 subnetting'] },
      { unit: 4, title: 'Transport Layer', topics: ['TCP header', '3-way handshake', 'UDP'], highRepeatTopics: ['TCP vs UDP'] },
      { unit: 5, title: 'Application Layer', topics: ['DNS', 'HTTP', 'SMTP', 'FTP'], highRepeatTopics: ['DNS resolution'] },
    ],
    revisionNotes: [],
  },
  {
    slug: 'bt-102',
    code: 'BT-102',
    title: 'Mathematics I',
    branch: 'first-year',
    sem: 'sem-1',
    credits: 4,
    schemeTheoryMarks: 70,
    schemeMidSemMarks: 20,
    papersChecked: 10,
    repeatRatePercent: 92,
    lastVerified: '2026-12-22',
    entitySummary:
      'BT-102 Mathematics I is the canonical RGPV 1st-year subject shared across all B.Tech branches (10 papers checked, 92% repeat rate). Matrices, Cayley-Hamilton inverse, and Rolle’s theorem are highest-yield.',
    unitWeightage: [
      { unit: 1, title: 'Matrices & Cayley-Hamilton', marksAsked: 28, weightPercent: 26, mstTag: 'MST-1' },
      { unit: 2, title: 'Differential Calculus', marksAsked: 24, weightPercent: 22, mstTag: 'MST-1' },
      { unit: 3, title: 'Integral Calculus', marksAsked: 20, weightPercent: 18, mstTag: 'MST-2' },
      { unit: 4, title: 'Differential Equations', marksAsked: 20, weightPercent: 18, mstTag: 'MST-2' },
      { unit: 5, title: 'Vector Calculus', marksAsked: 18, weightPercent: 16, mstTag: 'End-Sem' },
    ],
    questions: [
      {
        id: 'bt102-q1',
        unit: 1,
        marks: 14,
        askedCount: 9,
        estMinutes: 20,
        sessions: ['Dec 2024', 'Jun 2024', 'Dec 2023', 'Dec 2022'],
        questionText: 'State Cayley-Hamilton theorem. Verify it for a 3×3 matrix A and compute A⁻¹.',
        answerPoints: [
          'Write the characteristic equation |A − λI| = 0.',
          'Substitute λ = A and verify p(A) = 0 matrix.',
          'Multiply both sides by A⁻¹ to solve for A⁻¹.',
        ],
        examFormulaOrKey: '|A − λI| = 0  ⇒  p(A) = 0',
        diagrams: [],
      },
    ],
    pyqPapers: [],
    syllabus: [
      { unit: 1, title: 'Matrices', topics: ['Rank', 'Eigenvalues', 'Cayley-Hamilton'], highRepeatTopics: ['Cayley-Hamilton'] },
      { unit: 2, title: 'Differential Calculus', topics: ['Rolle’s theorem', 'Lagrange MVT', 'Taylor series'], highRepeatTopics: ['Rolle’s theorem'] },
      { unit: 3, title: 'Integral Calculus', topics: ['Beta & Gamma', 'Multiple integrals'], highRepeatTopics: ['Beta & Gamma'] },
      { unit: 4, title: 'Differential Equations', topics: ['First order ODE', 'Linear higher order'], highRepeatTopics: ['Linear higher order'] },
      { unit: 5, title: 'Vector Calculus', topics: ['Gradient', 'Divergence', 'Curl', 'Gauss/Stokes'], highRepeatTopics: ['Stokes theorem'] },
    ],
    revisionNotes: [],
  },
]

export const SEED_FEEDBACK: FeedbackItem[] = [
  {
    id: 'fb-101',
    createdAt: '2026-12-24T09:15:00.000Z',
    category: 'missing-pyq',
    status: 'open',
    subjectCode: 'CS-603 (C)',
    branch: 'cse',
    sem: 'sem-6',
    message: 'Dec 2024 scanned question paper for CS-603 (C) Compiler/Graphics elective is missing.',
    reporterEmail: 'student.rgpv@example.com',
  },
  {
    id: 'fb-102',
    createdAt: '2026-12-23T18:40:00.000Z',
    category: 'wrong-answer',
    status: 'open',
    subjectCode: 'CS-701',
    branch: 'cse',
    sem: 'sem-7',
    message: 'In Q1 phases diagram caption, mention that Symbol Table connects to all 6 phases.',
  },
  {
    id: 'fb-103',
    createdAt: '2026-12-21T12:10:00.000Z',
    category: 'feature',
    status: 'resolved',
    message: 'Add a print-friendly PDF view for 1-page revision sheets.',
  },
]
