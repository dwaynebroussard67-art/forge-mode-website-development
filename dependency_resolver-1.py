"""Dependency graph with cycle detection and install ordering."""
from __future__ import annotations

from typing import Dict, List, Optional, Tuple


class CircularDependencyError(Exception):
    """Raised when an install order is requested for a graph containing a cycle."""

    def __init__(self, cycle: List[str]):
        self.cycle = cycle
        super().__init__("Circular dependency: " + " -> ".join(cycle))


class DependencyResolver:
    def __init__(self):
        # Adjacency list: package -> list of packages it depends on
        self.graph: Dict[str, List[str]] = {}

    def add_dependency(self, package: str, depends_on: str) -> None:
        """Adds a rule stating 'package' requires 'depends_on'."""
        self.graph.setdefault(package, [])
        if depends_on not in self.graph[package]:
            self.graph[package].append(depends_on)
        # Ensure target node exists even if it has no dependencies of its own
        self.graph.setdefault(depends_on, [])

    def _dfs(self) -> Tuple[Optional[List[str]], List[str]]:
        """Iterative DFS (no recursion limit).

        Returns (cycle, order). cycle is the first cycle found as a list like
        ['A', 'B', 'A'], or None. order lists packages with dependencies first
        (only complete when cycle is None).
        """
        WHITE, GRAY, BLACK = 0, 1, 2
        color = {node: WHITE for node in self.graph}
        order: List[str] = []

        for start in self.graph:
            if color[start] != WHITE:
                continue
            color[start] = GRAY
            path = [start]
            stack = [iter(self.graph[start])]
            while stack:
                try:
                    nxt = next(stack[-1])
                except StopIteration:
                    node = path.pop()
                    color[node] = BLACK
                    order.append(node)
                    stack.pop()
                    continue
                if color[nxt] == GRAY:
                    return path[path.index(nxt):] + [nxt], order
                if color[nxt] == WHITE:
                    color[nxt] = GRAY
                    path.append(nxt)
                    stack.append(iter(self.graph[nxt]))
        return None, order

    def find_cycle(self) -> Optional[List[str]]:
        """Return one circular dependency as a path (e.g. ['A', 'B', 'A']), or None."""
        return self._dfs()[0]

    def has_circular_dependency(self) -> bool:
        """Checks if the dependency graph contains any cycles."""
        return self.find_cycle() is not None

    def install_order(self) -> List[str]:
        """Packages ordered so each comes after everything it depends on.

        Raises CircularDependencyError if the graph contains a cycle.
        """
        cycle, order = self._dfs()
        if cycle:
            raise CircularDependencyError(cycle)
        return order


# --- Example Usage ---
if __name__ == "__main__":
    resolver = DependencyResolver()

    # Healthy tree: App -> AuthModule -> DatabaseModule
    resolver.add_dependency("App", "AuthModule")
    resolver.add_dependency("AuthModule", "DatabaseModule")

    print("Is healthy tree circular?", resolver.has_circular_dependency())  # False
    print("Install order:", resolver.install_order())

    # Introduce a circular dependency: DatabaseModule -> App
    resolver.add_dependency("DatabaseModule", "App")

    print("Is broken tree circular?", resolver.has_circular_dependency())  # True
    print("Cycle found:", " -> ".join(resolver.find_cycle()))
