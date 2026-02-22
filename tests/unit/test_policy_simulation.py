from services.control_plane.policy_simulation import (
    PolicyVersionState,
    SimulationGate,
    next_state,
    run_simulation,
)


def test_simulation_gate_defaults_pass():
    report = run_simulation(
        [
            {"matched": True, "false_block": False, "decision": "ALLOW", "impacted": False}
            for _ in range(100)
        ],
        SimulationGate(),
    )
    assert report.coverage == 1.0
    assert report.false_block_rate == 0.0
    assert report.passed


def test_simulation_fails_when_threshold_not_met():
    report = run_simulation(
        [{"matched": False, "false_block": True, "decision": "DENY", "impacted": True} for _ in range(10)]
    )
    state = next_state(PolicyVersionState.SIMULATION, report, approved=True)
    assert state == PolicyVersionState.SIMULATION_FAILED
