export interface SortFrame {
  array: number[];
  comparing: number[];
  swapped: boolean;
  sorted: number[];
  comparisons: number;
  swaps: number;
}

function cloneFrame(frame: SortFrame): SortFrame {
  return {
    array: [...frame.array],
    comparing: [...frame.comparing],
    swapped: frame.swapped,
    sorted: [...frame.sorted],
    comparisons: frame.comparisons,
    swaps: frame.swaps,
  };
}

export function bubbleSortFrames(input: number[]): SortFrame[] {
  const array = [...input];
  const frames: SortFrame[] = [
    { array: [...array], comparing: [], swapped: false, sorted: [], comparisons: 0, swaps: 0 },
  ];
  let comparisons = 0;
  let swaps = 0;
  for (let i = 0; i < array.length; i += 1) {
    for (let j = 0; j < array.length - i - 1; j += 1) {
      comparisons += 1;
      frames.push({
        array: [...array],
        comparing: [j, j + 1],
        swapped: false,
        sorted: Array.from({ length: i }, (_, index) => array.length - 1 - index),
        comparisons,
        swaps,
      });
      if (array[j] > array[j + 1]) {
        [array[j], array[j + 1]] = [array[j + 1], array[j]];
        swaps += 1;
        frames.push({
          array: [...array],
          comparing: [j, j + 1],
          swapped: true,
          sorted: Array.from({ length: i }, (_, index) => array.length - 1 - index),
          comparisons,
          swaps,
        });
      }
    }
  }
  frames.push({
    array: [...array],
    comparing: [],
    swapped: false,
    sorted: array.map((_, index) => index),
    comparisons,
    swaps,
  });
  return frames.map(cloneFrame);
}

export function insertionSortFrames(input: number[]): SortFrame[] {
  const array = [...input];
  const frames: SortFrame[] = [
    { array: [...array], comparing: [], swapped: false, sorted: [0], comparisons: 0, swaps: 0 },
  ];
  let comparisons = 0;
  let swaps = 0;
  for (let i = 1; i < array.length; i += 1) {
    let j = i;
    while (j > 0) {
      comparisons += 1;
      frames.push({
        array: [...array],
        comparing: [j - 1, j],
        swapped: false,
        sorted: Array.from({ length: i }, (_, index) => index),
        comparisons,
        swaps,
      });
      if (array[j - 1] <= array[j]) break;
      [array[j - 1], array[j]] = [array[j], array[j - 1]];
      swaps += 1;
      frames.push({
        array: [...array],
        comparing: [j - 1, j],
        swapped: true,
        sorted: Array.from({ length: i }, (_, index) => index),
        comparisons,
        swaps,
      });
      j -= 1;
    }
  }
  frames.push({
    array: [...array],
    comparing: [],
    swapped: false,
    sorted: array.map((_, index) => index),
    comparisons,
    swaps,
  });
  return frames;
}

export function selectionSortFrames(input: number[]): SortFrame[] {
  const array = [...input];
  const frames: SortFrame[] = [
    { array: [...array], comparing: [], swapped: false, sorted: [], comparisons: 0, swaps: 0 },
  ];
  let comparisons = 0;
  let swaps = 0;
  for (let i = 0; i < array.length; i += 1) {
    let min = i;
    for (let j = i + 1; j < array.length; j += 1) {
      comparisons += 1;
      frames.push({
        array: [...array],
        comparing: [min, j],
        swapped: false,
        sorted: Array.from({ length: i }, (_, index) => index),
        comparisons,
        swaps,
      });
      if (array[j] < array[min]) min = j;
    }
    if (min !== i) {
      [array[i], array[min]] = [array[min], array[i]];
      swaps += 1;
      frames.push({
        array: [...array],
        comparing: [i, min],
        swapped: true,
        sorted: Array.from({ length: i + 1 }, (_, index) => index),
        comparisons,
        swaps,
      });
    }
  }
  frames.push({
    array: [...array],
    comparing: [],
    swapped: false,
    sorted: array.map((_, index) => index),
    comparisons,
    swaps,
  });
  return frames;
}

export function mergeSortFrames(input: number[]): SortFrame[] {
  const array = [...input];
  const frames: SortFrame[] = [
    { array: [...array], comparing: [], swapped: false, sorted: [], comparisons: 0, swaps: 0 },
  ];
  let comparisons = 0;
  let swaps = 0;

  function merge(left: number, mid: number, right: number) {
    const leftPart = array.slice(left, mid + 1);
    const rightPart = array.slice(mid + 1, right + 1);
    let i = 0;
    let j = 0;
    let k = left;
    while (i < leftPart.length && j < rightPart.length) {
      comparisons += 1;
      frames.push({
        array: [...array],
        comparing: [left + i, mid + 1 + j],
        swapped: false,
        sorted: [],
        comparisons,
        swaps,
      });
      if (leftPart[i] <= rightPart[j]) {
        array[k] = leftPart[i];
        i += 1;
      } else {
        array[k] = rightPart[j];
        j += 1;
        swaps += 1;
      }
      frames.push({
        array: [...array],
        comparing: [k],
        swapped: true,
        sorted: [],
        comparisons,
        swaps,
      });
      k += 1;
    }
    while (i < leftPart.length) {
      array[k] = leftPart[i];
      i += 1;
      k += 1;
    }
    while (j < rightPart.length) {
      array[k] = rightPart[j];
      j += 1;
      k += 1;
    }
  }

  function sort(left: number, right: number) {
    if (left >= right) return;
    const mid = Math.floor((left + right) / 2);
    sort(left, mid);
    sort(mid + 1, right);
    merge(left, mid, right);
  }

  sort(0, array.length - 1);
  frames.push({
    array: [...array],
    comparing: [],
    swapped: false,
    sorted: array.map((_, index) => index),
    comparisons,
    swaps,
  });
  return frames;
}

export function framesFor(algorithm: 'bubble' | 'insertion' | 'selection' | 'merge', input: number[]): SortFrame[] {
  if (algorithm === 'insertion') return insertionSortFrames(input);
  if (algorithm === 'selection') return selectionSortFrames(input);
  if (algorithm === 'merge') return mergeSortFrames(input);
  return bubbleSortFrames(input);
}

export function shuffled(values: number[]): number[] {
  const next = [...values];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
