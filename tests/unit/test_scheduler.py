from services.control_plane.tiered_scheduler import SchedulerConfig, TaskSpec, TieredScheduler


def test_warm_pool_and_fallback():
    scheduler = TieredScheduler(warm_capacity=1, cold_capacity=1)
    t1 = TaskSpec("t1", "a", "low", 20, "cpu", 1)
    t2 = TaskSpec("t2", "a", "low", 20, "cpu", 1)
    assert scheduler.allocate_pool(t1) == "warm"
    assert scheduler.allocate_pool(t2) == "cold"


def test_fair_preemption_thresholds():
    scheduler = TieredScheduler(0, 0, SchedulerConfig(max_daily_preemption_share=0.2, min_concurrent_slots_per_tenant=1))
    scheduler.running_by_tenant = {"winner": 1, "loser": 2}
    assert scheduler.preempt("winner", "loser")
    scheduler.preemption_share_by_tenant["winner"] = 0.3
    assert not scheduler.preempt("winner", "loser")
