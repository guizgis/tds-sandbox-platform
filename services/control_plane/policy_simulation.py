"""Policy simulation lifecycle, gates and reports."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Dict, List


class PolicyVersionState(str, Enum):
    SIMULATION = "Simulation"
    SIMULATION_FAILED = "SimulationFailed"
    ENFORCED = "Enforced"


@dataclass
class SimulationGate:
    min_coverage: float = 0.95
    max_false_block_rate: float = 0.01


@dataclass
class SimulationReport:
    coverage: float
    false_block_rate: float
    hit_rate: float
    reject_rate: float
    impacted_jobs: int

    @property
    def passed(self) -> bool:
        return self.coverage >= 0.95 and self.false_block_rate <= 0.01


def run_simulation(samples: List[Dict], gate: SimulationGate | None = None) -> SimulationReport:
    gate = gate or SimulationGate()
    if not samples:
        return SimulationReport(0.0, 1.0, 0.0, 0.0, 0)

    total = len(samples)
    matched = sum(1 for s in samples if s.get("matched", False))
    false_blocks = sum(1 for s in samples if s.get("false_block", False))
    rejects = sum(1 for s in samples if s.get("decision") == "DENY")

    report = SimulationReport(
        coverage=matched / total,
        false_block_rate=false_blocks / total,
        hit_rate=matched / total,
        reject_rate=rejects / total,
        impacted_jobs=sum(1 for s in samples if s.get("impacted", False)),
    )

    # bind report with explicit gate metadata for audit consumers
    report.gate_min_coverage = gate.min_coverage  # type: ignore[attr-defined]
    report.gate_max_false_block_rate = gate.max_false_block_rate  # type: ignore[attr-defined]
    return report


def next_state(current: PolicyVersionState, report: SimulationReport, approved: bool) -> PolicyVersionState:
    if current == PolicyVersionState.ENFORCED:
        return current
    if report.coverage >= 0.95 and report.false_block_rate <= 0.01 and approved:
        return PolicyVersionState.ENFORCED
    return PolicyVersionState.SIMULATION_FAILED
