"""Thread-safe token bucket rate limiter."""
from __future__ import annotations

import threading
import time
from typing import Callable


class TokenBucketRateLimiter:
    def __init__(self, capacity: int, refill_rate: float,
                 clock: Callable[[], float] = time.monotonic):
        """
        :param capacity: Maximum number of tokens the bucket can hold.
        :param refill_rate: Number of tokens added to the bucket per second.
        :param clock: Time source in seconds. Defaults to time.monotonic, which
                      is immune to system clock changes. Injectable for tests.
        """
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        if refill_rate <= 0:
            raise ValueError("refill_rate must be positive")
        self.capacity = capacity
        self.refill_rate = refill_rate
        self._clock = clock
        self._tokens = float(capacity)
        self._last_refill = clock()
        self._lock = threading.Lock()

    def _refill(self) -> None:
        now = self._clock()
        elapsed = max(0.0, now - self._last_refill)
        self._last_refill = now
        self._tokens = min(self.capacity, self._tokens + elapsed * self.refill_rate)

    @property
    def available_tokens(self) -> float:
        """Current token count (after refilling)."""
        with self._lock:
            self._refill()
            return self._tokens

    def allow_request(self, tokens: int = 1) -> bool:
        """Return True and consume tokens if enough are available, else False.

        Raises ValueError if tokens is not positive or exceeds capacity
        (such a request could never succeed).
        """
        if tokens <= 0:
            raise ValueError("tokens must be positive")
        if tokens > self.capacity:
            raise ValueError(f"requested {tokens} tokens exceeds capacity {self.capacity}")
        with self._lock:
            self._refill()
            if self._tokens >= tokens:
                self._tokens -= tokens
                return True
            return False


# --- Example Usage ---
if __name__ == "__main__":
    # Allow a burst of 5 requests, refilling at 2 tokens per second
    limiter = TokenBucketRateLimiter(capacity=5, refill_rate=2.0)

    print("Simulating API requests...")
    for i in range(8):
        allowed = limiter.allow_request()
        print(f"Request {i + 1}: {'Allowed' if allowed else 'Blocked (rate limited)'}")
        time.sleep(0.2)
