"""Process-local per-account limits. Use shared storage for multi-worker deployments."""
from collections import deque
from threading import Lock
from time import monotonic
from fastapi import Depends, HTTPException
from .auth import current_uid
from .config import get_settings

_hits = {}
_lock = Lock()


def ai_guard(uid: str = Depends(current_uid)) -> str:
    now = monotonic()
    s = get_settings()
    with _lock:
        for k in list(_hits):
            if not _hits[k] or now - _hits[k][-1] >= 86400:
                del _hits[k]
        q = _hits.setdefault(uid, deque())
        while q and now - q[0] >= 86400:
            q.popleft()
        if len(q) >= s.ai_per_day or sum(now - t < 60 for t in q) >= s.ai_per_minute:
            raise HTTPException(429, 'AI usage limit reached. Try again later.')
        q.append(now)
    return uid
