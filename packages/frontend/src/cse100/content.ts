export const labs = [
  {
    slug: 'search',
    name: 'Search cost',
    heading: 'How much work is a search?',
    intro:
      'Find a key in a sorted array. A linear scan starts on the left. Binary search checks the middle and rules out half the remaining keys at each miss.',
    rows: ['Linear scan', 'Binary search'],
    costs: ['O(n)', 'O(log n)'],
    prompt:
      'Predict which keys binary search will visit. Draw the remaining interval after each step.',
    code: `// Sorted vector, inclusive bounds
int lo = 0, hi = int(a.size()) - 1;
while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == key) return mid;
    if (a[mid] < key) lo = mid + 1;
    else hi = mid - 1;
}
return -1;`,
    task: 'Count one probe each time you inspect an array element. Finding 15 takes four probes by binary search. How many would finding 31 take in [1, …, 31]?',
    choices: ['4 probes', '5 probes', '16 probes'],
    answer: 1,
    hint: 'Start at 16. Each miss leaves only the keys to its right. Count the successful probe too.',
    why: 'The path is 16 → 24 → 28 → 30 → 31. Doubling the size here adds just one probe. A linear scan would inspect all 31 keys.',
  },
  {
    slug: 'access',
    name: 'Arrays & lists',
    heading: 'Where does an index take you?',
    intro:
      'Look up an item by its zero-based index. A vector stores items side by side, so it can compute the address directly. A singly linked list starts at the head and follows next pointers.',
    rows: ['Vector', 'Singly linked list'],
    costs: ['O(1)', 'O(n)'],
    prompt: 'Sketch the pointers you follow to reach index 4. Label the head and the last node.',
    code: `// Assume i is a valid index
int value = values[i];
Node* node = head;
for (int k = 0; k < i; ++k) {
    node = node->next;
}
int sameValue = node->value;`,
    task: 'Starting at the head, how many next pointers must you follow to read index 5?',
    choices: ['1 pointer', '6 pointers', '5 pointers'],
    answer: 2,
    hint: 'Index 0 is already under your finger. Count moves between nodes, not the nodes themselves.',
    why: 'Five moves visit six nodes including the head. The vector needs one element read at any valid index.',
  },
  {
    slug: 'trees',
    name: 'Search trees',
    heading: 'Same keys, different trees',
    intro:
      'At each node, go left for a smaller key and right for a larger one. Compare two ordinary binary search trees built from the same keys in different insertion orders.',
    rows: ['Balanced shape', 'Sorted insertion'],
    costs: ['O(log n)', 'O(n)'],
    prompt: 'Draw the tree after inserting 4, 2, 6, 1, 3, 5, 7. Trace a search for 5.',
    code: `Node* p = root;
while (p && p->key != key) {
    p = key < p->key ? p->left : p->right;
}
return p; // nullptr if absent`,
    task: 'Insert 1 through 7 in order without rebalancing. Which key is faster to find here than in the tree rooted at 4?',
    choices: ['1', '4', '7'],
    answer: 0,
    hint: 'The first key inserted becomes the root. Which search ends there?',
    why: '1 is the root of the chain. The balanced tree takes three visits to reach it. Balance helps the worst case, even if one particular search gets slower.',
  },
];

export const sources = [
  ['Moshiri · Teaching archive', 'https://niema.net/teaching/'],
  [
    'Spring 2026 · CSE 100R sessions',
    'https://www.youtube.com/playlist?list=PLM_KIlU0WoXndTYEEpGmre3ycAUuJd8gT',
  ],
  ['Winter 2024 · CSE 100R syllabus', 'https://cseweb.ucsd.edu/classes/wi24/cse100R-a/'],
  ['Stepik · Data Structures textbook', 'https://stepik.org/course/579'],
  ['UCSD · Archived practice midterm', 'https://cseweb.ucsd.edu/~kube/cls/100/Exams/mt.pdf'],
  ['UCSD · Archived practice final', 'https://cseweb.ucsd.edu/~kube/cls/100/Exams/fin.pdf'],
];
