package io.tds.sandbox.v1;

import io.fabric8.kubernetes.api.model.Namespaced;
import io.fabric8.kubernetes.client.CustomResource;
import io.fabric8.kubernetes.model.annotation.Group;
import io.fabric8.kubernetes.model.annotation.Version;

@Group("tds.io")
@Version("v1")
public class Sandbox extends CustomResource<SandboxSpec, SandboxStatus> implements Namespaced {
}
