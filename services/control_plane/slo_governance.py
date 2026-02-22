"""Tenant SLO config, windows and governance actions."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List


VALID_WINDOWS = {"5m", "1h", "24h"}


@dataclass
class SLOConfig:
    tenant_id: str
    startup_latency_p95_ms: int
    job_success_rate: float
    audit_integrity_rate: float
    windows: List[str]
    continuous_breach_threshold: int = 3

    def validate(self) -> None:
        if not set(self.windows).issubset(VALID_WINDOWS):
            raise ValueError("invalid SLO windows")
        if self.continuous_breach_threshold < 1:
            raise ValueError("continuous_breach_threshold must be >= 1")


@dataclass
class SLOSnapshot:
    startup_latency_p95_ms: int
    job_success_rate: float
    audit_integrity_rate: float


@dataclass
class GovernanceDecision:
    breached: bool
    actions: List[str]


def evaluate_slo(config: SLOConfig, snapshot: SLOSnapshot, consecutive_breaches: int) -> GovernanceDecision:
    config.validate()
    breached = (
        snapshot.startup_latency_p95_ms > config.startup_latency_p95_ms
        or snapshot.job_success_rate < config.job_success_rate
        or snapshot.audit_integrity_rate < config.audit_integrity_rate
    )

    if not breached or consecutive_breaches < config.continuous_breach_threshold:
        return GovernanceDecision(False, [])

    return GovernanceDecision(True, ["alert", "rate-limit", "policy-downgrade-advice"])


def publish_alert_payload(config: SLOConfig, window: str, decision: GovernanceDecision) -> Dict:
    return {
        "tenant_id": config.tenant_id,
        "window": window,
        "breached": decision.breached,
        "actions": decision.actions,
    }
