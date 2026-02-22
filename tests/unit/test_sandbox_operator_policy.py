from pathlib import Path

JAVA_RECONCILER = Path("java-operator/src/main/java/io/tds/sandbox/SandboxReconciler.java")


def test_opa_input_mapping_contains_required_fields():
    src = JAVA_RECONCILER.read_text()
    for key in ["tenant_id", "sandbox_id", "dataset_tier", "algorithm_hash", "dataset_ids"]:
        assert key in src


def test_fail_closed_paths_present():
    src = JAVA_RECONCILER.read_text()
    assert "missing_fields" in src
    assert "opa_unavailable_or_deny" in src
