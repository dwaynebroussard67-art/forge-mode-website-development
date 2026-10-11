import unittest

from dependency_resolver import CircularDependencyError, DependencyResolver


class TestDependencyResolver(unittest.TestCase):
    def test_empty_graph(self):
        r = DependencyResolver()
        self.assertFalse(r.has_circular_dependency())
        self.assertEqual(r.install_order(), [])

    def test_healthy_chain(self):
        r = DependencyResolver()
        r.add_dependency("App", "Auth")
        r.add_dependency("Auth", "DB")
        self.assertFalse(r.has_circular_dependency())
        self.assertEqual(r.install_order(), ["DB", "Auth", "App"])

    def test_cycle_detected_with_path(self):
        r = DependencyResolver()
        r.add_dependency("App", "Auth")
        r.add_dependency("Auth", "DB")
        r.add_dependency("DB", "App")
        self.assertTrue(r.has_circular_dependency())
        cycle = r.find_cycle()
        self.assertEqual(cycle[0], cycle[-1])
        self.assertEqual(set(cycle), {"App", "Auth", "DB"})

    def test_self_dependency_is_a_cycle(self):
        r = DependencyResolver()
        r.add_dependency("A", "A")
        self.assertEqual(r.find_cycle(), ["A", "A"])

    def test_diamond_is_not_a_cycle(self):
        r = DependencyResolver()
        r.add_dependency("App", "B")
        r.add_dependency("App", "C")
        r.add_dependency("B", "D")
        r.add_dependency("C", "D")
        self.assertFalse(r.has_circular_dependency())
        order = r.install_order()
        self.assertEqual(order[0], "D")
        self.assertEqual(order[-1], "App")

    def test_disconnected_components(self):
        r = DependencyResolver()
        r.add_dependency("A", "B")
        r.add_dependency("X", "Y")
        r.add_dependency("Y", "X")
        self.assertTrue(r.has_circular_dependency())

    def test_install_order_raises_on_cycle(self):
        r = DependencyResolver()
        r.add_dependency("A", "B")
        r.add_dependency("B", "A")
        with self.assertRaises(CircularDependencyError) as ctx:
            r.install_order()
        self.assertIn("->", str(ctx.exception))

    def test_duplicate_edges_ignored(self):
        r = DependencyResolver()
        r.add_dependency("A", "B")
        r.add_dependency("A", "B")
        self.assertEqual(r.graph["A"], ["B"])

    def test_very_deep_chain_does_not_hit_recursion_limit(self):
        r = DependencyResolver()
        for i in range(20000):
            r.add_dependency(f"p{i}", f"p{i + 1}")
        self.assertFalse(r.has_circular_dependency())
        r.add_dependency("p20000", "p0")
        self.assertTrue(r.has_circular_dependency())


if __name__ == "__main__":
    unittest.main()
