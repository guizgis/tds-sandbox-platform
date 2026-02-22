package io.tds.controlplane.service;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import io.tds.controlplane.mapper.AuditEventMapper;
import io.tds.controlplane.mapper.MeteringEventMapper;
import io.tds.controlplane.mapper.PolicySimulationMapper;
import io.tds.controlplane.mapper.SloConfigMapper;
import io.tds.controlplane.model.AuditEventEntity;
import io.tds.controlplane.model.MeteringEventEntity;
import io.tds.controlplane.model.PolicySimulationEntity;
import io.tds.controlplane.model.SloConfigEntity;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class GovernanceService {
    private final PolicySimulationMapper simulationMapper;
    private final SloConfigMapper sloConfigMapper;
    private final MeteringEventMapper meteringEventMapper;
    private final AuditEventMapper auditEventMapper;

    public GovernanceService(PolicySimulationMapper simulationMapper, SloConfigMapper sloConfigMapper,
                             MeteringEventMapper meteringEventMapper, AuditEventMapper auditEventMapper) {
        this.simulationMapper = simulationMapper;
        this.sloConfigMapper = sloConfigMapper;
        this.meteringEventMapper = meteringEventMapper;
        this.auditEventMapper = auditEventMapper;
    }

    public List<PolicySimulationEntity> listSimulations() {
        return simulationMapper.selectList(new QueryWrapper<PolicySimulationEntity>().orderByDesc("simulation_id"));
    }

    public PolicySimulationEntity createSimulation(Map<String, Object> payload) {
        PolicySimulationEntity row = new PolicySimulationEntity();
        row.setSimulationId(String.valueOf(payload.getOrDefault("simulation_id", UUID.randomUUID().toString())));
        row.setPolicyVersion(String.valueOf(payload.getOrDefault("policy_version", "v1")));
        row.setState("SIMULATION");
        row.setCoverage(Double.valueOf(String.valueOf(payload.getOrDefault("coverage", 1.0))));
        row.setFalseBlockRate(Double.valueOf(String.valueOf(payload.getOrDefault("false_block_rate", 0.0))));
        row.setApproved(Boolean.FALSE);
        simulationMapper.insert(row);
        return row;
    }

    public PolicySimulationEntity approveSimulation(String simulationId) {
        PolicySimulationEntity row = simulationMapper.selectById(simulationId);
        if (row == null) {
            return null;
        }
        row.setApproved(Boolean.TRUE);
        row.setState("APPROVED");
        simulationMapper.updateById(row);
        return row;
    }

    public List<SloConfigEntity> listSloConfigs() {
        return sloConfigMapper.selectList(new QueryWrapper<SloConfigEntity>());
    }

    public SloConfigEntity upsertSlo(SloConfigEntity row) {
        SloConfigEntity exist = sloConfigMapper.selectById(row.getTenantId());
        if (exist == null) {
            sloConfigMapper.insert(row);
        } else {
            sloConfigMapper.updateById(row);
        }
        return row;
    }

    public Map<String, Object> saveMetering(MeteringEventEntity event) {
        meteringEventMapper.insert(event);
        Map<String, Object> out = new HashMap<String, Object>();
        out.put("inserted", true);
        return out;
    }

    public Map<String, Object> saveAudit(AuditEventEntity event) {
        auditEventMapper.insert(event);
        Map<String, Object> out = new HashMap<String, Object>();
        out.put("inserted", true);
        out.put("event_id", event.getEventId());
        return out;
    }
}
