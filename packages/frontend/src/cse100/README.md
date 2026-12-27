# CSE 100 · independent study labs

Research checked December 21, 2026. These activities are original. They cover selected topics, not a full quarter or an official UCSD offering.

## Evidence and limits

- [Winter 2027 UCSD index](https://cse.ucsd.edu/undergraduate/undergraduate-course-home-pages-winter-2027) lists Niema Moshiri. The [course link](https://cseweb.ucsd.edu/classes/wi27/cse100-001/) led to his profile. No verified Winter 2027 sequence, private homework, exam papers or grading rules were available there.
- [Moshiri's teaching archive](https://niema.net/teaching/) links his [Spring 2026 CSE 100R playlist](https://www.youtube.com/playlist?list=PLM_KIlU0WoXndTYEEpGmre3ycAUuJd8gT). Exa returned 39 entries, including problem-solving sessions and discussions. The titles identify dates, not individual topics. The videos were not transcribed or reviewed in full. [Fall 2026 lectures](https://podcast.ucsd.edu/watch/fa26/cse100_001-000-le) are Paul Cao's section.
- [Winter 2024 CSE 100R](https://cseweb.ucsd.edu/classes/wi24/cse100R-a/) documents short videos, textbook readings, reading quizzes, problem solving, programming assignments and two larger projects. Use that rhythm for design. Dates, weights and tasks can change. [Moshiri's teaching example](https://niema.net/How-to-Teach-Online/example.html) explains the use of Canvas and PrairieLearn.
- The assigned [Stepik textbook](https://stepik.org/course/579) starts with complexity, C++ and other review, then introductory structures including arrays and lists, then trees. These labs sample that progression. They skip topics, including skip lists, iterators and heaps.
- [Kube's practice archive](https://cseweb.ucsd.edu/~kube/cls/100/exams.html) includes a [midterm](https://cseweb.ucsd.edu/~kube/cls/100/Exams/mt.pdf) and [final](https://cseweb.ucsd.edu/~kube/cls/100/Exams/fin.pdf). Their questions motivate reasoning about tree invariants, graph representations, compression and probing. They are historical practice papers from another instructor. No current exam content is reproduced or implied.

## Lesson design

| Route under #/cse100/ | Observable skill | Experiment | Transfer check |
| --- | --- | --- | --- |
| search | Count probes rather than seconds | Compare scanning and halving on 15 sorted keys | Extrapolate to 31 keys |
| access | Separate pointer hops from nodes read | Compare direct indexing and following next links | Count hops for index 5 |
| trees | Relate insertion order to search depth | Trace two fixed BST shapes with identical keys | Identify a case where a chain wins |

One visit means inspecting one element or node. This is a teaching cost model, not CPU timing. Inputs are present, unique keys. Midpoint search has exactly the same path as lookup in the perfect seven-key BST. The second tree is a right chain. C++ snippets illustrate the central operations and are not an executable grader.

## Interactive practice

Open **CSE 100 practice** in the library or visit `#/cse100/practice`. These exercises use the quiz and problem-solving sequence from [Moshiri’s Winter 2024 syllabus](https://cseweb.ucsd.edu/classes/wi24/cse100R-a/) and varied inputs as in [his teaching example](https://niema.net/How-to-Teach-Online/example.html#exams). Learning Lab wrote the problems. They carry no course credit.

| Topic | Guided decision | What to check on a new input |
| --- | --- | --- |
| Tree search | Choose a child or stop on equality | Record every edge including the final direction to null |
| Hash tables | Continue past a deletion, wrap at the boundary | Enter every slot up to the match or never-used slot |
| Shortest paths | Settle the smallest tentative distance and update neighbors | Give the entire order from S on a graph with no ties |

1. Predict the first decision. Use the diagram or matching buttons to trace the algorithm. Hints progress from a question to the rule and then the worked step.
2. Change the two C++ choices and run the checks. These are local simulations of predefined expressions. An edit invalidates the prior result. The BST studio and its saved progress remain separate.
3. Submit a full sequence without hints. Undo and Clear work until submission. A new attempt has a different answer sequence from the guided case and the immediately previous solo case.
4. Use **Make a coaching prompt** to review and copy a practice case and the latest difficulty into a permitted chat. This activity makes no provider requests.

Switching topics retains work until the learner leaves or reloads the practice page. Run `npm run test -w @learning-lab/frontend -- src/cse100/practice src/App.test.tsx` from the repository root.

## Expansion plan

1. Add C++ reference, lifetime and iterator exercises alongside list operations. Ask learners to repair a broken link and explain which node becomes unreachable.
2. Add heaps and balanced trees. Check both ordering and shape after a learner changes the tree.
3. Extend probing and shortest-path practice with full coding labs. Add trie, compression and graph traversal exercises with original project briefs and fresh inputs.
4. When the target syllabus is released, map each lesson to its assigned readings, discussion and assessment. Keep historical practice separate. Confirm professor and quarter before publishing any date or grade weight.

## Guided challenges

The first activity on each route is learner-controlled. In search, the learner probes the midpoint of a hidden sorted deck, then chooses which half to keep. In access, letters represent memory addresses and the learner follows links in a scattered list. In trees, the learner sets the insertion order and tries to fit seven keys in three levels. Undo reverses one move, and Reset restarts the current puzzle. Solving reveals the transfer check. Its result is saved on this device using the original progress keys. The earlier automated traces remain available under “Watch a worked example”.
