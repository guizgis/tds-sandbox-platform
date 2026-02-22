"""Tiered scheduler with warm pool, fallback and fairness-aware preemption."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List


@dataclass
class TaskSpec:
    task_id: str
    tenant_id: str
    risk_level: str
    latency_target_s: int
    runtime_profile: str
    priority: int


@dataclass
class SchedulerConfig:
    warm_start_p95_target_s: int = 30
    max_daily_preemption_share: float = 0.2
    min_concurrent_slots_per_tenant: int = 1


class TieredScheduler:
    def __init__(self, warm_capacity: int, cold_capacity: int, config: SchedulerConfig | None = None):
        self.warm_capacity = warm_capacity
        self.cold_capacity = cold_capacity
        self.config = config or SchedulerConfig()
        self.preemption_share_by_tenant: Dict[str, float] = {}
        self.running_by_tenant: Dict[str, int] = {}
        self.warm_hits: List[int] = []

    def allocate_pool(self, task: TaskSpec) -> str:
        wants_warm = task.latency_target_s <= self.config.warm_start_p95_target_s
        if wants_warm and self.warm_capacity > 0:
            self.warm_capacity -= 1
            self.warm_hits.append(task.latency_target_s)
            return "warm"

        if self.cold_capacity > 0:
            self.cold_capacity -= 1
            return "cold"

        return "none"

    def can_preempt(self, tenant_id: str) -> bool:
        return self.preemption_share_by_tenant.get(tenant_id, 0.0) <= self.config.max_daily_preemption_share

    def preempt(self, winner_tenant: str, loser_tenant: str) -> bool:
        if not self.can_preempt(winner_tenant):
            return False
        if self.running_by_tenant.get(loser_tenant, 0) <= self.config.min_concurrent_slots_per_tenant:
            return False

        self.preemption_share_by_tenant[winner_tenant] = self.preemption_share_by_tenant.get(winner_tenant, 0.0) + 0.1
        self.running_by_tenant[loser_tenant] = self.running_by_tenant.get(loser_tenant, 0) - 1
        self.running_by_tenant[winner_tenant] = self.running_by_tenant.get(winner_tenant, 0) + 1
        return True

    def warm_hit_p95(self) -> int:
        if not self.warm_hits:
            return 0
        points = sorted(self.warm_hits)
        idx = int(0.95 * (len(points) - 1))
        return points[idx]
