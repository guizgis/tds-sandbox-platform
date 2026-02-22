"""Shared auth/observability middleware used by all domain services."""

from __future__ import annotations

import functools
import logging
import time
from typing import Callable, Dict


logger = logging.getLogger("tds.control_plane")


def trace_call(service_name: str) -> Callable:
    def decorator(fn: Callable) -> Callable:
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            started = time.time()
            try:
                return fn(*args, **kwargs)
            finally:
                elapsed_ms = int((time.time() - started) * 1000)
                logger.info("service=%s method=%s elapsed_ms=%s", service_name, fn.__name__, elapsed_ms)

        return wrapper

    return decorator


def authorize(context: Dict, required_role: str) -> None:
    role = context.get("role")
    if role != required_role and role != "admin":
        raise PermissionError(f"role {role!r} cannot access required role {required_role!r}")
