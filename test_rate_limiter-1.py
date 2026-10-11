import threading
import unittest

from rate_limiter import TokenBucketRateLimiter


class FakeClock:
    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now

    def advance(self, seconds):
        self.now += seconds


class TestTokenBucket(unittest.TestCase):
    def setUp(self):
        self.clock = FakeClock()
        self.limiter = TokenBucketRateLimiter(5, 2.0, clock=self.clock)

    def test_burst_up_to_capacity_then_blocks(self):
        results = [self.limiter.allow_request() for _ in range(7)]
        self.assertEqual(results, [True] * 5 + [False] * 2)

    def test_refills_over_time(self):
        for _ in range(5):
            self.limiter.allow_request()
        self.assertFalse(self.limiter.allow_request())
        self.clock.advance(0.5)  # +1 token at 2/sec
        self.assertTrue(self.limiter.allow_request())
        self.assertFalse(self.limiter.allow_request())

    def test_refill_is_capped_at_capacity(self):
        self.clock.advance(1000)
        self.assertEqual(self.limiter.available_tokens, 5)

    def test_multi_token_request(self):
        self.assertTrue(self.limiter.allow_request(3))
        self.assertFalse(self.limiter.allow_request(3))
        self.assertTrue(self.limiter.allow_request(2))

    def test_failed_request_consumes_nothing(self):
        self.limiter.allow_request(4)
        self.assertFalse(self.limiter.allow_request(2))
        self.assertTrue(self.limiter.allow_request(1))

    def test_invalid_arguments(self):
        with self.assertRaises(ValueError):
            TokenBucketRateLimiter(0, 1)
        with self.assertRaises(ValueError):
            TokenBucketRateLimiter(1, 0)
        with self.assertRaises(ValueError):
            self.limiter.allow_request(0)
        with self.assertRaises(ValueError):
            self.limiter.allow_request(6)  # exceeds capacity

    def test_clock_going_backwards_does_not_add_tokens(self):
        self.limiter.allow_request(5)
        self.clock.advance(-10)
        self.assertFalse(self.limiter.allow_request())

    def test_thread_safety_never_overspends(self):
        limiter = TokenBucketRateLimiter(100, 1.0, clock=lambda: 0.0)  # no refill
        allowed = []

        def worker():
            for _ in range(50):
                if limiter.allow_request():
                    allowed.append(1)

        threads = [threading.Thread(target=worker) for _ in range(8)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual(len(allowed), 100)


if __name__ == "__main__":
    unittest.main()
