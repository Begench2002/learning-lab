import type { Workspace } from '../types.js';

export const computerArchitectureWorkspace: Workspace = {
  id: 'sample-computer-architecture',
  title: 'Computer Architecture from Scratch',
  topic: 'Teach me computer architecture from scratch',
  provenance: 'sample',
  summary:
    'A guided path from bits and two’s complement through the stored-program machine, performance limits, and the algorithms that hardware must run efficiently.',
  chapters: [
    {
      id: 'ca-ch1',
      title: 'Bits, Numbers, and Representation',
      summary: 'How machines store integers and why bit patterns need an interpretation.',
      objectives: [
        'Convert between binary, decimal, and hexadecimal',
        'Interpret a bit pattern as unsigned or two’s complement',
      ],
      estimatedMinutes: 55,
      prerequisites: [],
      lessons: [
        {
          id: 'ca-l1',
          title: 'Why computers speak in bits',
          summary: 'Digital machines store information as discrete binary states.',
          objectives: [
            'Explain why binary is a natural fit for digital circuits',
            'Relate a bit position to a power of two',
          ],
          estimatedMinutes: 20,
          prerequisites: [],
          interactiveIds: ['ca-binary-intro'],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'A machine that only distinguishes two states',
            },
            {
              type: 'paragraph',
              text: 'A digital computer stores information as bits: values that are reliably treated as 0 or 1. MIT’s Computation Structures course frames architecture as a stack of abstractions built from such primitives — gates, then registers, then instructions. The bit is the bottom of that stack.',
            },
            {
              type: 'paragraph',
              text: 'An $n$-bit unsigned integer is a weighted sum of powers of two. The rightmost bit has weight $2^0 = 1$; each step left doubles the weight. For example, $1011_2 = 1\\cdot 2^3 + 0\\cdot 2^2 + 1\\cdot 2^1 + 1\\cdot 2^0 = 11_{10}$.',
            },
            {
              type: 'math',
              latex: 'v = \\sum_{i=0}^{n-1} b_i \\, 2^{i}',
            },
            {
              type: 'callout',
              tone: 'insight',
              title: 'Hexadecimal is a compact view of bits',
              text: 'Each hex digit is exactly four bits, so $0\\text{x}2\\text{F} = 0010\\,1111_2$. Architects use hex because it is easier to read than a long binary string and still maps cleanly onto the underlying bits.',
            },
            { type: 'interactive', componentId: 'ca-binary-intro' },
            {
              type: 'paragraph',
              text: 'Toggle the bits below. Watch the decimal and hexadecimal values update, and inspect the weight of each position. The same eight bits will later mean something different once we treat the high bit as a sign.',
            },
            { type: 'citations', sourceIds: ['ca-src-mit6004', 'ca-src-patterson'] },
          ],
        },
        {
          id: 'ca-l2',
          title: 'Signed integers and two’s complement',
          summary: 'The high bit can represent sign without a separate subtraction circuit.',
          objectives: [
            'Compute the two’s complement negation of a value',
            'Explain why addition hardware can stay the same for signed values',
          ],
          estimatedMinutes: 35,
          prerequisites: ['Why computers speak in bits'],
          interactiveIds: ['ca-binary-signed', 'ca-quiz-bits'],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'One adder, two interpretations',
            },
            {
              type: 'paragraph',
              text: 'In two’s complement, an $n$-bit pattern is interpreted as unsigned unless the high bit is set. If the high bit is 1, the signed value is the unsigned value minus $2^n$. Negating a number is “invert every bit and add one.”',
            },
            {
              type: 'math',
              latex: '[-x] = \\overline{x} + 1 \\qquad\\text{(modulo } 2^n\\text{)}',
            },
            {
              type: 'paragraph',
              text: 'For 8 bits, $0000\\,0101_2$ is $+5$. Invert to $1111\\,1010$, add one, and you get $1111\\,1011$, which is $-5$. The range is asymmetric: $-128$ through $+127$ for 8 bits, because zero occupies one of the non-negative patterns.',
            },
            {
              type: 'callout',
              tone: 'note',
              title: 'Overflow is about the interpretation',
              text: 'Adding two positive signed values can produce a negative result if the true sum does not fit. The bits are still a perfectly valid unsigned sum; only the signed reading overflowed.',
            },
            { type: 'interactive', componentId: 'ca-binary-signed' },
            { type: 'interactive', componentId: 'ca-quiz-bits' },
            { type: 'citations', sourceIds: ['ca-src-mit6004', 'ca-src-patterson'] },
          ],
        },
      ],
    },
    {
      id: 'ca-ch2',
      title: 'The Stored-Program Machine',
      summary: 'Instructions, the fetch–decode–execute cycle, and a first sketch of a datapath.',
      objectives: [
        'Describe the stored-program idea',
        'Sketch a simple datapath with PC, instruction memory, register file, and ALU',
      ],
      estimatedMinutes: 50,
      prerequisites: ['Bits, Numbers, and Representation'],
      lessons: [
        {
          id: 'ca-l3',
          title: 'Instructions live in the same memory as data',
          summary: 'The stored-program concept is the organizing idea of modern computers.',
          objectives: [
            'State the stored-program concept',
            'Name the main steps of instruction execution',
          ],
          estimatedMinutes: 25,
          prerequisites: ['Signed integers and two’s complement'],
          interactiveIds: ['ca-quiz-isa'],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'A program is data the machine can interpret',
            },
            {
              type: 'paragraph',
              text: 'In a stored-program computer, instructions and data share a memory. The program counter (PC) holds the address of the next instruction. The machine fetches that instruction, decodes the opcode and operands, executes the operation, and writes results back. Patterson and Hennessy organize Computer Organization and Design around this hardware/software interface: the instruction set is the contract.',
            },
            {
              type: 'list',
              ordered: true,
              items: [
                'Fetch the instruction at the address in the PC.',
                'Decode the opcode, registers, and immediate fields.',
                'Execute: read registers, use the ALU, or access memory.',
                'Write back results and update the PC.',
              ],
            },
            {
              type: 'quote',
              text: 'The instruction set architecture is the interface between hardware and low-level software.',
              sourceId: 'ca-src-patterson',
            },
            { type: 'interactive', componentId: 'ca-quiz-isa' },
            { type: 'citations', sourceIds: ['ca-src-patterson', 'ca-src-mit6823'] },
          ],
        },
        {
          id: 'ca-l4',
          title: 'Sketch a datapath',
          summary: 'Drawing the major blocks makes the instruction cycle concrete.',
          objectives: [
            'Place PC, instruction memory, register file, ALU, and data memory on a diagram',
            'Trace a load or add instruction through those blocks',
          ],
          estimatedMinutes: 25,
          prerequisites: ['Instructions live in the same memory as data'],
          interactiveIds: ['ca-draw-datapath'],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'Make the invisible machine visible',
            },
            {
              type: 'paragraph',
              text: 'A single-cycle teaching datapath usually shows five cooperating pieces: the PC, instruction memory, a register file, an ALU, and data memory. Control logic, omitted in a first sketch, decides which registers are read and whether the ALU result or a memory value is written back.',
            },
            {
              type: 'callout',
              tone: 'note',
              title: 'Draw first, then label',
              text: 'Use the canvas to sketch the five blocks and arrows for an `add` and a `lw`. Handwriting the path of one instruction is more useful than memorizing a textbook figure.',
            },
            { type: 'interactive', componentId: 'ca-draw-datapath' },
            { type: 'citations', sourceIds: ['ca-src-mit6004', 'ca-src-patterson'] },
          ],
        },
      ],
    },
    {
      id: 'ca-ch3',
      title: 'Performance and Its Limits',
      summary: 'Speedup is not free: the sequential fraction of a program caps the benefit of parallelism.',
      objectives: [
        'Apply Amdahl’s Law to a concrete workload',
        'Explain why memory hierarchy exists',
      ],
      estimatedMinutes: 50,
      prerequisites: ['The Stored-Program Machine'],
      lessons: [
        {
          id: 'ca-l5',
          title: 'Amdahl’s Law',
          summary: 'The sequential part of a task limits overall speedup.',
          objectives: [
            'Write the Amdahl speedup formula',
            'Predict the maximum speedup as the parallel resource grows without bound',
          ],
          estimatedMinutes: 30,
          prerequisites: ['Sketch a datapath'],
          interactiveIds: ['ca-amdahl-graph', 'ca-quiz-amdahl'],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'Speed up only the part that can be improved',
            },
            {
              type: 'paragraph',
              text: 'Gene Amdahl’s 1967 AFIPS paper argued that irregular, sequential work limits the payoff of highly parallel machines. The modern textbook form says: if a fraction $p$ of the work can be sped up by a factor $n$, and the rest cannot, overall speedup is bounded.',
            },
            {
              type: 'math',
              latex: 'S(n) = \\dfrac{1}{(1-p) + p/n}',
            },
            {
              type: 'paragraph',
              text: 'MIT 6.004 uses the same idea for multicore speedup: if 10% of a program must remain sequential, even infinitely many cores cannot deliver more than a $10\\times$ speedup, because $S_{\\max} = 1/(1-p)$.',
            },
            {
              type: 'math',
              latex: 'S_{\\max} = \\dfrac{1}{1-p}',
            },
            { type: 'interactive', componentId: 'ca-amdahl-graph' },
            {
              type: 'paragraph',
              text: 'Move the parallel-fraction slider. Watch the curve flatten. A machine with more cores helps only while the remaining sequential work is small.',
            },
            { type: 'interactive', componentId: 'ca-quiz-amdahl' },
            { type: 'citations', sourceIds: ['ca-src-amdahl', 'ca-src-mit6004-amdahl'] },
          ],
        },
        {
          id: 'ca-l6',
          title: 'Why caches exist',
          summary: 'Fast memory is small; large memory is slow. Hierarchy hides the gap.',
          objectives: [
            'State the locality principles that make caches effective',
            'Relate cache hits and misses to average memory access time',
          ],
          estimatedMinutes: 20,
          prerequisites: ['Amdahl’s Law'],
          interactiveIds: [],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'Keep the common case close to the processor',
            },
            {
              type: 'paragraph',
              text: 'Processors can execute arithmetic far faster than DRAM can supply operands. Caches exploit temporal locality (recently used data is likely to be used again) and spatial locality (nearby addresses are likely to be used soon). Hennessy and Patterson treat the memory hierarchy as a first-class architectural structure, not an implementation detail.',
            },
            {
              type: 'math',
              latex: '\\text{AMAT} = t_{\\text{hit}} + m \\cdot t_{\\text{miss}}',
            },
            {
              type: 'paragraph',
              text: 'If a hit takes 1 cycle, a miss costs 100 cycles, and the miss rate $m$ is 5%, then $\\text{AMAT} = 1 + 0.05 \\cdot 100 = 6$ cycles. A small change in miss rate dominates performance.',
            },
            {
              type: 'callout',
              tone: 'insight',
              title: 'Performance is a system property',
              text: 'Amdahl’s Law and AMAT are the same kind of reasoning: optimize the part of the system that actually consumes time.',
            },
            { type: 'citations', sourceIds: ['ca-src-hennessy', 'ca-src-mit6823'] },
          ],
        },
      ],
    },
    {
      id: 'ca-ch4',
      title: 'Algorithms the Machine Must Run',
      summary: 'Sorting makes comparison, data movement, and complexity visible.',
      objectives: [
        'Trace a comparison sort step by step',
        'Connect algorithmic work to memory traffic',
      ],
      estimatedMinutes: 40,
      prerequisites: ['Performance and Its Limits'],
      lessons: [
        {
          id: 'ca-l7',
          title: 'Watch a sort happen',
          summary: 'Insertion sort and merge sort expose different patterns of comparisons and moves.',
          objectives: [
            'Step through insertion sort and count comparisons',
            'Contrast insertion sort with merge sort’s divide-and-conquer structure',
          ],
          estimatedMinutes: 25,
          prerequisites: ['Why caches exist'],
          interactiveIds: ['ca-sorting', 'ca-quiz-sort'],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'Sorting is a laboratory for cost',
            },
            {
              type: 'paragraph',
              text: 'MIT 6.006 introduces insertion sort as a simple algorithm that inserts each new key into an already sorted prefix, often by pairwise swaps. In the worst case it performs $\\Theta(n^2)$ comparisons. Merge sort splits the array, sorts the halves, and merges — $\\Theta(n \\log n)$ comparisons, at the cost of extra memory traffic.',
            },
            {
              type: 'math',
              latex: 'T_{\\text{insertion}}(n) = \\Theta(n^2), \\qquad T_{\\text{merge}}(n) = \\Theta(n \\log n)',
            },
            { type: 'interactive', componentId: 'ca-sorting' },
            {
              type: 'paragraph',
              text: 'Play, pause, and step. Watch which bars are compared and which are swapped. Then shuffle and try a nearly sorted preset: insertion sort becomes cheap when the input is already close to ordered, which is exactly when locality is friendly to caches.',
            },
            { type: 'interactive', componentId: 'ca-quiz-sort' },
            { type: 'citations', sourceIds: ['ca-src-mit6006'] },
          ],
        },
        {
          id: 'ca-l8',
          title: 'Putting the stack together',
          summary: 'Bits, ISAs, performance models, and algorithms are one subject.',
          objectives: [
            'Connect representation, instruction execution, and performance',
            'Identify what to study next',
          ],
          estimatedMinutes: 15,
          prerequisites: ['Watch a sort happen'],
          interactiveIds: ['ca-draw-review'],
          blocks: [
            {
              type: 'heading',
              level: 2,
              text: 'Architecture is the art of choosing what to make fast',
            },
            {
              type: 'paragraph',
              text: 'You now have a first map: bits represent numbers; instructions interpret those bits; the datapath moves them; caches and Amdahl’s Law say which improvements matter; algorithms determine how much work and memory traffic the machine sees. MIT’s architecture courses keep returning to this stack.',
            },
            {
              type: 'list',
              items: [
                'Next hardware topics: pipelining, hazards, and virtual memory.',
                'Next software topics: compilers, calling conventions, and assembly.',
                'Next performance topics: profiling, speculation, and multicore coherence.',
              ],
            },
            { type: 'interactive', componentId: 'ca-draw-review' },
            { type: 'citations', sourceIds: ['ca-src-mit6004', 'ca-src-hennessy', 'ca-src-mit65900'] },
          ],
        },
      ],
    },
  ],
  sources: [
    {
      id: 'ca-src-mit6004',
      title: 'Computation Structures (MIT 6.004, Spring 2017)',
      url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/',
      authors: 'Chris Terman',
      publisher: 'MIT OpenCourseWare',
      year: '2017',
      snippet:
        'Introduces architecture of digital systems, emphasizing structural principles, gates, instructions, procedures, and performance measures.',
      passages: [
        'This course introduces architecture of digital systems, emphasizing structural principles common to a wide range of technologies.',
      ],
      authorityScore: 95,
      kind: 'research',
    },
    {
      id: 'ca-src-mit6004-amdahl',
      title: 'MIT 6.004 Lecture 21: Parallel Processing and Amdahl’s Law',
      url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c21/c21s1/',
      authors: 'Chris Terman',
      publisher: 'MIT OpenCourseWare',
      year: '2017',
      snippet:
        'If 90% of a program can run in parallel and 10% must remain sequential, the best overall speedup is a factor of 10.',
      passages: [
        'If we assume that the parallel fraction of the task can be speed up arbitrarily by using more and more cores, we see that the best possible overall speed up is 1/(1-F).',
      ],
      authorityScore: 94,
      kind: 'research',
    },
    {
      id: 'ca-src-amdahl',
      title: 'Validity of the Single Processor Approach to Achieving Large Scale Computing Capabilities',
      url: 'https://www3.cs.stonybrook.edu/~rezaul/Spring-2019/CSE613/reading/Amdahl-1967.pdf',
      authors: 'Gene M. Amdahl',
      publisher: 'AFIPS Conference Proceedings',
      year: '1967',
      snippet:
        'Amdahl argued that sequential overhead and problem irregularities limit the payoff of highly parallel organizations.',
      passages: [
        'The effort expended on achieving high parallel processing rates is wasted unless it is accompanied by achievements in sequential processing rates of very nearly the same magnitude.',
      ],
      authorityScore: 96,
      kind: 'research',
    },
    {
      id: 'ca-src-patterson',
      title: 'Computer Organization and Design: The Hardware/Software Interface',
      url: 'https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/pages/readings/',
      authors: 'David A. Patterson and John L. Hennessy',
      publisher: 'Morgan Kaufmann; cited by MIT 6.823',
      year: '2004',
      snippet:
        'MIT 6.823 lists Patterson and Hennessy’s Computer Organization and Design as a required architecture text.',
      authorityScore: 90,
      kind: 'research',
    },
    {
      id: 'ca-src-hennessy',
      title: 'Computer Architecture: A Quantitative Approach',
      url: 'https://www2.eecs.berkeley.edu/Pubs/Faculty/patterson.html',
      authors: 'John L. Hennessy and David A. Patterson',
      publisher: 'Morgan Kaufmann',
      year: '2017',
      snippet:
        'Berkeley’s faculty publication list records Hennessy and Patterson’s quantitative architecture text across multiple editions.',
      authorityScore: 92,
      kind: 'research',
    },
    {
      id: 'ca-src-mit6823',
      title: 'Computer System Architecture (MIT 6.823) readings',
      url: 'https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/pages/readings/',
      publisher: 'MIT OpenCourseWare',
      year: '2005',
      snippet: 'Graduate architecture readings centered on Hennessy & Patterson and classic papers.',
      authorityScore: 93,
      kind: 'research',
    },
    {
      id: 'ca-src-mit65900',
      title: '6.5900 Computer System Architecture reading list',
      url: 'https://csg.csail.mit.edu/6.5900F23/syllabusreadings.html',
      publisher: 'MIT CSAIL',
      year: '2023',
      snippet: 'Current MIT architecture reading list still organized around Hennessy & Patterson.',
      authorityScore: 91,
      kind: 'research',
    },
    {
      id: 'ca-src-mit6006',
      title: 'MIT 6.006 Lecture 3: Insertion Sort, Merge Sort',
      url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/ed5e6829a166846e83e8ee1aa7d68dc7_Kg4bqzAqRBM.pdf',
      publisher: 'MIT OpenCourseWare',
      year: '2011',
      snippet:
        'Insertion sort inserts each key into a sorted prefix; merge sort divides, sorts, and merges.',
      passages: [
        'Insertion sort: insert A of i in the right position by pairwise swaps down to the correct position.',
      ],
      authorityScore: 93,
      kind: 'research',
    },
  ],
  evidenceFlags: [],
  uploads: [],
  links: [],
  interactives: {
    'ca-binary-intro': {
      type: 'binary-converter',
      id: 'ca-binary-intro',
      title: '8-bit laboratory',
      bitWidth: 8,
      initialValue: 13,
      showTwosComplement: true,
    },
    'ca-binary-signed': {
      type: 'binary-converter',
      id: 'ca-binary-signed',
      title: 'Signed and unsigned readings of the same bits',
      bitWidth: 8,
      initialValue: 251,
      showTwosComplement: true,
    },
    'ca-quiz-bits': {
      type: 'multiple-choice',
      id: 'ca-quiz-bits',
      title: 'Check your understanding of bits',
      questions: [
        {
          id: 'q1',
          prompt: 'What is the unsigned decimal value of 1011₂?',
          choices: ['9', '11', '13', '15'],
          correctIndex: 1,
          hints: ['Write the weights 8, 4, 2, 1.', '1011 means 8 + 0 + 2 + 1.'],
          explanation: '1·8 + 0·4 + 1·2 + 1·1 = 11.',
        },
        {
          id: 'q2',
          prompt: 'In 8-bit two’s complement, what signed value is 1111 1011?',
          choices: ['−5', '−4', '251', '5'],
          correctIndex: 0,
          hints: ['The high bit is set, so the value is negative.', 'Unsigned 251 minus 256 equals −5.'],
          explanation: '11111011₂ is 251 unsigned, and 251 − 256 = −5 in 8-bit two’s complement.',
        },
        {
          id: 'q3',
          prompt: 'Why can the same adder serve signed and unsigned addition?',
          choices: [
            'Because signed numbers are stored in a separate register file',
            'Because two’s complement makes modular addition match signed addition when there is no overflow',
            'Because the ALU always converts values to decimal first',
            'Because hexadecimal addition ignores the high bit',
          ],
          correctIndex: 1,
          hints: ['Think about arithmetic modulo 2ⁿ.'],
          explanation:
            'Two’s complement is chosen so that the same bitwise addition works for signed values, provided the true result fits in range.',
        },
      ],
    },
    'ca-quiz-isa': {
      type: 'multiple-choice',
      id: 'ca-quiz-isa',
      title: 'Stored-program check',
      questions: [
        {
          id: 'q1',
          prompt: 'What does the program counter hold?',
          choices: [
            'The result of the last ALU operation',
            'The address of the next instruction',
            'The current stack pointer only',
            'The number of cache misses',
          ],
          correctIndex: 1,
          hints: ['The PC is about control flow, not data values.'],
          explanation: 'The PC stores the memory address of the next instruction to fetch.',
        },
        {
          id: 'q2',
          prompt: 'Which statement matches the stored-program concept?',
          choices: [
            'Instructions are wired into the ALU and cannot change',
            'Instructions and data occupy the same memory and instructions can be treated as data',
            'Each program requires a different physical processor',
            'Only data, never instructions, may be loaded from memory',
          ],
          correctIndex: 1,
          hints: ['“Stored” refers to where the program lives.'],
          explanation:
            'A stored-program machine keeps instructions in memory, so software can be loaded and even manipulated as data.',
        },
      ],
    },
    'ca-draw-datapath': {
      type: 'drawing-canvas',
      id: 'ca-draw-datapath',
      title: 'Datapath sketch',
      prompt: 'Draw PC, instruction memory, register file, ALU, and data memory. Trace an add.',
      background: 'grid',
    },
    'ca-amdahl-graph': {
      type: 'math-graph',
      id: 'ca-amdahl-graph',
      title: 'Amdahl speedup curve',
      expression: 'amdahl',
      equationLatex: 'S(n) = \\dfrac{1}{(1-p) + p/n}',
      xLabel: 'Speedup of the parallel portion (n)',
      yLabel: 'Overall speedup S(n)',
      xMin: 1,
      xMax: 64,
      parameters: [
        { key: 'p', label: 'Parallel fraction p', min: 0.1, max: 0.99, step: 0.01, default: 0.75 },
      ],
    },
    'ca-quiz-amdahl': {
      type: 'multiple-choice',
      id: 'ca-quiz-amdahl',
      title: 'Amdahl’s Law check',
      questions: [
        {
          id: 'q1',
          prompt: 'If 20% of a program is sequential, what is the maximum speedup as cores → ∞?',
          choices: ['5×', '20×', '80×', 'Unlimited'],
          correctIndex: 0,
          hints: ['Use S_max = 1 / (1 − p), with p = 0.8.'],
          explanation: '1 / (1 − 0.8) = 1 / 0.2 = 5. The sequential 20% caps speedup at 5×.',
        },
        {
          id: 'q2',
          prompt: 'Amdahl’s 1967 argument emphasized which practical limit?',
          choices: [
            'Disk capacity',
            'Sequential overhead and irregular work that resist parallel speedup',
            'The cost of hexadecimal displays',
            'The absence of high-level languages',
          ],
          correctIndex: 1,
          hints: ['Read the callout about housekeeping and irregularities.'],
          explanation:
            'Amdahl argued that data-management overhead and irregular sequential work limit the benefit of highly parallel machines.',
        },
      ],
    },
    'ca-sorting': {
      type: 'sorting-visualizer',
      id: 'ca-sorting',
      title: 'Comparison sorts, one step at a time',
      algorithm: 'insertion',
      initialArray: [7, 3, 9, 2, 6, 1, 8, 4],
    },
    'ca-quiz-sort': {
      type: 'multiple-choice',
      id: 'ca-quiz-sort',
      title: 'Sorting check',
      questions: [
        {
          id: 'q1',
          prompt: 'What is the worst-case comparison complexity of insertion sort?',
          choices: ['Θ(n)', 'Θ(n log n)', 'Θ(n²)', 'Θ(2ⁿ)'],
          correctIndex: 2,
          hints: ['Each new key may scan the entire sorted prefix.'],
          explanation: 'In the reverse-sorted case, insertion sort performs Θ(n²) comparisons and swaps.',
        },
        {
          id: 'q2',
          prompt: 'Why can insertion sort be attractive on nearly sorted input?',
          choices: [
            'It always uses fewer comparisons than merge sort on random data',
            'Each key moves only a short distance, so the inner loop exits early',
            'It does not compare keys',
            'It requires a GPU',
          ],
          correctIndex: 1,
          hints: ['Think about how far a key must travel.'],
          explanation:
            'If the array is nearly sorted, each insertion travels only a few positions, so the work approaches linear.',
        },
      ],
    },
    'ca-draw-review': {
      type: 'drawing-canvas',
      id: 'ca-draw-review',
      title: 'Your architecture map',
      prompt: 'Draw the stack from bits to ISA to datapath to performance. Annotate one bottleneck.',
      background: 'lined',
    },
  },
  createdAt: '2026-01-15T09:00:00.000Z',
  updatedAt: '2026-01-15T09:00:00.000Z',
  generationNotes: [
    'Sample workspace authored for offline exploration. Citations point to real course pages and papers.',
  ],
};
