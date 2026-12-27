# CSE 100 · Search a binary tree in C++

The key question for this lesson is whether a learner can connect a line of pointer code to the entire branch it skips. The same eight nodes appear in a worked example, a prediction, a debugging problem, and a new problem without the editor. The four targets are 4 for the walkthrough, 7 for independent navigation and the first debugging test, 5 for an unsuccessful test, and 13 for transfer.

## How to try the lesson

Open `#/cse100/bst` and choose **Show me a worked example**. With each comparison, one child becomes the next node. The discarded branches fade. Try the search for 7 by clicking nodes or using the two direction buttons.

In **Code**, run the starter unchanged. The first comparison at 8 is fine. At 3, the expression takes the left child, 1. The search for 7 has just become impossible because the entire left subtree is below 3. Ask the tutor to explain the failure. Step forward to see what the program actually does, repair the expression, and rerun. Trace another key to check for an overfit fix. Use **Download C++** to compile the program locally with a C++17 compiler.

In **Apply**, decide what happens when a key belongs between two stored numbers. An exact lookup cannot return the nearest value.

**Library and notes · 28 December 2026.** A returning student can reopen a saved expression at `#/cse100/bst?stage=code` and run it again. **Notes** is specific to this lesson in IndexedDB. **Reading** shows textbook units 3.3 and 3.4 plus public materials for the selected section. The practice total records historical work. A six-case pass can still miss a wrong branch on another key. This design update keeps grading and exported test fixtures unchanged.

## Research and design decisions

This is independent practice based on public material. [UCSD's archived Moshiri syllabus](https://cseweb.ucsd.edu/classes/wi24/cse100R-a/) combines advance study, interactive problem solving, and coding. The assigned [textbook](https://stepik.org/course/579) includes search trees. This prototype addresses one skill in that unit. It makes no claim about the order or contents of a specific upcoming quarter.

| Source reviewed | Relevant pattern | Choice for this lesson |
| --- | --- | --- |
| [VisuAlgo](https://visualgo.net/en/bst) | A learner can manipulate a tree and follow its operations. | Keep the tree visible and allow direct selection of a child. |
| [OpenDSA](https://opendsa-server.cs.vt.edu/OpenDSA/Books/Catalog/html/BST.html) | A search explanation connects one call to a smaller subtree. | Dim excluded branches after a decision. Keep the path visible. |
| [Runestone C++](https://runestone.academy/ns/books/published/cppds/Trees/SearchTreeImplementation.html) | Tree ordering and child pointers appear in the same lesson. | Label the live pointer and keep the diagram consistent with the fields in the editor. |
| [C++ Tutor](https://pythontutor.com/cpp.html) | Code execution can be inspected one step at a time. | The expression drives each step. Replay a failure without silently correcting the learner's code. |
| [zyLabs](https://support.zybooks.com/hc/en-us/articles/17435129584795-How-to-use-Advanced-zyLabs-in-your-zyBook) | Students can request help on a failed test for the current submission. | Freeze at the first wrong link, show the failing case and invalidate results when code changes. |
| [Codecademy](https://help.codecademy.com/hc/en-us/articles/23400751016859-AI-Features-available-on-Codecademy) | Contextual AI support includes the current exercise and learner code. | Pass a bounded snapshot with the question. Use inspected program state for the diagram. |
| [CS50](https://cs.harvard.edu/malan/publications/V1fp0567-liu.pdf) | Explanations and correctness checks have different jobs. | Deterministic logic owns grading. The tutor helps interpret what happened. |

The [PRIMM approach](https://primmportal.com/wp-content/uploads/2020/10/teaching-computer-programming-with-primm-a-sociocultural-perspective.pdf) informed the move from prediction to modification. This is a design hypothesis. Before expanding the course, watch whether someone can find the wrong branch, fix it, and explain the missing-key result without opening a hint. Measure independent transfer separately from guided completion.

## Scope and privacy

- The browser evaluates a restricted C++ expression inside a supplied loop. It accepts integer comparisons, ternaries and pointer choices. It never executes arbitrary scripts or native code. A stalled pointer stops immediately. The six named tests check the chosen pointers and final result, including an empty root. Custom traces do not change the grade.
- On-device AI is used only if the browser reports a model already available. If the backend advertises live AI, the learner can select that mode. Only submitted questions include the current exercise, code and recent AI exchanges. Without a model, labeled local hints cover branch choice, pointer syntax, stopping conditions and height. The visual explanations always come from the trace.
- The browser remembers completion and the expression locally. Sketches use Learning Lab's existing drawing storage. The tutor transcript stays in the current page session. The independent lesson uses no Exa API at runtime.
