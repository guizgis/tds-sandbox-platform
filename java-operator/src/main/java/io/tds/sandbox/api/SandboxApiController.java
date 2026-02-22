package io.tds.sandbox.api;

import io.fabric8.kubernetes.client.KubernetesClient;
import io.tds.sandbox.v1.Sandbox;
import io.tds.sandbox.v1.SandboxSpec;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/sandboxes")
@RequiredArgsConstructor
public class SandboxApiController {

    private final KubernetesClient client;

    @GetMapping
    public List<Sandbox> listSandboxes() {
        return client.resources(Sandbox.class).list().getItems();
    }

    @PostMapping
    public Sandbox createSandbox(@RequestBody SandboxSpec spec) {
        Sandbox sb = new Sandbox();
        sb.getMetadata().setName(spec.getName()); // 简化逻辑
        sb.setSpec(spec);
        return client.resources(Sandbox.class).resource(sb).create();
    }

    @DeleteMapping("/{name}")
    public void terminateSandbox(@PathVariable String name) {
        client.resources(Sandbox.class).withName(name).delete();
    }
}
