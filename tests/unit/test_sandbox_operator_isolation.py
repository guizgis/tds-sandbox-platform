from pathlib import Path

JAVA_RECONCILER = Path("java-operator/src/main/java/io/tds/sandbox/SandboxReconciler.java")


def test_runtimeclass_and_networkpolicy_injection_present():
    src = JAVA_RECONCILER.read_text()
    assert ".withRuntimeClassName" in src
    assert "gvisor" in src
    assert "kata-containers" in src
    assert "default-deny-all" in src
    assert "egress-proxy" in src
