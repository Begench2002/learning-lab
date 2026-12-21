import { compileExpression } from './expression';

export function cppFile(source: string): string {
  compileExpression(source);
  // The parser accepts one optional semicolon and Unicode whitespace.
  const expression = source.trim().replace(/;$/, '').trimEnd().replace(/\s+/g, ' ');

  return `// Learning Lab | Binary search tree lookup
// Compile with g++ -std=c++17 lookup.cpp -o lookup
#include <initializer_list>
#include <iostream>

struct Node {
    int key;
    Node* left = nullptr;
    Node* right = nullptr;
};

void insert(Node*& root, Node& node) {
    if (!root) {
        root = &node;
    } else if (node.key < root->key) {
        insert(root->left, node);
    } else if (node.key > root->key) {
        insert(root->right, node);
    }
}

bool check(Node* root, int key, bool expected) {
    std::cout << "Find " << key << (root ? ": " : " in empty tree: ");
    Node* p = root;
    bool correctPath = true;
    while (p && p->key != key) {
        std::cout << p->key << " -> ";
        Node* previous = p;

        // Your lookup decision
        p = ${expression};

        // Check the path too. A wrong branch may also end at nullptr.
        Node* required = key < previous->key ? previous->left : previous->right;
        if (p != required) correctPath = false;

        // Staying on this node would repeat the same comparison forever.
        if (p == previous) {
            std::cout << p->key << " | stuck at the same node [FAIL]\\n";
            return false;
        }
    }

    if (p) std::cout << p->key << " | found";
    else std::cout << "nullptr | absent";
    const bool passed = correctPath && (p != nullptr) == expected;
    std::cout << (passed ? " [PASS]\\n" : " [FAIL]\\n");
    return passed;
}

int main() {
    // The array owns every node, so pointers stay valid for all checks.
    Node nodes[] = {{8}, {3}, {10}, {1}, {6}, {14}, {4}, {7}};
    Node* root = nullptr;
    for (Node& node : nodes) insert(root, node);

    int passed = 0;
    for (int key : {7, 8, 1, 14, 5}) {
        passed += check(root, key, key != 5);
    }
    passed += check(nullptr, 7, false);
    std::cout << passed << "/6 checks passed\\n";
    return passed == 6 ? 0 : 1;
}
`;
}
