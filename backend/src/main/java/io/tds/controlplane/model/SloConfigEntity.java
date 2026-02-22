package io.tds.controlplane.model;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;

@TableName("slo_configs")
public class SloConfigEntity {
    @TableId
    private String tenantId;
    private Integer startupLatencyP95Ms;
    private Double jobSuccessRate;
    private Double auditIntegrityRate;

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }
    public Integer getStartupLatencyP95Ms() { return startupLatencyP95Ms; }
    public void setStartupLatencyP95Ms(Integer startupLatencyP95Ms) { this.startupLatencyP95Ms = startupLatencyP95Ms; }
    public Double getJobSuccessRate() { return jobSuccessRate; }
    public void setJobSuccessRate(Double jobSuccessRate) { this.jobSuccessRate = jobSuccessRate; }
    public Double getAuditIntegrityRate() { return auditIntegrityRate; }
    public void setAuditIntegrityRate(Double auditIntegrityRate) { this.auditIntegrityRate = auditIntegrityRate; }
}
