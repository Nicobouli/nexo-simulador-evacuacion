export class PriorityQueue {
  constructor() { this.items = []; this.priorities = []; }
  get size() { return this.items.length; }

  push(item, priority) {
    let i = this.items.length;
    this.items.push(item); this.priorities.push(priority);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.priorities[parent] <= priority) break;
      this.items[i] = this.items[parent]; this.priorities[i] = this.priorities[parent];
      i = parent;
    }
    this.items[i] = item; this.priorities[i] = priority;
  }

  pop() {
    const top = this.items[0];
    const lastItem = this.items.pop(), lastPriority = this.priorities.pop();
    const n = this.items.length;
    if (n > 0) {
      let i = 0;
      while (true) {
        const left = 2 * i + 1;
        if (left >= n) break;
        const right = left + 1;
        const child = (right < n && this.priorities[right] < this.priorities[left]) ? right : left;
        if (this.priorities[child] >= lastPriority) break;
        this.items[i] = this.items[child]; this.priorities[i] = this.priorities[child];
        i = child;
      }
      this.items[i] = lastItem; this.priorities[i] = lastPriority;
    }
    return top;
  }
}
